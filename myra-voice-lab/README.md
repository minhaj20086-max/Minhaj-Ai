# MYRA Bengali Female Voice Lab (isolated test)

This is a separate prototype using `sulabhkatiyar/indic-tiny-tts-bengali` through ONNX Runtime CPU.

- Bengali text input, female voice output, 24 kHz mono WAV.
- Model files are fetched at runtime; safetensors/PyTorch weights are excluded.
- Endpoints: `GET /health`, `GET /self-test`, `POST /api/tts`.
- This model is a generic Bengali female speaker. It does **not** clone the user's supplied recording.
- It does not change, delete, or replace production TinySwara.
- Keep this lab separate until real audio quality and memory use are tested.
- Model weights: CC-BY-4.0; package code: MIT; follow the model's attribution notices.
