# MYRA Local Bengali Voice Engine

MYRA's local voice path uses the Bengali VITS model `facebook/mms-tts-ben` through Transformers. Text-to-audio inference runs on the same device; there is no ElevenLabs, Google/Azure TTS, hosted inference API, API key, or public voice server in this path.

## Desktop setup

1. Install Python 3.10 or newer.
2. In the repository folder, create a virtual environment and install:
   ```bash
   python -m venv .venv-myra-voice
   # Windows:
   .venv-myra-voice\\Scripts\\activate
   # macOS/Linux:
   source .venv-myra-voice/bin/activate
   pip install -r requirements-myra-local-voice.txt
   ```
3. Start the local engine:
   ```bash
   python myra_local_tts.py
   ```
4. Open MYRA and check the local engine status. The first run needs internet to download the model; later generation uses the cached local model and can work offline.

The runtime listens only on `127.0.0.1:8765`. Do not change this to `0.0.0.0`.

## Important limits

- This is an app-integrated local inference engine using an existing Bengali neural model, not a newly trained MYRA voice model. Training a unique MYRA identity requires licensed Bengali voice recordings and a separate training workflow.
- This first implementation targets desktop environments that can run Python. Android needs a native on-device model/runtime integration; this Python companion does not run inside an ordinary Android WebView.
- The Facebook MMS-TTS model is distributed under its own model license. Check that license and its non-commercial restrictions before commercial distribution.
- The pre-existing MYRA voice settings and voice modules are kept separate. Do not delete or overwrite them while testing this local path.
