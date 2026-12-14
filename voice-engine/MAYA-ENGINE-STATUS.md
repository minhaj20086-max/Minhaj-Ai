# MYRA MAYA voice engine — experimental prototype

## What this is
A separate Bengali voice-cloning API prototype using AI4Bharat IndicF5. IndicF5 accepts text, a reference audio clip, and the exact transcript spoken in that clip. The model has not yet been loaded or quality-tested in this project. Explicit permission from the speaker is required before cloning.

## Isolation guarantee
- This service does not import, edit, or replace the production BF/TinySwara engine.
- The production Railway service remains separate and untouched.
- No production app routing is changed by this prototype.
- Production cutover is prohibited until the user listens to and approves test samples.

## Reference recording status
- The user-provided `4230.mp4` is available in the current working session.
- A 20-second mono 16 kHz WAV working clip was prepared from it for the reference workflow.
- The exact spoken transcript has NOT been generated or verified yet.
- Do not upload/use the sample for cloning until the speaker has confirmed permission and the transcript has been checked word-for-word.

## Current Railway findings (2026-12-14)
- Production project: `lavish-nourishment`, environment: `production`.
- Existing live services are `minhaj-ai-voice` and `Postgres`; both were healthy during the audit.
- `minhaj-ai-voice` is online on branch `main`; latest observed deployment is `SUCCESS`.
- Its configured memory limit is 1 GB. The last 24-hour observed memory peak was about 0.11 GB while the existing service was running; this is NOT a MAYA model-load test and does not prove the model will fit.
- No persistent volume is attached to the existing production voice service.
- The current Railway plan rejected a 1 GB volume request and reported a maximum of 500 MB; a 500 MB volume was staged instead.
- A separate `myra-maya-experimental` service has been staged (not deployed), using branch `feature/maya-reference-transcription`, root directory `/voice-engine`, and `Dockerfile.maya`.
- A 500 MB persistent volume `myra-maya-data` is staged at `/data` for that separate service.
- The staged Railway patch is `d3193c80-94a2-4e5d-af2d-679ab0509346` (13 changes). It has NOT been committed, so it creates no running service or deployment yet.
- No MAYA API key or MAYA reference files were configured in Railway.
- Do not deploy IndicF5 into the existing production service. The separate service still needs a secret, transcript/reference setup, and a measured memory/GPU plan.

## Required setup
1. Generate a draft transcript in a separate ASR worker, then manually verify every word against the original recording.
2. Confirm speaker permission for voice cloning.
3. Set a private `MYRA_MAYA_API_KEY` on the staged MAYA service without exposing it in source control.
4. Review the Railway staged patch and available compute limits before committing it.
5. Run model-load and synthesis tests under measured memory/GPU limits before deciding whether the selected Railway plan is sufficient.
6. Test Bengali naturalness, pronunciation, pacing, emotion, latency, memory, and English handling separately. IndicF5's published language list includes Bengali but does not list English, so English quality is not guaranteed.
7. Only after the user listens and approves may MYRA be routed to MAYA. Keep BF available as rollback.

## Current status
Prototype source and offline ASR helper are committed on branch `feature/maya-reference-transcription`. The working WAV clip is prepared, but transcript generation and human verification are pending. Railway's separate MAYA service and 500 MB data volume are staged but not deployed. MAYA has not been model-tested, given a reference voice, or connected to the app. Production BF/TinySwara and app routing remain untouched.
