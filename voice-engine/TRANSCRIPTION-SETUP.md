# MAYA reference-audio transcription (isolated helper)

This helper creates a **draft transcript** for the reference audio used by the experimental IndicF5 MAYA service.

## Why separate it
The current Railway voice service has a small memory allocation. Loading Whisper and IndicF5 in one process can cause out-of-memory failures. Run this helper on a separate worker or temporary computer; do not install it into the production BF/TinySwara service.

## Run
```bash
python -m venv .venv
# activate the environment, then:
pip install -r voice-engine/requirements-asr.txt
python voice-engine/transcribe_reference.py /path/to/4230.mp4 --model small --output maya-transcript.json
```

Whisper auto-detects Bengali/English. If needed, force Bengali with `--language bn`. The small model is a CPU/int8 compromise; accuracy is not guaranteed.

## Safety and quality gate
- The JSON output is a draft, not an approved transcript.
- Listen to the original audio and correct every word, punctuation, and language switch.
- Only submit the verified transcript with a voice sample the speaker has permissioned for this use.
- Keep the selected clip between 3 and 30 seconds and convert it to mono WAV at 16 kHz before sending it to MAYA.
- Do not route MYRA production speech to MAYA until the model loads, a reference is accepted, and Bengali/English samples are listened to and approved.
- BF/TinySwara remains untouched. This helper does not deploy or alter production routing.
