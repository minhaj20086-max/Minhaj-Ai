package com.minhajahmed.minhajai;
import android.app.Notification;
import android.app.Notification.Action;
import android.app.RemoteInput;
import android.content.Context;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;

public class MyraWhatsAppNotificationService extends NotificationListenerService {
  private static final String TAG="MyraWhatsApp";
  private final ExecutorService executor=Executors.newSingleThreadExecutor();
  private static final String SEEN_KEY="recent_reply_fingerprints";
  private static final int MAX_SEEN=120;
  @Override public void onNotificationPosted(StatusBarNotification sbn) {
    if(sbn==null || !"com.whatsapp".equals(sbn.getPackageName())) return;
    android.content.SharedPreferences p=getSharedPreferences("myra_whatsapp_assistant",Context.MODE_PRIVATE);
    if(!p.getBoolean("enabled",false)) return;
    String endpoint=p.getString("endpoint","");
    Notification n=sbn.getNotification();
    if(endpoint==null || endpoint.isEmpty() || n==null || n.extras==null) return;
    CharSequence title=n.extras.getCharSequence(Notification.EXTRA_TITLE);
    CharSequence msg=n.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
    if(msg==null) msg=n.extras.getCharSequence(Notification.EXTRA_TEXT);
    final String who=title==null?"":title.toString().trim(), text=msg==null?"":msg.toString().trim();
    if(who.isEmpty() || text.isEmpty()) return;
    Action reply=null; String replyResultKey=null;
    if(n.actions!=null) for(Action a:n.actions) if(a!=null && a.getRemoteInputs()!=null) {
      for(RemoteInput ri:a.getRemoteInputs()) if(ri.getAllowFreeFormInput()) { reply=a; replyResultKey=ri.getResultKey(); break; }
      if(reply!=null) break;
    }
    if(reply==null) return;
    final Action action=reply; final String resultKey=replyResultKey; final String url=endpoint; final String key=sbn.getKey(); final long when=sbn.getPostTime();
    String fingerprint=fingerprint(key+"|"+who+"|"+text);
    Set<String> seen=new HashSet<>(p.getStringSet(SEEN_KEY,new HashSet<String>()));
    if(seen.contains(fingerprint)) return;
    seen.add(fingerprint);
    if(seen.size()>MAX_SEEN) {
      ArrayList<String> trimmed=new ArrayList<>(seen);
      seen.clear();
      seen.addAll(trimmed.subList(Math.max(0,trimmed.size()-MAX_SEEN),trimmed.size()));
    }
    p.edit().putStringSet(SEEN_KEY,seen).putString("last_notification_key",key).putLong("last_notification_time",when).apply();
    executor.execute(()->answer(who,text,action,resultKey,url));
  }
  private static String fingerprint(String value) {
    try {
      byte[] digest=MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
      StringBuilder out=new StringBuilder();
      for(byte b:digest) out.append(String.format(java.util.Locale.ROOT,"%02x",b));
      return out.toString();
    } catch(Exception e) { return Integer.toHexString(value.hashCode()); }
  }
  private void answer(String who,String incoming,Action action,String resultKey,String endpoint) {
    HttpURLConnection c=null;
    try {
      JSONObject body=new JSONObject();
      body.put("message","তুমি MYRA, Minhaj-এর WhatsApp সহকারী। মেসেজটির জন্য বাংলায় সংক্ষিপ্ত ও ভদ্র উত্তর লেখো। OTP, পাসওয়ার্ড, টাকা/ব্যাংক, জরুরি, চিকিৎসা/আইনি, সংবেদনশীল বিষয়, প্রতিশ্রুতি বা অস্পষ্ট অনুরোধে সিদ্ধান্ত নিও না; বলো Minhaj পরে উত্তর দেবেন। বাইরের কাজ করার দাবি করবে না। শুধু উত্তর লেখো।\nপ্রেরক: "+who+"\nমেসেজ: "+incoming);
      body.put("mode","whatsapp_auto_reply");
      c=(HttpURLConnection)new URL(endpoint).openConnection(); c.setRequestMethod("POST"); c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setDoOutput(true); c.setRequestProperty("Content-Type","application/json; charset=utf-8");
      byte[] data=body.toString().getBytes(StandardCharsets.UTF_8); c.setFixedLengthStreamingMode(data.length);
      try(OutputStream out=c.getOutputStream()){out.write(data);}
      int code=c.getResponseCode(); if(code<200||code>=300)return;
      StringBuilder raw=new StringBuilder(); try(BufferedReader br=new BufferedReader(new InputStreamReader(c.getInputStream(),StandardCharsets.UTF_8))){String line;while((line=br.readLine())!=null)raw.append(line);}
      String reply=new JSONObject(raw.toString()).optString("reply","").trim(); if(reply.isEmpty())return; if(reply.length()>900)reply=reply.substring(0,897)+"...";
      RemoteInput[] inputs=action.getRemoteInputs(); if(inputs==null||inputs.length==0||resultKey==null||resultKey.isEmpty())return;
      Bundle results=new Bundle(); results.putCharSequence(resultKey,reply);
      android.content.Intent fillIn=new android.content.Intent(); RemoteInput.addResultsToIntent(inputs,fillIn,results);
      action.actionIntent.send(this,0,fillIn);
    } catch(Exception e){Log.e(TAG,"Auto reply failed",e);} finally{if(c!=null)c.disconnect();}
  }
  @Override public void onDestroy(){executor.shutdown();super.onDestroy();}
}