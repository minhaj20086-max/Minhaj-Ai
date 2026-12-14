"""Experimental MYRA Maya voice API using AI4Bharat IndicF5.

This prototype is deliberately isolated from the production BF/TinySwara service.
It must not be deployed to the live app until the reference transcript and
hardware validation are complete.
"""
import io
import os
import threading
from pathlib import Path

import numpy as np
import soundfile as sf
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from transformers import AutoModel

MODEL_ID = os.getenv("MAYA_MODEL_ID", "ai4bharat/IndicF5")
REFERENCE_AUDIO = Path(os.getenv("MAYA_REFERENCE_AUDIO", "/data/maya-reference.wav"))
_model = None
_lock = threading.Lock()

app = FastAPI(title="MYRA Maya IndicF5 Experimental Voice", version="0.1.0")


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    # Must be the exact words spoken in REFERENCE_AUDIO; never guess this value.
    reference_text: str = Field(min_length=1, max_length=500)


@app.on_event("startup")
def load_model():
    global _model
    _model = AutoModel.from_pretrained(MODEL_ID, trust_remote_code=True)


@app.get("/health")
def health():
    return {
        "ok": _model is not None,
        "service": "myra-maya-indicf5-experimental",
        "model": MODEL_ID,
        "reference_audio_ready": REFERENCE_AUDIO.is_file(),
        "production": False,
    }


@app.post("/api/tts")
def synthesize(request: SpeechRequest):
    if _model is None:
        raise HTTPException(status_code=503, detail="IndicF5 model is loading")
    if not REFERENCE_AUDIO.is_file():
        raise HTTPException(status_code=503, detail="MAYA reference audio is not mounted")
    if not request.reference_text.strip():
        raise HTTPException(status_code=400, detail="Exact reference transcript is required")
    try:
        with _lock:
            audio = _model(
                request.text.strip(),
                ref_audio_path=str(REFERENCE_AUDIO),
                ref_text=request.reference_text.strip(),
            )
        audio = np.asarray(audio, dtype=np.float32)
        if audio.ndim > 1:
            audio = np.squeeze(audio)
        if audio.size == 0 or not np.isfinite(audio).all():
            raise ValueError("Model returned invalid audio")
        buf = io.BytesIO()
        sf.write(buf, audio, 24000, format="WAV", subtype="PCM_16")
        return Response(
            content=buf.getvalue(),
            media_type="audio/wav",
            headers={"Cache-Control": "no-store"},
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"IndicF5 synthesis failed: {str(exc)[:200]}") from exc
