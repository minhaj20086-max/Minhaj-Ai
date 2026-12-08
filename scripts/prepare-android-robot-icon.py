from pathlib import Path
root = Path("android/app/src/main/res")
(root / "mipmap-anydpi-v26").mkdir(parents=True, exist_ok=True)
(root / "drawable").mkdir(parents=True, exist_ok=True)

# Adaptive launcher icon: metallic robot helmet, glowing red eyes, and M emblem.
(root / "drawable" / "ic_robot_foreground.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="#101722" android:pathData="M0,0h108v108h-108z"/>
    <path android:fillColor="#242f3d" android:strokeColor="#dce5ef" android:strokeWidth="2" android:pathData="M54,5 C32,5 17,18 13,39 L17,73 32,91 54,101 76,91 91,73 95,39 C91,18 76,5 54,5Z"/>
    <path android:fillColor="#080d15" android:strokeColor="#8e9bab" android:strokeWidth="1.5" android:pathData="M54,9 L46,33 27,28 19,45 28,68 39,83 54,91 69,83 80,68 89,45 81,28 62,33Z"/>
    <path android:fillColor="#596879" android:pathData="M54,8 L46,32 54,42 62,32Z"/>
    <path android:fillColor="#ff1737" android:pathData="M54,13 L51,31 54,36 57,31Z"/>
    <path android:fillColor="#ff1737" android:pathData="M23,47 L43,42 49,50 43,57 27,55Z"/>
    <path android:fillColor="#ff1737" android:pathData="M85,47 L65,42 59,50 65,57 81,55Z"/>
    <path android:fillColor="#d9e2ed" android:pathData="M27,47 L43,44 38,48 28,51Z"/>
    <path android:fillColor="#d9e2ed" android:pathData="M81,47 L65,44 70,48 80,51Z"/>
    <path android:fillColor="#111923" android:strokeColor="#9ba9b8" android:strokeWidth="2" android:pathData="M37,62 L49,57 54,64 59,57 71,62 67,83 54,91 41,83Z"/>
    <path android:fillColor="#090e16" android:strokeColor="#aeb9c6" android:strokeWidth="1.5" android:pathData="M44,68 L64,68 62,81 54,86 46,81Z"/>
    <path android:fillColor="#dce5ef" android:pathData="M43,96 L49,88 54,94 59,88 65,96 54,102Z"/>
    <path android:fillColor="#ff1737" android:pathData="M46,96 L50,91 54,96 58,91 62,96 54,100Z"/>
    <path android:strokeColor="#ff2948" android:strokeWidth="2" android:pathData="M7,37 L13,30 M101,37 L95,30 M8,70 L17,78 M100,70 L91,78"/>
    <path android:fillColor="#171f2a" android:strokeColor="#e0e8f0" android:strokeWidth="1.5" android:pathData="M8,39 a7,7 0,1 0,14 0 a7,7 0,1 0,-14 0 M86,39 a7,7 0,1 0,14 0 a7,7 0,1 0,-14 0"/>
</vector>""", encoding="utf-8")
(root / "drawable" / "ic_robot_background.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="24dp"/>
    <gradient android:angle="135" android:startColor="#05070c" android:centerColor="#18202d" android:endColor="#07090e"/>
</shape>""", encoding="utf-8")
(root / "mipmap-anydpi-v26" / "ic_launcher.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_robot_background"/>
    <foreground android:drawable="@drawable/ic_robot_foreground"/>
</adaptive-icon>""", encoding="utf-8")
(root / "mipmap-anydpi-v26" / "ic_launcher_round.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_robot_background"/>
    <foreground android:drawable="@drawable/ic_robot_foreground"/>
</adaptive-icon>""", encoding="utf-8")

manifest = Path("android/app/src/main/AndroidManifest.xml")
data = manifest.read_text(encoding="utf-8")
data = data.replace('android:icon="@mipmap/ic_launcher"', 'android:icon="@mipmap/ic_launcher"')
if 'android:roundIcon=' in data:
    import re
    data = re.sub(r'android:roundIcon="[^"]+"', 'android:roundIcon="@mipmap/ic_launcher_round"', data)
else:
    data = data.replace('android:icon="@mipmap/ic_launcher"', 'android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round"')
manifest.write_text(data, encoding="utf-8")
