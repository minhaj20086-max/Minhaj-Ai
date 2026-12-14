# MYRA MAYA — isolated Bengali female voice experiment

## Safety and production boundary

- This is an **experimental branch only**. It is not connected to the live MYRA app.
- The current BF/TinySwara engine is preserved as the working backup and is not modified by this service.
- Do not connect this service to production or switch MYRA's voice until Bengali and English samples have been listened to and approved.
- Use only the user's own voice or a voice for which explicit cloning permission exists. Keep reference audio private; never commit it to Git.

## Model

This prototype uses [AI4Bharat IndicF5](https://huggingface.co/ai4bharat/IndicF5), which lists Bengali support and requires three inputs: synthesis text, reference audio, and the exact transcript of that reference audio. The model card lists a 0.4B parameter model and MIT license. It also requires explicit permission for voice cloning.

## Local setup

Use Python 3.10. The model is large and CPU inference can be slow.

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r voice-engine/requirements.txt
cd voice-engine
uvicorn maya_server:app --host 0.0.0.0 --port 8000
```

Set these environment variables before starting:
- `MYRA_MAYA_API_KEY`: a long random secret; required for reference upload and synthesis.
- `MAYA_DATA_DIR`: private persistent storage directory for the reference WAV and transcript (default `/data`).
- `MAYA_ALLOWED_ORIGINS`: comma-separated trusted web origins; leave empty if testing with a same-origin proxy.

The model downloads from Hugging Face at first start. No ElevenLabs or other paid TTS provider is used.

## Configure the voice reference

1. Convert the consented reference segment to a clean mono WAV (24 kHz recommended).
2. Prepare an exact transcript of only the words actually spoken in that clip. Do not guess or paraphrase it.
3. POST the WAV and transcript as multipart fields `audio` and `transcript` to `/voice/reference`, with header `X-Maya-Api-Key`.
4. Test Bengali and English separately through `/api/tts`.

The reference clip should be a clean 3–30 second segment. The service stores the WAV and transcript in `MAYA_DATA_DIR`, not in the repository.

## API

- `GET /health` — model and reference readiness.
- `POST /voice/reference` — protected upload of reference WAV + exact transcript.
- `POST /api/tts` — protected JSON request `{"text":"..." }`, returns 24 kHz PCM WAV.
- `GET /self-test` — reports whether model and reference are ready.

## Hardware warning

**Do not deploy this model to the existing 1 GB Railway instance.** The model is 0.4B parameters in FP32; weights alone can exceed the available memory once loaded, before Python, PyTorch, Transformers, and audio processing overhead. This scaffold is not a successful deployment or a verified voice sample. First test on a machine with substantially more RAM or a suitable GPU, then measure peak memory and latency.

## Transcript status

The uploaded source file is not automatically transcribed by this server. A human-checked exact transcript is still required before voice conditioning can be tested. Never insert an invented transcript.

## Current status

Scaffold only: API code and dependency list are prepared. No model weights have been downloaded, no reference transcript has been validated, and no generated audio has been approved. BF/TinySwara remains untouched.
