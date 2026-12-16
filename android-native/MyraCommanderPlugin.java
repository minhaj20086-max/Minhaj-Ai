package com.minhajahmed.minhajai;

import android.Manifest;
import android.app.ActivityManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.ImageLabeler;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;
import com.google.mlkit.vision.face.Face;
import com.google.mlkit.vision.face.FaceDetection;
import com.google.mlkit.vision.face.FaceDetector;
import com.google.mlkit.vision.face.FaceDetectorOptions;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.List;

import android.provider.AlarmClock;
import android.provider.Settings;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.provider.DocumentsContract;
import android.content.pm.ResolveInfo;
import android.content.pm.PackageManager;
import java.util.Collections;
import java.util.Comparator;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.Locale;
import java.util.HashMap;
import java.util.Map;
import android.speech.SpeechRecognizer;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.JSObject;
import java.util.ArrayList;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(
  name = "MyraCommander",
  permissions = {
    @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }),
    @Permission(alias = "camera", strings = { Manifest.permission.CAMERA }),
    @Permission(alias = "notifications", strings = { "android.permission.POST_NOTIFICATIONS" })
  }
)
public class MyraCommanderPlugin extends Plugin {
  private final Handler mainHandler = new Handler(Looper.getMainLooper());
  private SpeechRecognizer speechRecognizer;
  private PluginCall activeSpeechCall;
  private TextToSpeech myraLocalTts;
  private String myraLocalTtsEngine = "";
  private PluginCall pendingLocalSpeakCall;
  private String pendingLocalSpeakText = "";
  private float pendingLocalSpeakVolume = 0.85f;
  private final Map<String, PluginCall> localSpeechCalls = new HashMap<>();

  // Read Android OS memory headroom; no memory is reserved or cleared.
  @PluginMethod
  public void getMemoryInfo(PluginCall call) {
    try {
      ActivityManager manager = (ActivityManager) getContext().getSystemService(android.content.Context.ACTIVITY_SERVICE);
      ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
      manager.getMemoryInfo(info);
      JSObject result = new JSObject();
      result.put("ok", info.totalMem > 0);
      result.put("totalBytes", info.totalMem);
      result.put("availableBytes", info.availMem);
      result.put("lowMemory", info.lowMemory);
      result.put("thresholdBytes", info.threshold);
      result.put("source", "android-activity-manager");
      call.resolve(result);
    } catch (Exception e) {
      call.reject("Android RAM তথ্য পড়া যায়নি: " + e.getMessage());
    }
  }

