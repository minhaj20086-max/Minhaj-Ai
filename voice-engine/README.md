# MYRA Built-in Bengali Female Voice Engine

## Goal

Ship MYRA's Bengali female text-to-speech model inside MINHAJ AI for Android and Windows. Speech synthesis must run locally after installation. No separate TTS application, hosted TTS endpoint, API key, or per-request network connection is part of the target design.

## Non-breaking rule

Do not change the current voice provider order or remove the existing Android bridge until the replacement model has been trained, exported, packaged, and playback-tested on both Android and Windows. MINHAJ's male voice must remain unchanged.

## Target architecture

- Train/export a Bengali voice as ONNX.
- Bundle the ONNX model, its model configuration, and required runtime assets inside the app's own package.
- Android: load the bundled model through an in-process native ONNX TTS runtime; do not query Android for a separate Sherpa TTS provider.
- Windows: load the same bundled model through an in-process ONNX runtime.
- Expose one MYRA-only JavaScript bridge with `getStatus`, `speak(text, volume)`, and `stop()`.
- Keep model files under `voice-engine/models/myra-bn-female/`; do not commit large model binaries to Git. Publish signed/versioned model assets with the app release and package them into the Android/Windows installers.

## Training data and licensing

Candidate starter corpus: OpenSLR SLR37 Bangladesh Bengali (bn-BD), 586 MB, CC BY-SA 4.0. It is a multi-speaker corpus; its landing page does not identify which speakers are women. Therefore it must NOT be treated as a female-only corpus until the archive metadata and speaker recordings have been inspected. Do not train a single-speaker MYRA identity by mixing unknown speakers.

Before training:
1. Download and inspect the official archive and its license.
2. Read speaker metadata and identify a suitably licensed female speaker or a consented/licensed female-only set.
3. Verify that the selected speaker has enough clean, correctly transcribed recordings.
4. Keep attribution and share-alike obligations with the model release.
5. Do not imitate a named real person or use a voice without suitable rights.

## Training and release gates

1. **Data audit:** document speaker ID, gender evidence, hours, transcript quality, and license.
2. **Training:** run the reproducible Piper/VITS training recipe in a temporary GPU notebook. A free GPU runtime is best-effort only; quotas and availability are not guaranteed.
3. **Evaluation:** test Bengali pronunciation, punctuation, long text, latency, memory use, and voice consistency. Listen to generated samples before accepting the model.
4. **Export:** produce ONNX model + matching JSON config + phoneme/token assets; record checksums and licenses.
5. **Android integration:** add the ONNX runtime and model as app assets, implement in-process synthesis, and remove the external-provider lookup only after device tests pass.
6. **Windows integration:** package the same model/runtime with the Electron desktop app and test offline playback.
7. **Cutover:** route MYRA to the bundled engine only after both platform tests pass. Preserve MINHAJ's male voice path.

## Current status

Planning/scaffold only. No new MYRA model has been trained or exported yet. The current Android implementation still looks for a separately installed Sherpa TTS provider. No claim of in-app offline integration or successful device playback should be made until the release gates above pass.
