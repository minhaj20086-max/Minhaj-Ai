package com.minhajahmed.minhajai;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.AlarmClock;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;
import java.util.ArrayList;
import java.util.Locale;

@CapacitorPlugin(name = "MyraCommander")
public class MyraCommanderPlugin extends Plugin {
  @PluginMethod
  public void recognizeOnce(PluginCall call) {
    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "bn-BD");
    intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "BOSS, MYRA শুনছে। আপনার নির্দেশ বলুন।");
    try { startActivityForResult(call, intent, "onSpeechResult"); }
    catch (Exception e) { call.reject("এই ডিভাইসে বাংলা Speech Recognition চালু করা যায়নি", e); }
  }

  @ActivityCallback
  private void onSpeechResult(PluginCall call, ActivityResult result) {
    if (call == null) return;
    if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
      call.reject("ভয়েস কমান্ড পাওয়া যায়নি"); return;
    }
    ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    if (matches == null || matches.isEmpty()) { call.reject("কোনো কথা শনাক্ত হয়নি"); return; }
    JSObject out = new JSObject(); out.put("text", matches.get(0)); call.resolve(out);
  }

  @PluginMethod
  public void openApp(PluginCall call) {
    String packageName = call.getString("packageName", "");
    if (packageName.isEmpty()) { call.reject("অ্যাপের নাম পাওয়া যায়নি"); return; }
    Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
    if (launch == null) { call.reject("এই অ্যাপটি ফোনে ইনস্টল করা নেই বা খোলা যাচ্ছে না"); return; }
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    getActivity().startActivity(launch); call.resolve();
  }

  @PluginMethod
  public void setAlarm(PluginCall call) {
    Integer hour = call.getInt("hour"), minute = call.getInt("minute");
    if (hour == null || minute == null || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      call.reject("অ্যালার্মের সময় ঠিক নয়"); return;
    }
    Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM);
    intent.putExtra(AlarmClock.EXTRA_HOUR, hour);
    intent.putExtra(AlarmClock.EXTRA_MINUTES, minute);
    intent.putExtra(AlarmClock.EXTRA_MESSAGE, call.getString("message", "MYRA Alarm"));
    intent.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
    if (intent.resolveActivity(getContext().getPackageManager()) == null) { call.reject("অ্যালার্ম অ্যাপ পাওয়া যায়নি"); return; }
    getActivity().startActivity(intent); call.resolve();
  }

  @PluginMethod
  public void dial(PluginCall call) {
    String number = call.getString("number", "");
    if (number.isEmpty()) { call.reject("ফোন নম্বর পাওয়া যায়নি"); return; }
    Intent intent = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(number)));
    getActivity().startActivity(intent); call.resolve();
  }

  @PluginMethod
  public void composeSms(PluginCall call) {
    String number = call.getString("number", ""), message = call.getString("message", "");
    Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number)));
    intent.putExtra("sms_body", message);
    getActivity().startActivity(intent); call.resolve();
  }

  @PluginMethod
  public void openSettings(PluginCall call) {
    String panel = call.getString("panel", "settings");
    String action = Settings.ACTION_SETTINGS;
    if ("wifi".equals(panel)) action = Settings.ACTION_WIFI_SETTINGS;
    else if ("bluetooth".equals(panel)) action = Settings.ACTION_BLUETOOTH_SETTINGS;
    else if ("sound".equals(panel)) action = Settings.ACTION_SOUND_SETTINGS;
    else if ("display".equals(panel)) action = Settings.ACTION_DISPLAY_SETTINGS;
    getActivity().startActivity(new Intent(action)); call.resolve();
  }
}
