#!/usr/bin/env python3
"""MYRA Bengali voice dataset audit (safe pre-training step).

This tool does NOT train a model and does NOT infer a speaker's gender from
voice pitch or filenames. It inventories an SLR-style ZIP archive and prints
metadata rows that may help a human verify a female-only speaker selection.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import re
import zipfile
from collections import Counter
from pathlib import PurePosixPath

AUDIO_EXTS = {".wav", ".flac", ".mp3", ".ogg", ".m4a"}
META_EXTS = {".csv", ".tsv", ".txt", ".json"}
GENDER_KEYS = {"gender", "sex", "speaker_gender", "speaker_sex"}
SPEAKER_KEYS = {"speaker", "speaker_id", "spk", "spk_id", "client_id", "voice_id"}


def norm(value: str) -> str:
    return re.sub(r"[^a-z0-9_]", "", value.lower())


def read_text(zf: zipfile.ZipFile, name: str) -> str:
    raw = zf.read(name)
    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            pass
    return ""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip_file", help="Path to the official dataset ZIP")
    parser.add_argument("--report", default="myra-dataset-audit.json")
    args = parser.parse_args()

    with zipfile.ZipFile(args.zip_file) as zf:
        names = [n for n in zf.namelist() if not n.endswith("/")]
        audio = [n for n in names if PurePosixPath(n).suffix.lower() in AUDIO_EXTS]
        metadata = [n for n in names if PurePosixPath(n).suffix.lower() in META_EXTS]
        folder_counts = Counter(str(PurePosixPath(n).parent) for n in audio)
        meta_rows = []

        for name in metadata:
            suffix = PurePosixPath(name).suffix.lower()
            try:
                text = read_text(zf, name)
                if suffix in {".csv", ".tsv"}:
                    dialect = csv.excel_tab if suffix == ".tsv" else csv.excel
                    rows = csv.DictReader(io.StringIO(text), dialect=dialect)
                    for row in rows:
                        clean = {str(k): str(v) for k, v in row.items() if k is not None}
                        keys = {norm(k): v for k, v in clean.items()}
                        speaker = next((keys[k] for k in SPEAKER_KEYS if keys.get(k)), "")
                        gender = next((keys[k] for k in GENDER_KEYS if keys.get(k)), "")
                        if speaker or gender:
                            meta_rows.append({
                                "file": name,
                                "speaker_id": speaker,
                                "gender_field_value_unverified": gender,
                                "row": clean,
                            })
                elif suffix == ".json":
                    data = json.loads(text)
                    if isinstance(data, list):
                        for row in data:
                            if isinstance(row, dict):
                                keys = {norm(str(k)): str(v) for k, v in row.items()}
                                speaker = next((keys[k] for k in SPEAKER_KEYS if keys.get(k)), "")
                                gender = next((keys[k] for k in GENDER_KEYS if keys.get(k)), "")
                                if speaker or gender:
                                    meta_rows.append({
                                        "file": name,
                                        "speaker_id": speaker,
                                        "gender_field_value_unverified": gender,
                                        "row": row,
                                    })
            except Exception as exc:
                meta_rows.append({"file": name, "parse_error": str(exc)})

    report = {
        "dataset_archive": PurePosixPath(args.zip_file).name,
        "audio_file_count": len(audio),
        "metadata_files": metadata,
        "audio_by_parent_folder": folder_counts,
        "metadata_rows_with_speaker_or_gender_fields": meta_rows,
        "safety_notice": (
            "No gender has been inferred or verified. Manually confirm speaker "
            "identity, consent/licence, recording quality, transcript alignment, "
            "and that every selected recording belongs to the same approved "
            "female speaker before training MYRA. Do not train from mixed/unknown "
            "speakers. This report is not a trained voice model."
        ),
        "training_status": "NOT_TRAINED",
    }
    report["audio_by_parent_folder"] = dict(report["audio_by_parent_folder"])
    with open(args.report, "w", encoding="utf-8") as handle:
        json.dump(report, handle, ensure_ascii=False, indent=2)

    print(f"Audio files found: {len(audio)}")
    print(f"Metadata files found: {len(metadata)}")
    print(f"Potential speaker metadata rows: {len(meta_rows)}")
    print(f"Audit report written to: {args.report}")
    print("No model was trained. Female speaker identity must be verified manually.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
