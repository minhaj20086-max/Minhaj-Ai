const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const android = path.join(root, "android");
if (!fs.existsSync(android)) throw new Error("Android platform was not generated");
const iconSource = path.join(root, "assets/minhaj-app-icon.png");
if (!fs.existsSync(iconSource)) throw new Error("MINHAJ AI app icon is missing");
const resDir = path.join(android, "app/src/main/res");
const mipmapSizes = { "mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96, "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192 };
for (const [folder, size] of Object.entries(mipmapSizes)) {
  const dir = path.join(resDir, folder);
  if (!fs.existsSync(dir)) continue;
  for (const name of ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]) {
    fs.copyFileSync(iconSource, path.join(dir, name));
  }
}
const adaptiveDir = path.join(resDir, "mipmap-anydpi-v26");
if (fs.existsSync(adaptiveDir)) {
  const adaptive = '<?xml version="1.0" encoding="utf-8"?>\\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\\n  <background android:drawable="@android:color/black"/>\\n  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\\n</adaptive-icon>\\n';
  for (const name of ["ic_launcher.xml", "ic_launcher_round.xml"]) fs.writeFileSync(path.join(adaptiveDir, name), adaptive);
}

const javaDir = path.join(android, "app/src/main/java/com/minhajahmed/minhajai");
fs.mkdirSync(javaDir, { recursive: true });
fs.copyFileSync(path.join(root, "android-native/MyraCommanderPlugin.java"), path.join(javaDir, "MyraCommanderPlugin.java"));
const activityPath = path.join(javaDir, "MainActivity.java");
let activity = fs.readFileSync(activityPath, "utf8");
if (!activity.includes("MyraCommanderPlugin.class")) {
  activity = activity.replace(/(package [^;]+;)/, "$1\n\nimport com.minhajahmed.minhajai.MyraCommanderPlugin;");
  activity = activity.replace(/(public class MainActivity extends BridgeActivity\s*\{)/, "$1\n  @Override\n  public void onCreate(android.os.Bundle savedInstanceState) {\n    registerPlugin(MyraCommanderPlugin.class);\n    super.onCreate(savedInstanceState);\n  }");
  fs.writeFileSync(activityPath, activity);
}
const manifestPath = path.join(android, "app/src/main/AndroidManifest.xml");
let manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes("android.permission.RECORD_AUDIO")) {
  manifest = manifest.replace("<manifest", '<manifest\n    xmlns:tools="http://schemas.android.com/tools"');
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
console.log("Installed MYRA Android voice-command bridge.");
