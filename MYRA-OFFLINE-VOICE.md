# MYRA Offline Bengali Female Voice

MYRA now has a native Android bridge for the Sherpa-ONNX Bengali Coqui female TTS engine.

## Voice engine download

Install the official arm64-v8a Bengali female TTS engine APK:

https://huggingface.co/csukuangfj2/sherpa-onnx-apk/resolve/main/tts-engine-new/2.0.3/sherpa-onnx-2.0.3-arm64-v8a-ben-tts-engine-vits-coqui-bn-custom_female.apk

The APK contains the Bengali `bn-custom_female` model and registers a Sherpa-ONNX Android TextToSpeech service. The app locates the installed Sherpa service and explicitly selects it for MYRA speech.

## Android build

The Android build workflow copies `android-native/MyraCommanderPlugin.java`, declares Android TTS service package visibility, and builds the Capacitor APK. The web controller `myra-local-voice.js` calls the native `speakLocal` bridge. `script.js` prefers this offline engine when installed and leaves the existing female-only voice fallbacks unchanged when it is not installed.

## Notes

- Speech synthesis runs locally after the voice engine APK is installed.
- No TTS API key, paid TTS service, or per-request server quota is required.
- The engine APK is a separate Android system TTS provider; Android requires the user to confirm its installation.
- This does not make AI response generation offline; only text-to-speech is local.
- A successful build and real-device playback test are still required before calling the integration verified.