# MAYA Device Runtime — model compatibility assessment

Updated: 2026-12-14

## Decision
Do not integrate the currently discovered community ONNX export as a production Android voice model yet. Keep MAYA experimental and keep BF/TinySwara untouched.

## Evidence checked
- Official base model: `ai4bharat/IndicF5`
  - Model card lists Bengali among 11 supported languages.
  - Model is approximately 0.4B parameters and documents a reference-audio + exact-transcript conditioning workflow.
  - The official documented installation/inference path uses Python, Transformers and custom model code. The model card does not provide an official Android ONNX runtime package.
  - Voice cloning requires explicit permission for the reference speaker.
- Community ONNX candidate: `developerabu/IndicF5-ONNX`
  - Describes a DiT denoiser + Vocos vocoder ONNX pipeline.
  - Its listed FP32 static DiT file is approximately 1.3 GB, before runtime memory, vocoder, tokenizer/text frontend, reference audio, and app overhead.
  - The repository lists Hindi and Tamil sample assets; Bengali parity and Android-device performance are not established by that page.
  - This is a community conversion, not an official AI4Bharat mobile release.

## Platform assessment
### Android
Status: BLOCKED pending a smaller/validated model package.
- A 1.3 GB FP32 model is not an acceptable default download for a phone-first app.
- No verified Android execution package, tokenizer/frontend integration, vocoder integration, Bengali output parity test, peak-RAM measurement, or thermal/latency test is present in this repository.
- Do not add the large model to the APK or silently fall back to cloud inference.
- Next gate: obtain a complete quantized export with all model components and licensing/redistribution terms; run Bengali reference tests; measure on the target phone before integrating.

### Windows
Status: EXPERIMENTAL candidate only.
- Local ONNX Runtime execution may be technically possible, but the full pipeline and required text frontend must be verified.
- The 1.3 GB FP32 DiT file is a large download and does not establish acceptable CPU latency or RAM use.
- Next gate: benchmark complete end-to-end Bengali synthesis on a Windows machine, including peak RAM and cold-start time.

## Runtime integration status
- Existing `myra-voice-engine.js` adapter contract remains unchanged.
- Existing Android `MyraCommanderPlugin.java` is not an IndicF5 inference runtime; Android system TextToSpeech methods must not be described as the custom MAYA voice.
- `desktop_assistant.py` currently uses `pyttsx3`, not the custom MAYA model.
- No model download, remote TTS endpoint, or Railway deployment was added.
- BF/TinySwara and production voice routing remain unchanged.

## Acceptance gates before enabling MAYA
1. Complete model package and checksum manifest are available.
2. Bengali text frontend + DiT + vocoder run fully offline.
3. Bengali test phrases pass intelligibility and pronunciation review.
4. User-provided reference audio has an exact transcript and explicit speaker permission.
5. Android and Windows each pass real-device RAM, latency, crash, and thermal checks.
6. User listens to samples and explicitly approves before any production voice switch.

## Sources
- Official model card: https://huggingface.co/ai4bharat/IndicF5
- Community ONNX conversion: https://huggingface.co/developerabu/IndicF5-ONNX
