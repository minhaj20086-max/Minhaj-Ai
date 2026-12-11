# MYRA Local Bengali Voice Engine

MYRA's local voice path uses the Bengali VITS model `facebook/mms-tts-ben` through Transformers. Text-to-audio inference runs on the same device; there is no ElevenLabs, Google/Azure TTS, hosted inference API, API key, or public voice server in this path.

## Windows desktop setup

1. Install Python 3.10 or newer and enable **Add Python to PATH**.
2. Run `setup-myra-local-voice-windows.bat` once. It creates `.venv-myra-voice` and installs the required packages.
3. Start MINHAJ AI desktop. Electron automatically starts the local voice process from that virtual environment.
4. Open MYRA Settings → **Engine পরীক্ষা** → **বাংলা কণ্ঠ পরীক্ষা**.

The first speech request downloads the Bengali model weights. After that, the cached model runs locally and speech generation can work offline. Keep the app folder and `.venv-myra-voice` together.

## Manual setup (other desktop systems)

1. Install Python 3.10 or newer.
2. Create a virtual environment and install:
   ```bash
   python3 -m venv .venv-myra-voice
   source .venv-myra-voice/bin/activate
   pip install -r requirements-myra-local-voice.txt
   ```
3. Start `python myra_local_tts.py`.
4. Open MYRA Settings and check the local engine status.

## Android and hosted website

The loopback Python runtime is a desktop companion only. It is not yet connected to the Android Capacitor app or a normal hosted website. Android needs a native on-device inference integration and a packaged Bengali model before offline voice can be claimed there.

The runtime listens only on `127.0.0.1:8765`. Do not change this to `0.0.0.0`.

## Important limits

- This is an app-integrated local inference engine using an existing Bengali neural model, not a newly trained MYRA voice model. Training a unique MYRA identity requires licensed Bengali voice recordings and a separate training workflow.
- This first implementation targets desktop environments that can run Python. Android needs a native on-device model/runtime integration; this Python companion does not run inside an ordinary Android WebView.
- The Facebook MMS-TTS model is distributed under its own model license. Check that license and its non-commercial restrictions before commercial distribution.
- The pre-existing MYRA voice settings and voice modules are kept separate. Do not delete or overwrite them while testing this local path.
