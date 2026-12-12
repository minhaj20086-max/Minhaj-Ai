"""MYRA Bengali female TTS API powered by tiny-swara (BF voice)."""
import io
import os
import tempfile
import threading
import wave
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

MODEL_DIR = Path(os.getenv("TINY_SWARA_DIR", "/opt/tiny-swara"))
os.environ["TINY_VOCA_INVENTORY"] = str(MODEL_DIR / "inventory.json")
os.environ["TINY_VOCA_LEXICON"] = str(MODEL_DIR / "lexicon.json")
os.environ["TINY_VOCA_FRONTEND"] = str(MODEL_DIR / "tiny_voca" / "text.py")
import sys
sys.path.insert(0, str(MODEL_DIR))
from inference import TinySwara

app = FastAPI(title="MYRA Bengali Female Voice", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)
engine = None
engine_lock = threading.Lock()

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    speed: float = Field(default=1.0, ge=0.75, le=1.25)
    pitch_shift: float = Field(default=0.0, ge=-0.15, le=0.15)
    pitch_range: float = Field(default=1.0, ge=0.5, le=1.5)

@app.on_event("startup")
def load_engine():
    global engine
    # BF is the model's fixed female voice; male BM is never selected.
    engine = TinySwara(voice="BF")

@app.get("/health")
def health():
    return {"ok": engine is not None, "service": "myra-bengali-female-tts", "voice": "BF", "model": "Xeven7/tiny-swara"}

@app.post("/api/tts")
def synthesize(request: SpeechRequest):
    if engine is None:
        raise HTTPException(status_code=503, detail="MYRA voice model is still loading")
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    try:
        with engine_lock:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                output_path = tmp.name
            try:
                engine.save(text, output_path, speed=request.speed, pitch_shift=request.pitch_shift, pitch_range=request.pitch_range)
                audio = Path(output_path).read_bytes()
            finally:
                Path(output_path).unlink(missing_ok=True)
        return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Speech generation failed: {str(exc)[:240]}") from exc
