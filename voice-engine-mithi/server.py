"""Isolated Mithi Tiny TTS test API. Does not touch BF/TinySwara or MAYA."""
import os, threading, tempfile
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
LOCK = threading.Lock()
app = FastAPI(title="MYRA Mithi Tiny Experimental TTS", version="0.1.0")

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=700)
    lang: str = Field(default="bn", pattern="^(bn|en)$")
    voice: str = Field(default="charvi", pattern="^(charvi|satvik)$")

def auth(key):
    if not API_KEY:
        raise HTTPException(status_code=503, detail="MITHI_API_KEY is not configured")
    if key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")

@app.on_event("startup")
def load_model():
    global MODEL, MODEL_ERROR
    try:
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        snapshot_download(repo_id=MODEL_ID, local_dir=str(MODEL_DIR))
        os.chdir(MODEL_DIR)
        import sys
        sys.path.insert(0, str(MODEL_DIR))
        from run import Mithi
        import torch
        torch.set_num_threads(max(1, min(4, os.cpu_count() or 1)))
        MODEL = Mithi(device="cpu")
        MODEL_ERROR = None
    except Exception as exc:
        MODEL = None
        MODEL_ERROR = f"{type(exc).__name__}: {str(exc)[:240]}"

@app.get("/health")
def health():
    return {"ok": True, "service": "myra-mithi-tiny-experimental",
            "model": MODEL_ID, "model_loaded": MODEL is not None,
            "model_error": MODEL_ERROR, "female_voice": "charvi",
            "production_cutover": False, "protected_engine": "BF/TinySwara unchanged"}

@app.post("/api/tts")
def synthesize(req: SpeechRequest, x_mithi_api_key: str | None = Header(default=None)):
    auth(x_mithi_api_key)
    if MODEL is None:
        raise HTTPException(status_code=503, detail=f"Mithi Tiny unavailable: {MODEL_ERROR or 'model not loaded'}")
    try:
        with LOCK:
            audio = MODEL.synthesize(req.text.strip(), lang=req.lang, voice=req.voice)
        audio = np.asarray(audio, dtype=np.float32).squeeze()
        if audio.ndim != 1 or audio.size < 500 or not np.isfinite(audio).all():
            raise RuntimeError("Model returned invalid audio")
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            sf.write(tmp.name, audio, 24000, subtype="PCM_16")
            tmp.seek(0)
            result = tmp.read()
        return Response(result, media_type="audio/wav", headers={"Cache-Control":"no-store"})
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Mithi synthesis failed: {str(exc)[:240]}")

@app.get("/self-test")
def self_test():
    return {"ready": MODEL is not None, "model_loaded": MODEL is not None,
            "model_error": MODEL_ERROR, "female_voice": "charvi",
            "note": "Listen to Bengali and English samples before any app integration."}
