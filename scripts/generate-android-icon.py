from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import re

root = Path("android/app/src/main/res")
sizes = {"mdpi":48, "hdpi":72, "xhdpi":96, "xxhdpi":144, "xxxhdpi":192}
for density, size in sizes.items():
    folder = root / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    im = Image.new("RGBA", (size, size), (7, 15, 30, 255))
    px = im.load()
    cx = cy = (size - 1) / 2
    for y in range(size):
        for x in range(size):
            d = ((x-cx)**2 + (y-cy)**2)**0.5 / (size*0.72)
            glow = max(0, 1-d)
            px[x,y] = (int(7+4*glow), int(15+35*glow), int(30+65*glow), 255)
    draw = ImageDraw.Draw(im)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size*0.68))
    bbox = draw.textbbox((0,0), "M", font=font, stroke_width=max(1,size//80))
    tw, th = bbox[2]-bbox[0], bbox[3]-bbox[1]
    pos = ((size-tw)/2-bbox[0], (size-th)/2-bbox[1]-size*0.015)
    draw.text(pos, "M", font=font, fill=(235,248,255,255),
              stroke_width=max(1,size//80), stroke_fill=(35,170,255,255))
    draw.rounded_rectangle((size*.07,size*.07,size*.93,size*.93),
                           radius=size*.19, outline=(50,165,255,210), width=max(1,size//48))
    im.save(folder/"ic_launcher.png")
    im.save(folder/"ic_launcher_round.png")

manifest = Path("android/app/src/main/AndroidManifest.xml")
if manifest.exists():
    data = manifest.read_text()
    data = re.sub(r'android:icon="@mipmap/[^"]+"', 'android:icon="@mipmap/ic_launcher"', data)
    data = re.sub(r'android:roundIcon="@mipmap/[^"]+"', 'android:roundIcon="@mipmap/ic_launcher_round"', data)
    manifest.write_text(data)
