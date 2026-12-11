#!/usr/bin/env python3
"""Create a Windows-compatible 256x256 ICO from the repository PNG icon."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "assets" / "minhaj-ai-icon.png"
target = root / "assets" / "minhaj-ai-icon-256.ico"
with Image.open(source) as image:
    image = image.convert("RGBA")
    image = image.resize((256, 256), Image.Resampling.LANCZOS)
    image.save(target, format="ICO", sizes=[(256, 256)])
with Image.open(target) as check:
    if check.format != "ICO" or check.size != (256, 256):
        raise SystemExit("Generated Windows icon is invalid")
print("Generated 256x256 Windows icon:", target)
