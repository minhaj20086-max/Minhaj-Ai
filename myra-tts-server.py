"""MYRA Bengali female TTS API powered by tiny-swara (BF voice)."""
import io
from array import array
import os
import subprocess
import sys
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
os.environ["TINY_VOCA_FRONTEND"] = "espeak"
sys.path.insert(0, str(MODEL_DIR))
from inference import TinySwara

app = FastAPI(title="MYRA Bengali Female Voice", version="1.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)
engine = None
engine_lock = threading.Lock()
# Use the full-precision reference model for a cleaner first-pass clarity test.
MODEL_FILE = os.getenv("TINY_SWARA_MODEL", str(MODEL_DIR / "onnx" / "tiny-swara.onnx"))


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    # Gentle defaults; all controls are passed to tiny-swara's native inference CLI.
    speed: float = Field(default=0.90, ge=0.75, le=1.25)
    pitch_shift: float = Field(default=0.02, ge=-0.15, le=0.15)
    pitch_range: float = Field(default=0.95, ge=0.5, le=1.5)


@app.on_event("startup")
def load_engine():
    global engine
    # Keep the original fixed female identity. Never switch to BM.
    engine = TinySwara(voice="BF")


@app.get("/health")
def health():
    return {
        "ok": engine is not None,
        "service": "myra-bengali-female-tts",
        "voice": "BF",
        "model": "Xeven7/tiny-swara",
        "prosody_defaults": {
            "speed": 0.90,
            "pitch_shift": 0.02,
            "pitch_range": 0.95,
            "model": "FP32 reference",
        },
    }


def clarify_wav(audio: bytes) -> bytes:
    """Apply safe, identity-preserving loudness and DC correction to 16-bit PCM WAV."""
    try:
        with wave.open(io.BytesIO(audio), "rb") as src:
            params = src.getparams()
            frames = src.readframes(src.getnframes())
        if params.sampwidth != 2 or not frames:
            return audio
        samples = array("h")
        samples.frombytes(frames)
        if sys.byteorder != "little":
            samples.byteswap()
        if not samples:
            return audio
        # Remove a small DC offset, then normalize peaks to -1.1 dBFS.
        offset = int(sum(samples) / len(samples))
        if offset:
            for i, value in enumerate(samples):
                samples[i] = max(-32768, min(32767, value - offset))
        peak = max(abs(value) for value in samples)
        target = 28900
        if peak > 0:
            gain = min(target / peak, 4.0)
            for i, value in enumerate(samples):
                samples[i] = max(-32768, min(32767, int(value * gain)))
        if sys.byteorder != "little":
            samples.byteswap()
        output = io.BytesIO()
        with wave.open(output, "wb") as dst:
            dst.setparams(params)
            dst.writeframes(samples.tobytes())
        return output.getvalue()
    except Exception:
        # Never block speech if a model release changes its WAV encoding.
        return audio


def generate_bf_audio(text: str, output_path: str, request: SpeechRequest | None = None):
    """Use tiny-swara's own inference CLI so speed and pitch controls are applied."""
    args = [
        sys.executable,
        str(MODEL_DIR / "inference.py"),
        "--text", text,
        "--voice", "BF",
        "--output", output_path,
        "--model", MODEL_FILE,
    ]
    if request is not None:
        args.extend([
            "--speed", str(request.speed),
            "--pitch-shift", str(request.pitch_shift),
            "--pitch-range", str(request.pitch_range),
        ])
    else:
        args.extend(["--speed", "0.90", "--pitch-shift", "0.02", "--pitch-range", "0.95"])

    # Retry one failed inference: the model CLI can occasionally fail transiently
    # under constrained CPU/RAM. Keep the same BF model and request settings.
    last_detail = "tiny-swara inference failed"
    for attempt in range(2):
        result = subprocess.run(
            args,
            cwd=str(MODEL_DIR),
            capture_output=True,
            text=True,
            timeout=90,
            check=False,
        )
        output = Path(output_path)
        if result.returncode == 0 and output.exists() and output.stat().st_size > 44:
            return
        last_detail = (result.stderr or result.stdout or last_detail)[-1200:]
        output.unlink(missing_ok=True)
    raise RuntimeError(last_detail)


@app.get("/self-test")
def self_test():
    """Generate a short Bengali BF sample and validate the actual WAV output."""
    if engine is None:
        raise HTTPException(status_code=503, detail="MYRA voice model is still loading")
    output_path = None
    try:
        with engine_lock:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                output_path = tmp.name
            generate_bf_audio("আমি মায়রা, আমি বাংলায় কথা বলছি।", output_path)
            audio = clarify_wav(Path(output_path).read_bytes())
        with wave.open(io.BytesIO(audio), "rb") as wav:
            info = {
                "ok": True,
                "voice": "BF",
                "sample_rate": wav.getframerate(),
                "channels": wav.getnchannels(),
                "sample_width_bytes": wav.getsampwidth(),
                "duration_seconds": round(wav.getnframes() / wav.getframerate(), 2),
                "audio_bytes": len(audio),
                "message": "আমি মায়রা, আমি বাংলায় কথা বলছি।",
                "prosody": {"speed": 0.90, "pitch_shift": 0.02, "pitch_range": 0.95},
                "model": "FP32 reference",
            }
        if info["sample_rate"] != 24000 or info["audio_bytes"] < 1000:
            raise ValueError("Generated WAV failed audio validation")
        return info
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"BF audio self-test failed: {str(exc)[:500]}") from exc
    finally:
        if output_path:
            Path(output_path).unlink(missing_ok=True)


@app.post("/api/tts")
def synthesize(request: SpeechRequest):
    if engine is None:
        raise HTTPException(status_code=503, detail="MYRA voice model is still loading")
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    output_path = None
    try:
        with engine_lock:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                output_path = tmp.name
            generate_bf_audio(text, output_path, request)
            # Apply the same clarity processing to the actual speech returned to MYRA.
            audio = clarify_wav(Path(output_path).read_bytes())
        return Response(
            content=audio,
            media_type="audio/wav",
            headers={"Cache-Control": "no-store"},
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="BF speech generation timed out") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Speech generation failed: {str(exc)[:500]}") from exc
    finally:
        if output_path:
            Path(output_path).unlink(missing_ok=True)
