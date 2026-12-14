"""Experimental, isolated MAYA Bengali voice API using AI4Bharat IndicF5.
This service is intentionally separate from the production BF/TinySwara engine.
"""
import os
import tempfile
import threading
from pathlib import Path

import numpy as np
import soundfile as sf
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from transformers import AutoModel

MODEL_ID = os.getenv("MAYA_MODEL_ID", "ai4bharat/IndicF5")
DATA_DIR = Path(os.getenv("MAYA_DATA_DIR", "/data"))
REFERENCE_AUDIO = DATA_DIR / "maya-reference.wav"
REFERENCE_TEXT = DATA_DIR / "maya-reference.txt"
API_KEY = os.getenv("MYRA_MAYA_API_KEY", "")
HF_TOKEN = os.getenv("HUGGINGFACE_HUB_TOKEN", "").strip() or None
MODEL = None
MODEL_ERROR = None
LOCK = threading.Lock()

app = FastAPI(title="MYRA MAYA Experimental Bengali Voice", version="0.1.1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://minhaj20086-max.github.io",
        "https://deploy-preview-42--minhaj-ai.netlify.app",
    ],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Maya-Api-Key"],
)


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=700)
    speed: float = Field(default=0.96, ge=0.80, le=1.15)


def require_key(value: str | None):
    if not API_KEY:
        raise HTTPException(status_code=503, detail="MYRA_MAYA_API_KEY is not configured")
    if value != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")


@app.on_event("startup")
def load_model():
    """Do not crash the web process if gated model access is not configured yet."""
    global MODEL, MODEL_ERROR
    try:
        MODEL = AutoModel.from_pretrained(
            MODEL_ID,
            trust_remote_code=True,
            token=HF_TOKEN,
        )
        MODEL_ERROR = None
    except Exception as exc:
        MODEL = None
        MODEL_ERROR = f"{type(exc).__name__}: {str(exc)[:240]}"
        # Keep health/API diagnostics online; synthesis remains unavailable until access is fixed.


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "myra-maya-experimental",
        "model": MODEL_ID,
        "model_loaded": MODEL is not None,
        "model_error": MODEL_ERROR,
        "reference_configured": REFERENCE_AUDIO.exists() and REFERENCE_TEXT.exists(),
        "production_cutover": False,
        "protected_engine": "BF/TinySwara remains untouched",
    }


@app.post("/voice/reference")
async def set_reference(
    audio: UploadFile = File(...),
    transcript: str = Form(..., min_length=2, max_length=500),
    x_maya_api_key: str | None = Header(default=None),
):
    """Store a consented speaker reference clip and its exact spoken transcript."""
    require_key(x_maya_api_key)
    if audio.content_type not in {"audio/wav", "audio/x-wav", "audio/wave"}:
        raise HTTPException(status_code=415, detail="Upload a WAV file (16/24 kHz mono recommended)")
    payload = await audio.read()
    if len(payload) < 2048 or len(payload) > 15_000_000:
        raise HTTPException(status_code=400, detail="Reference audio size is invalid")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", dir=DATA_DIR, delete=False) as tmp:
            tmp.write(payload)
            candidate = Path(tmp.name)
        info = sf.info(str(candidate))
        if info.channels not in (1, 2) or info.duration < 3 or info.duration > 30:
            candidate.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail="Reference must be 3–30 seconds, mono/stereo WAV")
        candidate.replace(REFERENCE_AUDIO)
        REFERENCE_TEXT.write_text(transcript.strip(), encoding="utf-8")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid WAV: {str(exc)[:180]}") from exc
    return {"ok": True, "reference_seconds": round(info.duration, 2), "sample_rate": info.samplerate}


@app.post("/api/tts")
def synthesize(request: SpeechRequest, x_maya_api_key: str | None = Header(default=None)):
    require_key(x_maya_api_key)
    if MODEL is None:
        raise HTTPException(
            status_code=503,
            detail=f"MAYA model unavailable; check Hugging Face access/token. {MODEL_ERROR or ''}".strip(),
        )
    if not REFERENCE_AUDIO.exists() or not REFERENCE_TEXT.exists():
        raise HTTPException(status_code=409, detail="MAYA reference voice has not been configured")
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    try:
        with LOCK:
            audio = MODEL(
                text,
                ref_audio_path=str(REFERENCE_AUDIO),
                ref_text=REFERENCE_TEXT.read_text(encoding="utf-8"),
            )
        audio = np.asarray(audio)
        if audio.dtype == np.int16:
            audio = audio.astype(np.float32) / 32768.0
        audio = np.squeeze(audio).astype(np.float32)
        if audio.ndim != 1 or audio.size < 1000 or not np.isfinite(audio).all():
            raise RuntimeError("Model returned invalid audio")
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            sf.write(tmp.name, audio, 24000, subtype="PCM_16")
            tmp.seek(0)
            result = tmp.read()
        return Response(content=result, media_type="audio/wav", headers={"Cache-Control": "no-store"})
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"MAYA synthesis failed: {str(exc)[:300]}") from exc


@app.get("/self-test")
def self_test():
    return {
        "ready": MODEL is not None and REFERENCE_AUDIO.exists() and REFERENCE_TEXT.exists(),
        "model_loaded": MODEL is not None,
        "model_error": MODEL_ERROR,
        "reference_configured": REFERENCE_AUDIO.exists() and REFERENCE_TEXT.exists(),
        "note": "Listen to generated Bengali and English samples before any production cutover.",
    }
