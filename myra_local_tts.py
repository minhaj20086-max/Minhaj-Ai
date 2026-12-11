"""MYRA's local Bengali neural voice runtime.

This process binds to 127.0.0.1 only. It does not expose a public network service
and does not call a hosted inference API. The model is downloaded once from the
public Hugging Face model repository, then inference runs on this device.
"""
from __future__ import annotations

import io
import threading
from functools import lru_cache

import soundfile as sf
import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from transformers import AutoTokenizer, VitsModel

MODEL_ID = "facebook/mms-tts-ben"
MODEL_LOCK = threading.Lock()
app = FastAPI(title="MYRA Local Bengali Voice Engine", docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://minhaj-ai-2-r7qy.onrender.com",
        "https://myra001.netlify.app",
        "http://localhost",
        "http://127.0.0.1",
        "capacitor://localhost",
        "http://localhost:8100",
        "https://localhost",
        "null",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1800)


@lru_cache(maxsize=1)
def load_model():
    # First launch downloads model weights; all later speech generation is local.
    device = "cuda" if torch.cuda.is_available() else "cpu"
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    model = VitsModel.from_pretrained(MODEL_ID)
    model.to(device)
    model.eval()
    return tokenizer, model, device


@app.get("/health")
def health():
    # Health checks must stay fast; model weights load lazily on the first speech request.
    return {
        "ready": True,
        "model_loaded": load_model.cache_info().currsize > 0,
        "engine": "MYRA Local Bengali Neural Voice",
        "model": MODEL_ID,
        "offline_after_first_download": True,
    }


@app.post("/tts")
def synthesize(request: SpeechRequest):
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="বাংলা লেখা পাওয়া যায়নি")
    try:
        with MODEL_LOCK, torch.inference_mode():
            tokenizer, model, device = load_model()
            inputs = tokenizer(text, return_tensors="pt")
            inputs = {key: value.to(device) for key, value in inputs.items()}
            waveform = model(**inputs).waveform.squeeze().cpu().numpy()
            sample_rate = int(model.config.sampling_rate)
            output = io.BytesIO()
            sf.write(output, waveform, sample_rate, format="WAV", subtype="PCM_16")
            return Response(
                content=output.getvalue(), media_type="audio/wav",
                headers={"Cache-Control": "no-store"}
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"বাংলা ভয়েস তৈরি করা যায়নি: {exc.__class__.__name__}")


if __name__ == "__main__":
    import uvicorn
    # Loopback only: never bind this voice runtime to 0.0.0.0.
    uvicorn.run(app, host="127.0.0.1", port=8765, log_level="warning")
