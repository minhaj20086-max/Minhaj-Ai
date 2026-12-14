# MAYA — same-phone Bengali female voice plan

## Goal

Speech synthesis must run on the same Android phone that runs MINHAJ AI. The model, inference runtime, and audio generation must use that app/device's CPU and available RAM. Do not send synthesis text or the private voice reference to Railway or a third-party TTS service.

## Android memory diagnostics added

`MyraCommander.getMayaDeviceInfo()` reports total physical RAM, currently available RAM, Android low-memory/low-RAM flags, and app memory class limits. This is diagnostic only. Android controls memory allocation; the app must never attempt to reserve all physical RAM. The diagnostics do not mean the speech model is installed or running.

## Small Bengali female model candidate

Evaluate [Indic Tiny TTS: Bengali](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-bengali) first for a low-memory on-device female voice:
- 22.5M parameters; about 90 MB for ONNX format according to its model card.
- Bengali female voice is available; the app must select female only.
- ONNX graphs are provided and the model is designed for CPU inference.
- Model weights are CC BY 4.0; code is MIT, with additional notices for bundled text-normalization assets. Preserve attribution and notices.
- This is a general Bengali female voice, NOT a clone of the user's supplied Maya sample. It is only a feasibility/base-voice candidate.

The model card's CPU speed figures are desktop benchmarks, not Android guarantees. Validate on the target Android device for Bengali and mixed Bengali-English pronunciation, latency, memory peak, and audio quality before enabling it as MYRA's primary voice.

## Personal Maya voice target

[AI4Bharat IndicF5](https://huggingface.co/ai4bharat/IndicF5) supports Bengali and reference-guided synthesis, but its 0.4B FP32 model is not an Android-ready package. It needs a verified Android-compatible export/runtime and memory profiling. Do not assume the ONNX community export is phone-ready.

The user's reference recording must remain private and outside Git. A human-checked exact transcript is required before voice conditioning. Do not invent the transcript or upload the recording to a public repository.

## Integration gates

1. Add/verify the Android ONNX Runtime dependency and model asset download/install flow.
2. Port or bundle the complete text frontend, acoustic model, and vocoder; verify the female voice path.
3. Load the model into the app process on the same phone, with available-memory checks and a safe unload path.
4. Add native MyraMaya status/load/speak/stop methods and connect them to `myra-maya-app.js`.
5. Run Bengali and English test sentences on the actual phone; measure peak memory and latency.
6. Only after listening approval, switch MYRA's primary route. Keep the existing BF voice untouched as a rollback backup until then.

## Current status

The Android bridge now exposes memory diagnostics. No Bengali model is bundled, no Android ONNX inference has been implemented or verified, and MAYA is not yet speaking through this device-local model. The production voice route has not been changed.
