# MYRA Voice Lab (isolated test service)

This is a separate, opt-in Bengali female TTS experiment. It deliberately does **not** change or replace the existing MINHAJ/MYRA speech code, voice IDs, settings, or frontend routing.

## Model

- Model: [Xeven7/tiny-swara](https://huggingface.co/Xeven7/tiny-swara)
- Female voice selector: `BF`
- Bengali text input; 24 kHz mono WAV output
- Model license: Apache-2.0 (retain upstream license/attribution when redistributing)
- CPU inference; no external paid TTS API or per-character provider quota

Important: this is an existing open model's Bengali female voice, not a newly trained or uniquely owned MYRA voice. The service labels it as a MYRA test voice only. A truly original speaker identity requires properly licensed/consented training recordings and training/fine-tuning.

## Run locally

Python 3.10+, `espeak-ng`, and the requirements are needed.

```bash
pip install -r requirements.txt
python -c "from huggingface_hub import snapshot_download; snapshot_download('Xeven7/tiny-swara', local_dir='../tiny-swara')"
export TINY_SWARA_DIR="$(pwd)/../tiny-swara"
uvicorn server:app --host 0.0.0.0 --port 8000
```

The Dockerfile downloads the model during image build and starts the API.

## API

- `GET /health` reports whether the model file is present.
- `POST /api/myra/voice` with JSON `{"text":"হ্যালো, আমি মায়রা।"}` returns WAV audio.
- Optional security: set `MYRA_VOICE_API_KEY`; clients must then send `Authorization: Bearer <key>`.
- Maximum text length defaults to 1200 characters (`MYRA_VOICE_MAX_CHARS`).

## Deployment notes

Deploy this directory as its own Docker service (Dockerfile path: `myra-voice-lab/Dockerfile`, root directory: repository root). Do not point the production app at it until the service is deployed, health-checked, and the audio has been listened to on Android and Windows. Model download and CPU use depend on host capacity. No unlimited-capacity guarantee is implied.

## Safety / rollout

This branch is intentionally separate from `main`. No existing voice route is modified and no live deployment is triggered by these files. Merge and connect the new endpoint only after explicit user approval and successful audio testing.
