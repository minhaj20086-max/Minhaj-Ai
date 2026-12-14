# MYRA MAYA voice engine — experimental prototype

## What this is
A separate Bengali voice-cloning API prototype using AI4Bharat IndicF5. IndicF5 supports Bengali and accepts (1) text, (2) a reference audio clip, and (3) the exact transcript spoken in that clip. Its model card describes a 0.4B-parameter model trained on 1,417 hours of speech and licensed MIT. The model card requires explicit permission for any cloned voice.

## Isolation guarantee
- This service does not import, edit, or replace `myra-tts-server.py`.
- The production BF/TinySwara service remains the active engine.
- No production app routing is changed by this prototype.
- Production cutover is prohibited until listening tests pass.

## Required setup
1. Provide a clean WAV reference sample (3–30 seconds) and its exact transcript.
2. Set `MYRA_MAYA_API_KEY` and mount persistent storage at `/data`.
3. Deploy this directory as a separate Railway service using `Dockerfile.maya`.
4. Allocate memory/GPU based on actual model-load tests; the current 1 GB Railway instance is not assumed sufficient for this 0.4B model.
5. Test Bengali naturalness, pronunciation, pacing, emotion, latency, memory, and English handling separately. IndicF5's published language list includes Bengali but does not list English, so English quality is not guaranteed.
6. Only after the user listens and approves may MYRA be routed to MAYA. BF stays available as rollback.

## Current status
Prototype source added; not deployed or model-tested. A reference recording and transcript are still required. The user's previously supplied 4230.mp4 was not available in the current accessible file set, so no voice sample has been silently substituted.