  private JSONObject myraPcRequest(String host, int port, JSONObject request) throws Exception {
    InetAddress address = InetAddress.getByName(host);
    if (!address.isSiteLocalAddress()) throw new SecurityException("শুধু একই Wi-Fi/LAN-এর private IP ব্যবহার করা যাবে।");
    try (Socket socket = new Socket()) {
      socket.connect(new InetSocketAddress(address, port), 4000);
      socket.setSoTimeout("ollama-chat".equals(request.optString("task")) ? 125000 : 5000);
      BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), StandardCharsets.UTF_8));
      BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
      writer.write(request.toString());
      writer.newLine();
      writer.flush();
      String line = reader.readLine();
      if (line == null || line.length() > 65536) throw new IllegalStateException("PC companion থেকে সঠিক উত্তর পাওয়া যায়নি।");
      return new JSONObject(line);
    }
  }

  @PluginMethod
  public void pairWithPc(PluginCall call) {
    String host = call.getString("host", "").trim();
    String code = call.getString("code", "").trim();
    int port = call.getInt("port", 43771);
    if (host.isEmpty() || !code.matches("\\d{6}") || port < 1 || port > 65535) {
      call.reject("PC-এর LAN IP, ৬ সংখ্যার PIN এবং সঠিক port দিন।"); return;
    }
    try {
      JSONObject request = new JSONObject();
      request.put("type", "pair"); request.put("code", code);
      JSONObject response = myraPcRequest(host, port, request);
      if (!response.optBoolean("ok")) { call.reject(response.optString("error", "Pairing ব্যর্থ হয়েছে।")); return; }
      getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE).edit()
        .putString("host", host).putInt("port", port).putString("token", response.getString("token"))
        .putString("pcName", response.optString("pcName", "Windows PC")).putBoolean("ollamaEnabled", response.optBoolean("ollamaEnabled", false)).apply();
      JSObject result = new JSObject();
      result.put("ok", true); result.put("pcName", response.optString("pcName", "Windows PC"));
      result.put("memory", response.optJSONObject("memory"));
      call.resolve(result);
    } catch (Exception e) { call.reject("PC pairing হয়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void getPairedPcMemoryInfo(PluginCall call) {
    try {
      android.content.SharedPreferences prefs = getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE);
      String host = prefs.getString("host", ""); String token = prefs.getString("token", "");
      int port = prefs.getInt("port", 43771);
      if (host.isEmpty() || token.isEmpty()) { call.resolve(new JSObject().put("ok", false).put("paired", false)); return; }
      JSONObject request = new JSONObject(); request.put("type", "memory"); request.put("token", token);
      JSONObject response = myraPcRequest(host, port, request);
      JSObject result = new JSObject();
      result.put("ok", response.optBoolean("ok")); result.put("paired", response.optBoolean("ok"));
      result.put("pcName", response.optString("pcName", prefs.getString("pcName", "Windows PC")));
      result.put("ollamaEnabled", response.optBoolean("ollamaEnabled", false));
      result.put("memory", response.optJSONObject("memory"));
      call.resolve(result);
    } catch (Exception e) { call.reject("Paired PC-এর RAM পাওয়া যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void runPcTextStats(PluginCall call) {
    String input = call.getString("input", "");
    if (input.length() > 200000) { call.reject("২০0 KB-এর বেশি লেখা পাঠানো যাবে না।"); return; }
    try {
      android.content.SharedPreferences prefs = getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE);
      String host = prefs.getString("host", ""); String token = prefs.getString("token", "");
      int port = prefs.getInt("port", 43771);
      if (host.isEmpty() || token.isEmpty()) { call.reject("আগে Windows PC pair করতে হবে।"); return; }
      JSONObject request = new JSONObject(); request.put("type", "compute"); request.put("task", "text-stats");
      request.put("token", token); request.put("input", input);
      JSONObject response = myraPcRequest(host, port, request);
      if (!response.optBoolean("ok")) { call.reject(response.optString("error", "PC task ব্যর্থ হয়েছে।")); return; }
      JSObject result = new JSObject(); result.put("ok", true); result.put("pcName", response.optString("pcName"));
      result.put("result", response.optJSONObject("result")); call.resolve(result);
    } catch (Exception e) { call.reject("PC-তে কাজ পাঠানো যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void getPcOllamaModels(PluginCall call) {
    try {
      android.content.SharedPreferences prefs = getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE);
      String host = prefs.getString("host", ""); String token = prefs.getString("token", "");
      int port = prefs.getInt("port", 43771);
      if (host.isEmpty() || token.isEmpty()) { call.reject("আগে Windows PC pair করতে হবে।"); return; }
      JSONObject request = new JSONObject(); request.put("type", "compute"); request.put("task", "ollama-models"); request.put("token", token);
      JSONObject response = myraPcRequest(host, port, request);
      if (!response.optBoolean("ok")) { call.reject(response.optString("error", "PC model list পাওয়া যায়নি।")); return; }
      JSObject result = new JSObject(); result.put("ok", true);
      JSArray modelList = new JSArray();
      JSONArray models = response.optJSONArray("models");
      if (models != null) for (int i = 0; i < models.length(); i++) modelList.put(models.optString(i));
      result.put("models", modelList);
      call.resolve(result);
    } catch (Exception e) { call.reject("PC model list পাওয়া যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void runPcOllamaChat(PluginCall call) {
    String prompt = call.getString("prompt", "");
    String model = call.getString("model", "").trim();
    if (prompt.trim().isEmpty() || prompt.length() > 8000) { call.reject("Prompt ফাঁকা বা ৮,০০০ অক্ষরের বেশি।"); return; }
    if (!model.matches("[a-zA-Z0-9._:/-]{1,100}")) { call.reject("Installed model-এর নাম সঠিকভাবে দিন।"); return; }
    try {
      android.content.SharedPreferences prefs = getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE);
      String host = prefs.getString("host", ""); String token = prefs.getString("token", "");
      int port = prefs.getInt("port", 43771);
      if (host.isEmpty() || token.isEmpty()) { call.reject("আগে Windows PC pair করতে হবে।"); return; }
      JSONObject request = new JSONObject();
      request.put("type", "compute"); request.put("task", "ollama-chat");
      request.put("token", token); request.put("model", model); request.put("prompt", prompt);
      JSONObject response = myraPcRequest(host, port, request);
      if (!response.optBoolean("ok")) { call.reject(response.optString("error", "PC AI inference ব্যর্থ হয়েছে।")); return; }
      JSObject result = new JSObject();
      result.put("ok", true); result.put("pcName", response.optString("pcName"));
      result.put("model", response.optString("model")); result.put("response", response.optString("response"));
      result.put("evalCount", response.optLong("evalCount", 0));
      call.resolve(result);
    } catch (Exception e) { call.reject("PC AI inference ব্যর্থ: " + e.getMessage()); }
  }

  @PluginMethod
  public void unpairPc(PluginCall call) {
    boolean remoteRevoked = false;
    try {
      android.content.SharedPreferences prefs = getContext().getSharedPreferences("myra_hybrid_peer", android.content.Context.MODE_PRIVATE);
      String host = prefs.getString("host", ""); String token = prefs.getString("token", "");
      int port = prefs.getInt("port", 43771);
      if (!host.isEmpty() && !token.isEmpty()) {
        try {
          JSONObject request = new JSONObject(); request.put("type", "unpair"); request.put("token", token);
          JSONObject response = myraPcRequest(host, port, request);
          remoteRevoked = response.optBoolean("ok");
        } catch (Exception ignored) { remoteRevoked = false; }
      }
      prefs.edit().clear().apply();
      JSObject result = new JSObject();
      result.put("ok", true);
      result.put("remoteRevoked", remoteRevoked);
      call.resolve(result);
    } catch (Exception e) { call.reject("PC pairing সরানো যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void notifyTaskCompleted(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
      requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
      return;
    }
    showTaskNotification(call);
  }

  @PermissionCallback
  private void notificationPermissionCallback(PluginCall call) {
    if (call == null) return;
    if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
      showTaskNotification(call);
    } else {
      call.reject("নোটিফিকেশন অনুমতি দেওয়া হয়নি। Android Settings থেকে অনুমতি দিন।");
    }
  }

  private void showTaskNotification(PluginCall call) {
    try {
      String title = call.getString("title", "MYRA — কাজ সম্পন্ন");
      String body = call.getString("body", "BOSS, তোমার দেওয়া কাজটি শেষ হয়েছে।");
      String channelId = "myra_task_updates";
      NotificationManager manager = (NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
      if (Build.VERSION.SDK_INT >= 26) {
        NotificationChannel channel = new NotificationChannel(channelId, "MYRA কাজের নোটিফিকেশন", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("MYRA কাজ শেষ হলে জানাবে");
        manager.createNotificationChannel(channel);
      }
      Notification.Builder builder = Build.VERSION.SDK_INT >= 26
        ? new Notification.Builder(getContext(), channelId)
        : new Notification.Builder(getContext());
      builder.setSmallIcon(getContext().getApplicationInfo().icon)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(new Notification.BigTextStyle().bigText(body))
        .setAutoCancel(true);
      manager.notify(6201, builder.build());
      JSObject result = new JSObject();
      result.put("shown", true);
      call.resolve(result);
    } catch (Exception e) {
      call.reject("নোটিফিকেশন দেখানো যায়নি: " + e.getMessage());
    }
  }

  @PluginMethod
  public void recognizeOnce(PluginCall call) {
    if (getPermissionState("microphone") != PermissionState.GRANTED) {
      requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
      return;
    }
    beginRecognition(call);
  }

  @PermissionCallback
  private void microphonePermissionCallback(PluginCall call) {
    if (call == null) return;
    if (getPermissionState("microphone") == PermissionState.GRANTED) beginRecognition(call);
    else call.reject("মাইক্রোফোন অনুমতি দেওয়া হয়নি। Android Settings থেকে অনুমতি দিন।");
  }

  private void beginRecognition(PluginCall call) {
    mainHandler.post(() -> {
      if (activeSpeechCall != null) {
        call.reject("আগের ভয়েস শোনা এখনো চলছে।");
        return;
      }
      if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
        call.reject("এই ফোনে Speech Recognition service পাওয়া যায়নি।");
        return;
      }
      try {
        activeSpeechCall = call;
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
          @Override public void onReadyForSpeech(Bundle params) {}
          @Override public void onBeginningOfSpeech() {}
          @Override public void onRmsChanged(float rmsdB) {}
          @Override public void onBufferReceived(byte[] buffer) {}
          @Override public void onEndOfSpeech() {}
          @Override public void onEvent(int eventType, Bundle params) {}
          @Override public void onPartialResults(Bundle partialResults) {}
          @Override public void onResults(Bundle results) {
            ArrayList<String> matches = results == null ? null :
              results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches == null || matches.isEmpty() || matches.get(0).trim().isEmpty()) {
              finishSpeechError("কোনো কথা শনাক্ত হয়নি।");
              return;
            }
            PluginCall pending = activeSpeechCall;
            releaseRecognizer();
            if (pending != null) {
              JSObject out = new JSObject();
              out.put("text", matches.get(0));
              pending.resolve(out);
            }
          }
          @Override public void onError(int error) {
            String message;
            switch (error) {
              case SpeechRecognizer.ERROR_NO_MATCH:
              case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                finishSpeechNoResult();
                return;
              case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                message = "মাইক্রোফোন অনুমতি পাওয়া যায়নি।"; break;
              case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                message = "Speech Recognition ব্যস্ত আছে। একটু পরে চেষ্টা করুন।"; break;
              case SpeechRecognizer.ERROR_NETWORK:
              case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                message = "Speech Recognition-এর নেটওয়ার্ক সংযোগ নেই।"; break;
              default:
                message = "ভয়েস শনাক্ত করা যায়নি (কোড " + error + ")।";
            }
            finishSpeechError(message);
          }
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "bn-BD");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "bn-BD");
        intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
        speechRecognizer.startListening(intent);
      } catch (Exception e) {
        finishSpeechError("বাংলা Speech Recognition চালু করা যায়নি: " + e.getMessage());
      }
    });
  }

  private void finishSpeechError(String message) {
    PluginCall pending = activeSpeechCall;
    releaseRecognizer();
    if (pending != null) pending.reject(message);
  }

  private void finishSpeechNoResult() {
    PluginCall pending = activeSpeechCall;
    releaseRecognizer();
    if (pending != null) {
      JSObject out = new JSObject();
      out.put("text", "");
      pending.resolve(out);
    }
  }

  private void releaseRecognizer() {
    SpeechRecognizer current = speechRecognizer;
    speechRecognizer = null;
    activeSpeechCall = null;
    if (current != null) {
      try { current.cancel(); } catch (Exception ignored) {}
      try { current.destroy(); } catch (Exception ignored) {}
    }
  }

  @PluginMethod
  public void stopRecognition(PluginCall call) {
    mainHandler.post(() -> {
      PluginCall pending = activeSpeechCall;
      releaseRecognizer();
      if (pending != null) pending.reject("BOSS ভয়েস বন্ধ করেছেন।");
      call.resolve();
    });
  }

  @PluginMethod
  public void requestCameraPermission(PluginCall call) {
    if (getPermissionState("camera") == PermissionState.GRANTED) {
      JSObject result = new JSObject();
      result.put("granted", true);
      call.resolve(result);
      return;
    }
    requestPermissionForAlias("camera", call, "cameraAccessPermissionCallback");
  }

  @PermissionCallback
  private void cameraAccessPermissionCallback(PluginCall call) {
    if (call == null) return;
    if (getPermissionState("camera") == PermissionState.GRANTED) {
      JSObject result = new JSObject();
      result.put("granted", true);
      call.resolve(result);
    } else {
      call.reject("MYRA-কে দেখার জন্য Android Camera permission দিতে হবে।");
    }
  }

  // Analyze captured JPEG frames entirely on-device with bundled ML Kit models.
  @PluginMethod
  public void analyzeVisionFrames(PluginCall call) {
    if (getPermissionState("camera") != PermissionState.GRANTED) {
      call.reject("ক্যামেরা অনুমতি ছাড়া MYRA দেখতে পারবে না।");
      return;
    }
    JSArray frames = call.getArray("frames");
    if (frames == null || frames.length() == 0 || frames.length() > 2) {
      call.reject("এক বা দুইটি ক্যামেরার ছবি প্রয়োজন।");
      return;
    }
    ImageLabeler labeler = ImageLabeling.getClient(ImageLabelerOptions.DEFAULT_OPTIONS);
    FaceDetectorOptions faceOptions = new FaceDetectorOptions.Builder()
      .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
      .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_NONE)
      .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_NONE)
      .build();
    FaceDetector faceDetector = FaceDetection.getClient(faceOptions);
    processVisionFrame(frames, 0, new JSArray(), call, labeler, faceDetector);
  }

  private void processVisionFrame(
    JSONArray frames, int index, JSArray results, PluginCall call,
    ImageLabeler labeler, FaceDetector faceDetector
  ) {
    if (index >= frames.length()) {
      labeler.close();
      faceDetector.close();
      JSObject output = new JSObject();
      output.put("frames", results);
      output.put("onDevice", true);
      call.resolve(output);
      return;
    }
    Bitmap bitmap = null;
    try {
      JSONObject frame = frames.getJSONObject(index);
      String dataUrl = frame.optString("image", "");
      int comma = dataUrl.indexOf(',');
      if (comma < 0 || !dataUrl.substring(0, comma).startsWith("data:image/jpeg;base64")) {
        throw new IllegalArgumentException("ক্যামেরার ছবির ফরম্যাট সঠিক নয়।");
      }
      byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
      bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
      if (bitmap == null) throw new IllegalArgumentException("ক্যামেরার ছবি খোলা যায়নি।");
      InputImage input = InputImage.fromBitmap(bitmap, 0);
      Bitmap currentBitmap = bitmap;
      com.google.android.gms.tasks.Task<List<ImageLabel>> labelTask = labeler.process(input);
      com.google.android.gms.tasks.Task<List<Face>> faceTask = faceDetector.process(input);
      Tasks.whenAllComplete(labelTask, faceTask)
        .addOnCompleteListener(getActivity(), completed -> {
          try {
            List<ImageLabel> labels = labelTask.isSuccessful() ? labelTask.getResult() : null;
            List<Face> faces = faceTask.isSuccessful() ? faceTask.getResult() : null;
            JSObject item = new JSObject();
            item.put("view", frame.optString("view", "ক্যামেরা"));
            JSArray labelArray = new JSArray();
            if (labels != null) {
              for (ImageLabel label : labels) {
                JSObject labelItem = new JSObject();
                labelItem.put("text", label.getText());
                labelItem.put("confidence", label.getConfidence());
                labelArray.put(labelItem);
              }
            }
            item.put("labels", labelArray);
            item.put("faceDetected", faces != null && !faces.isEmpty());
            if (faces != null && !faces.isEmpty()) {
              Rect box = faces.get(0).getBoundingBox();
              float center = box.centerX() / (float) currentBitmap.getWidth();
              item.put("facePosition", center < 0.36f ? "বাম দিকে" : (center > 0.64f ? "ডান দিকে" : "মাঝখানে"));
            }
            results.put(item);
            currentBitmap.recycle();
            processVisionFrame(frames, index + 1, results, call, labeler, faceDetector);
          } catch (Exception e) {
            currentBitmap.recycle();
            labeler.close();
            faceDetector.close();
            call.reject("ফোনের ভেতরে দৃশ্য বিশ্লেষণ করা যায়নি: " + e.getMessage());
          }
        });
    } catch (Exception e) {
      if (bitmap != null && !bitmap.isRecycled()) bitmap.recycle();
      labeler.close();
      faceDetector.close();
      call.reject("ফোনের ভেতরে ক্যামেরার ছবি পড়া যায়নি: " + e.getMessage());
    }
  }

  @PluginMethod
  public void setFlashlight(PluginCall call) {
    if (getPermissionState("camera") != PermissionState.GRANTED) {
      requestPermissionForAlias("camera", call, "cameraPermissionCallback");
      return;
    }
    applyFlashlight(call);
  }

  @PermissionCallback
  private void cameraPermissionCallback(PluginCall call) {
    if (call == null) return;
    if (getPermissionState("camera") == PermissionState.GRANTED) applyFlashlight(call);
    else call.reject("ফ্ল্যাশলাইট ব্যবহারের জন্য ক্যামেরা অনুমতি প্রয়োজন।");
  }

  private void applyFlashlight(PluginCall call) {
    try {
      Boolean enabled = call.getBoolean("enabled");
      if (enabled == null) { call.reject("লাইট অন/অফ নির্দেশ পাওয়া যায়নি।"); return; }
      CameraManager manager = (CameraManager) getContext().getSystemService(Activity.CAMERA_SERVICE);
      for (String id : manager.getCameraIdList()) {
        Boolean available = manager.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
        if (Boolean.TRUE.equals(available)) {
          manager.setTorchMode(id, enabled);
          JSObject result = new JSObject();
          result.put("enabled", enabled);
          call.resolve(result);
          return;
        }
      }
      call.reject("এই ফোনে LED ফ্ল্যাশলাইট পাওয়া যায়নি।");
    } catch (Exception e) { call.reject("ফ্ল্যাশলাইট নিয়ন্ত্রণ করা যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void openFileBrowser(PluginCall call) {
    try {
      Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
      intent.addCategory(Intent.CATEGORY_OPENABLE);
      intent.setType("*/*");
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getActivity().startActivity(intent);
      call.resolve();
    } catch (Exception e) {
      call.reject("ফাইল ব্রাউজার খোলা যায়নি: " + e.getMessage());
    }
  }

  // Open an explicitly requested YouTube search/video in the official Android app when installed.
  // Only allow YouTube-owned hosts; otherwise reject the request.
  @PluginMethod
  public void openYouTube(PluginCall call) {
    String rawUrl = call.getString("url", "");
    try {
      Uri uri = Uri.parse(rawUrl);
      String host = uri.getHost();
      if (!"youtube.com".equalsIgnoreCase(host) &&
          !"www.youtube.com".equalsIgnoreCase(host) &&
          !"m.youtube.com".equalsIgnoreCase(host) &&
          !"youtu.be".equalsIgnoreCase(host)) {
        call.reject("শুধু YouTube-এর লিংক খোলা যাবে।");
        return;
      }
      Intent intent = new Intent(Intent.ACTION_VIEW, uri);
      intent.setPackage("com.google.android.youtube");
      if (intent.resolveActivity(getContext().getPackageManager()) == null) {
        intent.setPackage(null);
      }
      if (intent.resolveActivity(getContext().getPackageManager()) == null) {
        call.reject("YouTube অ্যাপ বা উপযুক্ত ব্রাউজার পাওয়া যায়নি।");
        return;
      }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getActivity().startActivity(intent);
      JSObject result = new JSObject();
      result.put("opened", true);
      result.put("url", rawUrl);
      result.put("appPreferred", "com.google.android.youtube".equals(intent.getPackage()));
      call.resolve(result);
    } catch (Exception e) {
      call.reject("YouTube খোলা যায়নি: " + e.getMessage());
    }
  }

  @PluginMethod
  public void openBrowser(PluginCall call) {
    String url = call.getString("url", "https://www.google.com");
    if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) {
      call.reject("নিরাপত্তার জন্য শুধু HTTP/HTTPS ওয়েবসাইট খোলা যাবে।"); return;
    }
    try {
      Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      if (intent.resolveActivity(getContext().getPackageManager()) == null) {
        call.reject("কোনো ব্রাউজার পাওয়া যায়নি।"); return;
      }
      getActivity().startActivity(intent);
      call.resolve();
    } catch (Exception e) { call.reject("ব্রাউজার খোলা যায়নি: " + e.getMessage()); }
  }

  @PluginMethod
  public void listApps(PluginCall call) {
    try {
      Intent query = new Intent(Intent.ACTION_MAIN, null);
      query.addCategory(Intent.CATEGORY_LAUNCHER);
      PackageManager pm = getContext().getPackageManager();
      java.util.List<ResolveInfo> matches = pm.queryIntentActivities(query, 0);
      JSObject result = new JSObject();
      org.json.JSONArray apps = new org.json.JSONArray();
      for (ResolveInfo info : matches) {
        if (info.activityInfo == null) continue;
        JSObject item = new JSObject();
        item.put("name", info.loadLabel(pm).toString());
        item.put("packageName", info.activityInfo.packageName);
        apps.put(item);
      }
      result.put("apps", apps);
      call.resolve(result);
    } catch (Exception e) { call.reject("ইনস্টল করা অ্যাপের তালিকা পাওয়া যায়নি: " + e.getMessage()); }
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
  public void openAppSettings(PluginCall call) {
    String packageName = call.getString("packageName", "");
    if (packageName.isEmpty()) { call.reject("অ্যাপের প্যাকেজ পাওয়া যায়নি"); return; }
    try {
      Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + packageName));
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getActivity().startActivity(intent);
      call.resolve();
    } catch (Exception e) { call.reject("App Info খোলা যায়নি: " + e.getMessage()); }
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

  // MYRA offline Bengali female TTS through the installed Sherpa-ONNX Android TTS engine.
  private String findSherpaTtsEngine() {
    try {
      Intent query = new Intent("android.intent.action.TTS_SERVICE");
      java.util.List<ResolveInfo> services = getContext().getPackageManager().queryIntentServices(query, PackageManager.MATCH_ALL);
      for (ResolveInfo info : services) {
        if (info.serviceInfo != null) {
          String packageName = info.serviceInfo.packageName;
          if (packageName != null && packageName.toLowerCase(Locale.ROOT).contains("sherpa")) return packageName;
        }
      }
    } catch (Exception e) { android.util.Log.w("MYRA-TTS", "Could not find Sherpa TTS engine", e); }
    return null;
  }

  @PluginMethod
  public void getLocalTtsStatus(PluginCall call) {
    String engine = findSherpaTtsEngine();
    JSObject result = new JSObject();
    result.put("installed", engine != null);
    result.put("enginePackage", engine == null ? "" : engine);
    result.put("offline", true);
    result.put("language", "bn-BD");
    call.resolve(result);
  }

  @PluginMethod
  public void speakLocal(PluginCall call) {
    String text = call.getString("text", "").trim();
    if (text.isEmpty()) { call.reject("MYRA-র বলার জন্য কোনো লেখা নেই।"); return; }
    String engine = findSherpaTtsEngine();
    if (engine == null) { call.reject("Sherpa বাংলা নারী ভয়েস ইঞ্জিন ইনস্টল করা নেই।"); return; }
    Double requestedVolume = call.getDouble("volume");
    double volumeValue = requestedVolume == null ? 0.85 : requestedVolume;
    float volume = (float)Math.max(0.0, Math.min(1.0, volumeValue));
    if (myraLocalTts != null && !engine.equals(myraLocalTtsEngine)) {
      try { myraLocalTts.stop(); myraLocalTts.shutdown(); } catch (Exception ignored) {}
      myraLocalTts = null;
      myraLocalTtsEngine = "";
    }
    if (myraLocalTts != null) { speakWithLocalTts(call, text, volume); return; }
    try {
      myraLocalTtsEngine = engine;
      pendingLocalSpeakCall = call;
      pendingLocalSpeakText = text;
      pendingLocalSpeakVolume = volume;
      myraLocalTts = new TextToSpeech(getContext(), status -> {
        if (status != TextToSpeech.SUCCESS || myraLocalTts == null) {
          PluginCall pending = pendingLocalSpeakCall; pendingLocalSpeakCall = null;
          if (pending != null) pending.reject("Sherpa বাংলা নারী ভয়েস ইঞ্জিন চালু করা যায়নি.");
          return;
        }
        int languageResult = myraLocalTts.setLanguage(new Locale("bn", "BD"));
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
          PluginCall pending = pendingLocalSpeakCall; pendingLocalSpeakCall = null;
          if (pending != null) pending.reject("ইনস্টল করা ভয়েস ইঞ্জিনে বাংলা (বাংলাদেশ) সমর্থন নেই।");
          return;
        }
        myraLocalTts.setPitch(1.08f);
        myraLocalTts.setSpeechRate(0.96f);
        myraLocalTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
          @Override public void onStart(String utteranceId) {}
          @Override public void onDone(String utteranceId) {
            PluginCall pending = localSpeechCalls.remove(utteranceId);
            if (pending != null) { JSObject result = new JSObject(); result.put("spoken", true); result.put("offline", true); pending.resolve(result); }
          }
          @Override public void onError(String utteranceId) {
            PluginCall pending = localSpeechCalls.remove(utteranceId);
            if (pending != null) pending.reject("MYRA-র অফলাইন বাংলা কণ্ঠে অডিও তৈরি করা যায়নি।");
          }
        });
        PluginCall pending = pendingLocalSpeakCall;
        String pendingText = pendingLocalSpeakText;
        float pendingVolume = pendingLocalSpeakVolume;
        pendingLocalSpeakCall = null;
        if (pending != null) speakWithLocalTts(pending, pendingText, pendingVolume);
      }, engine);
    } catch (Exception e) { pendingLocalSpeakCall = null; call.reject("MYRA অফলাইন ভয়েস ইঞ্জিন চালু হয়নি: " + e.getMessage()); }
  }

  private void speakWithLocalTts(PluginCall call, String text, float volume) {
    if (myraLocalTts == null) { call.reject("MYRA অফলাইন ভয়েস ইঞ্জিন প্রস্তুত নয়।"); return; }
    try {
      String utteranceId = "myra-" + System.currentTimeMillis() + "-" + (int)(Math.random() * 100000);
      Bundle params = new Bundle(); params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
      localSpeechCalls.put(utteranceId, call);
      int result = myraLocalTts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
      if (result == TextToSpeech.ERROR) { localSpeechCalls.remove(utteranceId); call.reject("MYRA-র অফলাইন ভয়েসে কথা শুরু করা যায়নি।"); }
    } catch (Exception e) { call.reject("MYRA-র অফলাইন ভয়েসে সমস্যা: " + e.getMessage()); }
  }

  @PluginMethod
  public void stopLocalSpeech(PluginCall call) {
    try {
      if (myraLocalTts != null) myraLocalTts.stop();
      if (pendingLocalSpeakCall != null) { pendingLocalSpeakCall.reject("MYRA-র কথা বলা বন্ধ করা হয়েছে।"); pendingLocalSpeakCall = null; }
      for (PluginCall pending : localSpeechCalls.values()) pending.reject("MYRA-র কথা বলা বন্ধ করা হয়েছে।");
      localSpeechCalls.clear(); call.resolve();
    } catch (Exception e) { call.reject("MYRA-র অফলাইন কণ্ঠ বন্ধ করা যায়নি: " + e.getMessage()); }
  }
}
