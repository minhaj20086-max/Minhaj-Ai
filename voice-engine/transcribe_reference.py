"""Offline Bengali/English draft transcription for a MAYA reference clip.

Run in a separate worker/environment from IndicF5 to avoid competing for Railway RAM.
The transcript is a draft and MUST be checked against the recording before voice cloning.
"""
from __future__ import annotations
import argparse
import json
from pathlib import Path

from faster_whisper import WhisperModel


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("audio", help="Path to a WAV/MP3/MP4 reference recording")
    parser.add_argument("--model", default="small", choices=("tiny", "base", "small"))
    parser.add_argument("--language", default=None, help="Optional language code, e.g. bn or en")
    parser.add_argument("--output", default="reference-transcript.json")
    args = parser.parse_args()

    audio = Path(args.audio)
    if not audio.is_file():
        parser.error(f"Audio file not found: {audio}")
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        str(audio),
        language=args.language,
        task="transcribe",
        beam_size=5,
        vad_filter=True,
        condition_on_previous_text=False,
    )
    rows = [
        {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
        for s in segments
    ]
    result = {
        "language": info.language,
        "language_probability": round(info.language_probability, 4),
        "text": " ".join(row["text"] for row in rows).strip(),
        "segments": rows,
        "needs_human_verification": True,
        "note": "Verify every word against the original recording before using as a speaker-reference transcript.",
    }
    Path(args.output).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(result["text"])
    print(f"\nSaved draft transcript: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
