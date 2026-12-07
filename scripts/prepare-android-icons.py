from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "assets" / "minhaj-app-icon.png"
res = root / "android" / "app" / "src" / "main" / "res"
if not source.is_file():
    raise SystemExit("MINHAJ AI icon asset is missing")
if not res.is_dir():
    raise SystemExit("Android resources folder is missing")

icon = Image.open(source).convert("RGBA")
densities = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
for folder, size in densities.items():
    target = res / folder
    target.mkdir(parents=True, exist_ok=True)
    resized = icon.resize((size, size), Image.Resampling.LANCZOS)
    resized.save(target / "ic_launcher.png")
    resized.save(target / "ic_launcher_round.png")
    canvas = Image.new("RGBA", (size * 3, size * 3), (0, 0, 0, 0))
    foreground = icon.resize((size * 2, size * 2), Image.Resampling.LANCZOS)
    canvas.alpha_composite(foreground, (size // 2, size // 2))
    canvas.save(target / "ic_launcher_foreground.png")

colors = res / "values"
colors.mkdir(parents=True, exist_ok=True)
(colors / "minhaj_icon_colors.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\\n'
    '<resources><color name="minhaj_icon_background">#000000</color></resources>\\n',
    encoding="utf-8",
)
adaptive = res / "mipmap-anydpi-v26"
adaptive.mkdir(parents=True, exist_ok=True)
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/minhaj_icon_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
(adaptive / "ic_launcher.xml").write_text(xml, encoding="utf-8")
(adaptive / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
print("Generated MINHAJ AI launcher icons for all Android densities.")
