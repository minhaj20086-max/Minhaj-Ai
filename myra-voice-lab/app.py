"""Isolated MYRA Bengali female-voice test API.
This prototype does not replace or modify the production TinySwara service.
"""
import io
import os
import threading
from contextlib import asynccontextmanager

import numpy as np
import soundfile as sf
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from huggingface_hub import snapshot_download

MODEL_ID = "sulabhkatiyar/indic-tiny-tts-bengali"
engine = None
engine_lock = threading.Lock()
load_error = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global engine, load_error
    try:
        os.environ.setdefault("OMP_NUM_THREADS", "1")
        os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
        folder = snapshot_download(
            repo_id=MODEL_ID,
            ignore_patterns=["*.safetensors", "samples/*", "assets/*"],
        )
        import sys
        sys.path.insert(0, folder)
        from indic_tiny_tts import TinyTTSOnnx
        engine = TinyTTSOnnx.from_pretrained(folder)
    except Exception as exc:
        load_error = str(exc)[:500]
    yield

app = FastAPI(title="MYRA Bengali Female Voice Lab", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    speed: float = Field(default=1.0, ge=0.75, le=1.25)

@app.get("/health")
def health():
    return {
        "ok": engine is not None,
        "service": "MYRA isolated Bengali female voice lab",
        "model": MODEL_ID,
        "voice": "female",
        "backend": "ONNX Runtime CPU",
        "sample_rate": 24000,
        "production_voice_changed": False,
        "error": load_error,
    }

@app.get("/self-test")
def self_test():
    if engine is None:
        raise HTTPException(status_code=503, detail=load_error or "Model is loading")
    try:
        with engine_lock:
            wav = engine.synthesize("আমি মায়রা, আমি বাংলায় কথা বলছি।", voice="female")
        audio = np.asarray(wav, dtype=np.float32)
        if audio.size < 1000 or not np.isfinite(audio).all():
            raise ValueError("Generated audio failed validation")
        return {
            "ok": True,
            "voice": "female",
            "sample_rate": 24000,
            "channels": 1,
            "duration_seconds": round(audio.size / 24000, 2),
            "audio_samples": int(audio.size),
            "message": "আমি মায়রা, আমি বাংলায় কথা বলছি।",
            "production_voice_changed": False,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Self-test failed: {str(exc)[:400]}")

@app.post("/api/tts")
def synthesize(request: SpeechRequest):
    if engine is None:
        raise HTTPException(status_code=503, detail=load_error or "Model is loading")
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    try:
        with engine_lock:
            wav = engine.synthesize(text, voice="female", speed=request.speed)
        audio = np.asarray(wav, dtype=np.float32)
        if audio.size == 0 or not np.isfinite(audio).all():
            raise ValueError("Invalid audio generated")
        output = io.BytesIO()
        sf.write(output, audio, 24000, format="WAV", subtype="PCM_16")
        return Response(
            content=output.getvalue(),
            media_type="audio/wav",
            headers={"Cache-Control": "no-store"},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Speech generation failed: {str(exc)[:400]}")
