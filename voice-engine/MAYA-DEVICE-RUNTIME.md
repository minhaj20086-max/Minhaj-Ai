# MYRA MAYA — Device-local runtime (required architecture)

## User requirement
All MAYA speech inference must execute on the device that is speaking:
- Android app: phone CPU/NPU/GPU and phone RAM.
- Windows desktop app: PC CPU/GPU and PC RAM.
- No Railway/Render/Cloudflare/remote TTS inference and no per-request audio upload.
- Download the model package once (when online), verify its checksum, then run offline.

## Important distinction
The current `voice-engine/maya_server.py` is only an isolated model experiment. It loads PyTorch IndicF5 in a Python server process, so deploying it to Railway would consume Railway RAM. **Do not deploy that server for the requested device-local setup.** It is not the final Android/Windows runtime.

## Device architecture
### Android
1. Package a quantized, compatible model under the app's private files directory (download-once model asset if APK size is too large).
2. Run inference inside the Android app process using a supported native runtime (ONNX Runtime Mobile or another verified Android runtime).
3. Expose a Capacitor plugin with `getStatus()`, `loadModel()`, `speak(text, volume)`, and `stop()`.
4. Keep model loading lazy; release inference memory when voice mode is idle; serialize synthesis jobs; handle low-memory conditions without crashing the app.
5. Do not call the remote MAYA prototype API.

### Windows
1. Package/download the matching quantized model and config locally.
2. Run inference in the desktop app's local process using ONNX Runtime (CPU by default; optional supported GPU execution provider).
3. Expose the same JS bridge contract so the UI does not need a separate code path.
4. Keep all audio synthesis local.

## Model compatibility gate
IndicF5 is a PyTorch model and its existence does not mean an Android/Windows ONNX export is already available. Before promising device execution:
- export and validate the exact model architecture and vocoder;
- test Bengali output parity against the original model;
- measure peak RAM, model size, latency and thermal load on a real Android phone and Windows PC;
- quantize only if intelligibility and naturalness remain acceptable.
If export or phone memory is not viable, choose a smaller Bengali-capable model rather than silently sending speech to a cloud server.

## Voice protection
- Existing BF/TinySwara production service remains unchanged and active.
- MAYA is a separate experimental voice until both device targets pass audio tests.
- No production voice switch, Railway deployment, or BF modification is authorized by this document.

## Model compatibility assessment
See [MAYA-MODEL-COMPATIBILITY.md](./MAYA-MODEL-COMPATIBILITY.md). A community ONNX export was found, but its 1.3 GB FP32 DiT component and lack of demonstrated Bengali/Android parity make it unsuitable for direct production integration at this stage.

## Current implementation status
Architecture requirement documented and model compatibility risks assessed. Device-native MAYA inference is **not yet implemented or tested**. The existing JS voice-engine file is only an adapter contract; no Android or Windows MAYA model runtime has been attached yet. No model was downloaded into the app, no remote TTS was configured, and BF/TinySwara remains unchanged.
