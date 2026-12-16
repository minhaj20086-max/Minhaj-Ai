"""Isolated Mithi Tiny TTS test API. Does not touch BF/TinySwara or MAYA."""
import os
# Keep CPU math libraries from creating many worker threads on the 1 GB instance.
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("NUMEXPR_NUM_THREADS", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("MALLOC_ARENA_MAX", "2")

import gc, io, threading
from pathlib import Path
import numpy as np
import soundfile as sf
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from huggingface_hub import snapshot_download

MODEL_ID = "Oomni/mithi-tiny"
MODEL_DIR = Path(os.getenv("MITHI_MODEL_DIR", "/data/mithi-tiny"))
API_KEY = os.getenv("MITHI_API_KEY", "")
MODEL = None
MODEL_ERROR = None
MODEL_LOADING = False
LOCK = threading.Lock()
app = FastAPI(title="MYRA Mithi Tiny TTS", version="0.2.0")

def release_allocator_memory():
    """Return unused glibc heap pages after each serialized inference."""
    gc.collect()
    try:
        import ctypes
        ctypes.CDLL("libc.so.6").malloc_trim(0)
    except Exception:
        pass

def memory_stats():
    """Expose process RSS so Railway usage can be compared with app memory."""
    stats = {}
    try:
        for line in Path("/proc/self/status").read_text().splitlines():
            if line.startswith("VmRSS:"):
                stats["memory_rss_mb"] = round(int(line.split()[1]) / 1024, 1)
            elif line.startswith("VmHWM:"):
                stats["memory_peak_mb"] = round(int(line.split()[1]) / 1024, 1)
    except Exception:
        pass
    return stats

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=700)
    lang: str = Field(default="bn", pattern="^(bn|en)$")
    voice: str = Field(default="charvi", pattern="^(charvi|satvik)$")

def auth(key):
    if not API_KEY:
        raise HTTPException(status_code=503, detail="MITHI_API_KEY is not configured")
    if key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")

def load_model():
    """Load once on first speech request to keep idle RAM low."""
    global MODEL, MODEL_ERROR, MODEL_LOADING
    if MODEL is not None:
        return MODEL
    with LOCK:
        if MODEL is not None:
            return MODEL
        MODEL_LOADING = True
        try:
            MODEL_DIR.mkdir(parents=True, exist_ok=True)
            snapshot_download(repo_id=MODEL_ID, local_dir=str(MODEL_DIR))
            os.chdir(MODEL_DIR)
            import sys
            if str(MODEL_DIR) not in sys.path:
                sys.path.insert(0, str(MODEL_DIR))
            import torch
            torch.set_num_threads(1)
            try:
                torch.set_num_interop_threads(1)
            except RuntimeError:
                pass
            from run import Mithi
            candidate = Mithi(device="cpu")
            if hasattr(candidate, "eval"):
                candidate.eval()
            # Mithi Tiny's published safetensors are already compressed (INT8/INT4).
            # Avoid a second dynamic-quantization pass: it can allocate a second
            # copy of linear weights during load and increase peak RAM on 1 GB hosts.
            # Keep opt-in only for a future model build proven to need it.
            if os.getenv("MITHI_EXTRA_DYNAMIC_QUANTIZATION", "0").lower() in ("1", "true", "yes"):
                if isinstance(candidate, torch.nn.Module):
                    candidate = torch.ao.quantization.quantize_dynamic(
                        candidate, {torch.nn.Linear}, dtype=torch.qint8
                    )
                    candidate.eval()
            MODEL = candidate
            MODEL_ERROR = None
            return MODEL
        except Exception as exc:
            MODEL = None
            MODEL_ERROR = f"{type(exc).__name__}: {str(exc)[:240]}"
            raise
        finally:
            MODEL_LOADING = False
            gc.collect()


@app.get("/health")
def health():
    return {"ok": True, "service": "myra-mithi-tiny-experimental",
            "model": MODEL_ID, "model_loaded": MODEL is not None, "model_loading": MODEL_LOADING,
            "model_error": MODEL_ERROR, "female_voice": "charvi",
            "production_cutover": True, "active_voice_engine": "Mithi Tiny Charvi",
            **memory_stats()}

@app.post("/api/tts")
def synthesize(req: SpeechRequest, x_mithi_api_key: str | None = Header(default=None)):
    auth(x_mithi_api_key)
    try:
        import torch
        model = load_model()
        with LOCK, torch.inference_mode():
            audio = model.synthesize(req.text.strip(), lang=req.lang, voice=req.voice)
        audio = np.asarray(audio, dtype=np.float32).squeeze()
        if audio.ndim != 1 or audio.size < 500 or not np.isfinite(audio).all():
            raise RuntimeError("Model returned invalid audio")
        buffer = io.BytesIO()
        sf.write(buffer, audio, 24000, format="WAV", subtype="PCM_16")
        result = buffer.getvalue()
        del audio, buffer
        del audio, buffer
        release_allocator_memory()
        return Response(result, media_type="audio/wav", headers={"Cache-Control":"no-store"})
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Mithi synthesis failed: {str(exc)[:240]}")
    finally:
        release_allocator_memory()

@app.get("/self-test")
def self_test():
    return {"ready": MODEL is not None, "model_loaded": MODEL is not None,
            "model_error": MODEL_ERROR, "female_voice": "charvi",
            "note": "Listen to Bengali and English samples before any app integration."}
