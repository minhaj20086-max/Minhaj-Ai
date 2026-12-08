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
if (!manifest.includes("android.permission.RECORD_AUDIO")) {
  manifest = manifest.replace("<manifest", '<manifest\n    xmlns:tools="http://schemas.android.com/tools"');
  manifest = manifest.replace("<application", '<uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent><intent><action android:name="android.speech.RecognitionService" /></intent></queries>\n    <application');
  fs.writeFileSync(manifestPath, manifest);
}
const listenerPath = path.join(javaDir, "MyraWhatsAppNotificationService.java");
fs.copyFileSync(path.join(root, "android-native/MyraWhatsAppNotificationService.java"), listenerPath);
let finalManifest = fs.readFileSync(manifestPath, "utf8");
if (!finalManifest.includes("MyraWhatsAppNotificationService")) {
  finalManifest = finalManifest.replace("</application>", '    <service android:name=".MyraWhatsAppNotificationService" android:label="MYRA WhatsApp Assistant" android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE" android:exported="true"><intent-filter><action android:name="android.service.notification.NotificationListenerService" /></intent-filter></service>\\n  </application>');
  fs.writeFileSync(manifestPath, finalManifest);
}
console.log("Installed MYRA Android voice and WhatsApp notification reply services.");
