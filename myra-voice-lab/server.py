"""Isolated Bengali female TTS test service for MYRA. Does not alter the app's current voice path."""
import os
import tempfile
import threading
from pathlib import Path

import soundfile as sf
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from starlette.background import BackgroundTask

MODEL_DIR = Path(os.getenv("TINY_SWARA_DIR", "/opt/tiny-swara"))
API_KEY = os.getenv("MYRA_VOICE_API_KEY", "").strip()
MAX_CHARS = int(os.getenv("MYRA_VOICE_MAX_CHARS", "1200"))

app = FastAPI(title="MYRA Voice Lab", version="0.1.0")
_model = None
_model_lock = threading.RLock()


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1200)


def get_model():
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                import sys
                sys.path.insert(0, str(MODEL_DIR))
                from inference import TinySwara
                _model = TinySwara(voice="BF")
    return _model


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "myra-voice-lab",
        "model": "Xeven7/tiny-swara",
        "voice": "BF",
        "ready": MODEL_DIR.joinpath("onnx/tiny-swara-int8.onnx").exists(),
    }


SAMPLE_TEXT = "হ্যালো বস, আমি মাইরা। আমি এখন বাংলা ভাষায় কথা বলছি।"
SAMPLE_PATH = Path(tempfile.gettempdir()) / "myra-bengali-female-sample.wav"


@app.get("/sample.wav")
def sample_audio():
    """Return one cached, fixed demo sentence; does not expose arbitrary unauthenticated TTS."""
    if not SAMPLE_PATH.exists():
        with _model_lock:
            if not SAMPLE_PATH.exists():
                get_model().save(SAMPLE_TEXT, str(SAMPLE_PATH))
                info = sf.info(str(SAMPLE_PATH))
                if info.samplerate != 24000 or info.frames <= 0:
                    SAMPLE_PATH.unlink(missing_ok=True)
                    raise HTTPException(status_code=500, detail="Unexpected audio output")
    return FileResponse(str(SAMPLE_PATH), media_type="audio/wav", filename="myra-bengali-female-sample.wav")


@app.post("/api/myra/voice")
def synthesize(payload: SpeechRequest, authorization: str | None = Header(default=None)):
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    if len(text) > MAX_CHARS:
        raise HTTPException(status_code=413, detail=f"Text limit is {MAX_CHARS} characters")

    temp = tempfile.NamedTemporaryFile(prefix="myra-", suffix=".wav", delete=False)
    output_path = temp.name
    temp.close()
    try:
        with _model_lock:
            get_model().save(text, output_path)
        info = sf.info(output_path)
        if info.samplerate != 24000 or info.frames <= 0:
            raise RuntimeError("Unexpected audio output")
        return FileResponse(
            output_path,
            media_type="audio/wav",
            filename="myra-bengali-female.wav",
            background=BackgroundTask(Path(output_path).unlink, missing_ok=True),
        )
    except Exception as exc:
        Path(output_path).unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {type(exc).__name__}") from exc
