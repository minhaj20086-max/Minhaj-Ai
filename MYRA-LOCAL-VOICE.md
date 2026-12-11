# MYRA Local Bengali Voice Engine

MYRA uses a local Python voice runtime. Text-to-speech inference runs on the same computer; it does not call ElevenLabs, Google/Azure TTS, hosted inference APIs, or a public voice server.

## Windows setup

1. Install Python 3.10 or 3.11 and enable **Add Python to PATH**.
2. Accept the model conditions at https://huggingface.co/EMTIAZZ/bangladeshi-bangla-tts-xtts-v2 and sign in locally with Hugging Face CLI (`.venv-myra-voice\\Scripts\\hf.exe auth login`). This is only for downloading model weights; speech generation remains local.
3. Place the authorized voice reference WAV beside the app as `myra-reference-voice.wav`.
4. Run `setup-myra-local-voice-windows.bat`. It installs dependencies and downloads the Bangladeshi Bengali XTTS model into `xtts-bangla`.
5. Start MINHAJ AI desktop. Electron starts the local process. Open MYRA Settings and run the Bengali voice test.

The XTTS model is about 5.65 GB. The model card recommends around 6 GB GPU memory; CPU inference may be slow. First download needs internet; later inference is local. Keep the app folder and model directory together.

## Voice reference

The app expects `myra-reference-voice.wav` in the same folder as `myra_local_tts.py`. The supplied reference video must be converted to mono WAV before use. The runtime uses that WAV as the speaker reference. It does not upload the recording.

## Android and hosted website

This Python companion currently targets Windows desktop only. Android native on-device inference and hosted website connection are not implemented by this runtime. Do not claim offline MYRA speech on Android or a normal hosted website until a native integration is added and tested.

## License and responsible use

The Bangladeshi XTTS v2 checkpoint is under the Coqui Public Model License and is non-commercial. It is not suitable for commercial/production use without separate rights. Clone only a speaker who has explicitly consented, and label generated speech as synthetic. The checkpoint is a pre-trained model guided by the supplied reference clip; it is not a newly trained unique MYRA model.

The previous MYRA voice settings and MINHAJ's separate male voice path remain separate.
