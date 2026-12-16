const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const android = path.join(root, "android");
if (!fs.existsSync(android)) throw new Error("Android platform was not generated");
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
if (!manifest.includes("android.intent.action.TTS_SERVICE")) {
  if (manifest.includes("</queries>")) {
    manifest = manifest.replace("</queries>", '<intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>');
  } else {
    manifest = manifest.replace("<application", '<queries><intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>\n    <application');
  }
  fs.writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("android.permission.INTERNET")) {
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.INTERNET" />\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("android.permission.RECORD_AUDIO")) {
  manifest = manifest.replace("<manifest", '<manifest\n    xmlns:tools="http://schemas.android.com/tools"');
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("android.permission.CAMERA")) {
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.CAMERA" />\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("android.permission.POST_NOTIFICATIONS")) {
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
// Declare YouTube visible to Android 11+ package-visibility checks so the official app can be resolved.
if (!manifest.includes('android:name="com.google.android.youtube"')) {
  if (manifest.includes("</queries>")) {
    manifest = manifest.replace("</queries>", '<package android:name="com.google.android.youtube" /></queries>');
  } else {
    manifest = manifest.replace("<application", '<queries><package android:name="com.google.android.youtube" /></queries>\n    <application');
  }
  fs.writeFileSync(manifestPath, manifest);
}
// Apply the MINHAJ AI robot artwork to every Android launcher icon density.
const iconSource = path.join(root, "assets/minhaj-ai-icon.png");
const resDir = path.join(android, "app/src/main/res");
if (fs.existsSync(iconSource) && fs.existsSync(resDir)) {
  for (const folder of fs.readdirSync(resDir).filter(name => name.startsWith("mipmap-") && name !== "mipmap-anydpi-v26")) {
    const targetDir = path.join(resDir, folder);
    fs.copyFileSync(iconSource, path.join(targetDir, "ic_launcher.png"));
    fs.copyFileSync(iconSource, path.join(targetDir, "ic_launcher_round.png"));
  }
}
// Bundle ML Kit vision models in the APK; image analysis runs on-device (no camera upload).
const appGradlePath = path.join(android, "app/build.gradle");
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, "utf8");
  const visionDependencies = [
    "implementation 'com.google.mlkit:image-labeling:17.0.9'",
    "implementation 'com.google.mlkit:face-detection:16.1.7'"
  ];
  for (const dependency of visionDependencies) {
    const coordinate = dependency.match(/com\.google\.mlkit:[^']+/)[0];
    if (!gradle.includes(coordinate)) {
      gradle = gradle.replace(/dependencies\s*\{/, match => match + "\n    " + dependency);
    }
  }
  fs.writeFileSync(appGradlePath, gradle);
}
console.log("Installed MYRA Android voice-command bridge.");
