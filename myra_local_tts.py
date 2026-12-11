"""MYRA local Bengali voice runtime. All synthesis runs on this device."""
from __future__ import annotations
import io, os, tempfile, threading
from functools import lru_cache
from pathlib import Path
import soundfile as sf
import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from transformers import AutoTokenizer, VitsModel

ROOT = Path(__file__).resolve().parent
MODEL_ID = "facebook/mms-tts-ben"
CLONE_DIR = ROOT / "xtts-bangla"
REFERENCE_AUDIO = ROOT / "myra-reference-voice.wav"
MODEL_LOCK = threading.Lock()
app = FastAPI(title="MYRA Local Bengali Voice Engine", docs_url=None, redoc_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[
    "https://minhaj-ai-2-r7qy.onrender.com", "https://myra001.netlify.app",
    "http://localhost", "http://127.0.0.1", "capacitor://localhost",
    "http://localhost:8100", "https://localhost", "null"
], allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1800)

def clone_files_ready():
    return all((CLONE_DIR / name).is_file() for name in ("model.pth", "config.json", "vocab.json")) and REFERENCE_AUDIO.is_file()

@lru_cache(maxsize=1)
def load_clone():
    if not clone_files_ready():
        raise RuntimeError("MYRA reference voice is not installed. Put myra-reference-voice.wav beside the app and download the XTTS model into xtts-bangla.")
    from TTS.api import TTS
    use_gpu = torch.cuda.is_available()
    return TTS(model_path=str(CLONE_DIR / "model.pth"),
               config_path=str(CLONE_DIR / "config.json"),
               progress_bar=False, gpu=use_gpu)

@lru_cache(maxsize=1)
def load_fallback():
    device = "cuda" if torch.cuda.is_available() else "cpu"
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    model = VitsModel.from_pretrained(MODEL_ID)
    model.to(device); model.eval()
    return tokenizer, model, device

@app.get("/health")
def health():
    return {
        "ready": True,
        "engine": "MYRA Local Bengali Voice Engine",
        "voice_clone_ready": clone_files_ready(),
        "voice_clone_model": "EMTIAZZ/bangladeshi-bangla-tts-xtts-v2",
        "reference_audio": REFERENCE_AUDIO.is_file(),
        "fallback_model": MODEL_ID,
        "offline_after_model_download": True,
        "cloud_tts": False
    }

@app.post("/tts")
def synthesize(request: SpeechRequest):
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="বাংলা লেখা পাওয়া যায়নি")
    try:
        with MODEL_LOCK:
            if clone_files_ready():
                tts = load_clone()
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    output_path = tmp.name
                try:
                    # This Bangladeshi XTTS checkpoint was trained with its internal language code "en".
                    tts.tts_to_file(text=text, speaker_wav=str(REFERENCE_AUDIO),
                                    language="en", file_path=output_path)
                    audio_bytes = Path(output_path).read_bytes()
                finally:
                    try: os.unlink(output_path)
                    except OSError: pass
                return Response(content=audio_bytes, media_type="audio/wav",
                                headers={"Cache-Control":"no-store"})
            with torch.inference_mode():
                tokenizer, model, device = load_fallback()
                inputs = tokenizer(text, return_tensors="pt")
                inputs = {key:value.to(device) for key,value in inputs.items()}
                waveform = model(**inputs).waveform.squeeze().cpu().numpy()
                output = io.BytesIO()
                sf.write(output, waveform, int(model.config.sampling_rate),
                         format="WAV", subtype="PCM_16")
                return Response(content=output.getvalue(), media_type="audio/wav",
                                headers={"Cache-Control":"no-store"})
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500,
            detail=f"MYRA local voice generation failed: {exc.__class__.__name__}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8765, log_level="warning")
