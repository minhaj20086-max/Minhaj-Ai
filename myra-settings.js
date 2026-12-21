/* MYRA SETTINGS + MEMORY PANEL */
(() => {
  "use strict";
  if (window.MyraSettings) return;
  const KEY = "myra_settings_v1";
  const defaults = { volume: 0.8, processingVolume: 0.28, autoSpeak: true, microphone: true, language: "bn", animation: true, voiceCharacter: "myra", voiceProfile: "soft16", speechSpeed: 0.90, voiceStyle: "neutral" };
  const read = () => { try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) || "{}")) }; } catch { return { ...defaults }; } };
  let settings = read();
  // MYRA keeps her own female voice selection.
  settings.voiceCharacter = "myra";
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); return true; } catch (_) { return false; } };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const style = document.createElement("style");
  style.textContent = `
  #myraSettingsOverlay{position:fixed;inset:0;z-index:99999;background:#020b18;display:none;align-items:stretch;justify-content:stretch;padding:0;font-family:system-ui,sans-serif;color:#d9faff}
  #myraSettingsPanel{width:100%;height:100%;min-height:100dvh;max-height:100dvh;overflow:auto;background:radial-gradient(ellipse at top,#0a2947 0%,#041426 42%,#020917 100%);border:0;border-radius:0;box-shadow:none;padding:clamp(18px,4vw,42px);padding-bottom:max(24px,env(safe-area-inset-bottom));}
  #myraSettingsPanel h2{margin:0;color:#56eaff;font-size:20px}#myraSettingsPanel .myra-sub{color:#83baca;font-size:12px;margin:5px 0 16px}
  #myraSettingsPanel .myra-tabs{display:flex;gap:8px;margin:12px 0;flex-wrap:wrap}
  #myraSettingsPanel button,#myraSettingsPanel select,#myraSettingsPanel input,#myraSettingsPanel textarea{font:inherit}
  #myraSettingsPanel button{background:#07304b;border:1px solid #087eae;color:#bffaff;padding:8px 12px;border-radius:8px;cursor:pointer}
  #myraSettingsPanel button.active{background:#075878;border-color:#35dfff}
  #myraSettingsPanel .myra-section{border:1px solid #14516c;border-radius:10px;padding:14px;margin:10px 0;background:#041326}
  #myraSettingsPanel .myra-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #16415a}
  #myraSettingsPanel .myra-row:last-child{border:0}#myraSettingsPanel label{font-size:14px}
  #myraSettingsPanel input[type=range]{width:min(240px,48%);accent-color:#19dfff}
  #myraSettingsPanel input[type=checkbox]{width:18px;height:18px;accent-color:#11cfff}
  #myraSettingsPanel select,#myraSettingsPanel textarea{background:#03101e;color:#d9faff;border:1px solid #17617c;border-radius:7px;padding:8px}
  #myraSettingsPanel .myra-memory-list{max-height:240px;overflow:auto;font-size:13px;line-height:1.5}
  #myraSettingsPanel .myra-memory-item{padding:9px 0;border-bottom:1px solid #16415a;overflow-wrap:anywhere}
  #myraSettingsPanel .myra-muted{color:#8bb7c8;font-size:11px}
  #myraSettingsPanel .myra-actions{display:flex;justify-content:space-between;gap:8px;margin-top:14px;flex-wrap:wrap}
  #myraSettingsPanel .myra-danger{border-color:#a34b62;color:#ffc5d1;background:#35101c}
  html.myra-motion-off *,html.myra-motion-off *:before,html.myra-motion-off *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
  @media(max-width:520px){#myraSettingsPanel{padding:16px;padding-bottom:max(24px,env(safe-area-inset-bottom))}#myraSettingsPanel .myra-row{align-items:flex-start;flex-direction:column}#myraSettingsPanel input[type=range]{width:100%}}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement("div");
  overlay.id = "myraSettingsOverlay";
  overlay.innerHTML = `<section id="myraSettingsPanel" role="dialog" aria-modal="true" aria-label="Myra Settings">
    <h2>MYRA SETTINGS</h2><p class="myra-sub">ভয়েস, সিস্টেম ও মেমোরি নিয়ন্ত্রণ</p>
    <div class="myra-tabs"><button type="button" data-tab="settings" class="active">⚙ সেটিংস</button><button type="button" data-tab="voiceStudio">🎙 Voice Studio</button><button type="button" data-tab="apps">📱 Apps</button><button type="button" data-tab="team">👥 AI Team</button><button type="button" data-tab="memory">▤ মেমোরি</button><button type="button" data-tab="hybrid">▦ Hybrid RAM</button><button type="button" data-tab="brain">🧠 MYRA Brain</button><button type="button" data-tab="python">🐍 Python</button><button type="button" data-tab="repair">🛠 নিজে ঠিক করো</button><button type="button" data-tab="update">⬆ আপডেট</button></div>
    <div id="myraSettingsContent"></div>
    <div class="myra-actions"><span id="myraSaveState" class="myra-muted" aria-live="polite">সেটিংস এই ডিভাইসে সংরক্ষিত</span><button type="button" id="myraSettingsClose">বন্ধ করুন</button></div>
  </section>`;
  document.body.appendChild(overlay);
  const content = overlay.querySelector("#myraSettingsContent");
  const state = overlay.querySelector("#myraSaveState");
  let tab = "settings";
  function updateSetting(key, value) {
    settings[key] = value; save();
    if (key === "volume") window.MyraAudioPlayer?.setVolume?.(value);
    if (key === "animation") document.documentElement.classList.toggle("myra-motion-off", !value);
    state.textContent = "✓ স্বয়ংক্রিয়ভাবে সংরক্ষিত";
  }
  function renderSettings() {
    content.innerHTML = `<div class="myra-section">
      <div class="myra-row"><label for="myraVolume">🔊 Myra-র কথা বলার সাউন্ড</label><strong id="myraVolumeValue">${Math.round(settings.volume*100)}%</strong></div>
      <div class="myra-row"><span class="myra-muted">কম</span><input id="myraVolume" type="range" min="0" max="100" value="${Math.round(settings.volume*100)}" aria-label="ভয়েস ভলিউম"><span class="myra-muted">বেশি</span></div>
      <div class="myra-section">
      <b>🎙 Mithi Tiny — MYRA-র প্রধান নারী কণ্ঠ</b>
      <p class="myra-muted">Charvi নারী কণ্ঠে MYRA বাংলা ও English-এ কথা বলে। এটিই MYRA-র প্রধান কণ্ঠ। API Key অ্যাপে রাখা হয় না।</p>
      <div class="myra-actions"><button type="button" id="myraVoiceRefresh">মডেল অবস্থা</button><button type="button" id="myraVoiceTest">বাংলা কণ্ঠ পরীক্ষা</button><button type="button" id="myraVoiceEnglishTest">English test</button><button type="button" id="myraMithiStop">থামাও</button></div>
      <div class="myra-row"><label for="myraVoiceStyleSetting">🗣️ MYRA-র কথা বলার কণ্ঠের ধরন</label><select id="myraVoiceStyleSetting">
        <option value="neutral">স্বাভাবিক</option><option value="affection">মিষ্টি ও মায়াবী</option><option value="laugh">হাসিখুশি</option><option value="anger">দৃঢ় / রাগী</option><option value="sad">দুঃখী / শান্ত</option><option value="shy">লাজুক</option><option value="proud">আত্মবিশ্বাসী</option><option value="surprised">অবাক</option><option value="hurt">অভিমানী</option>
      </select></div>
      <p class="myra-muted">এখান থেকে পছন্দের বলার ধরন নির্বাচন করুন। কথার আবেগ শনাক্ত হলে MYRA প্রয়োজনমতো নিজে আবেগও বদলাতে পারে।</p>
      <div id="myraBundledVoiceStatus" class="myra-muted" role="status" aria-live="polite">Mithi Tiny প্রধান কণ্ঠের অবস্থা পরীক্ষা করা হয়নি।</div>
    </div>
      <div class="myra-row"><label for="myraProcessingVolume">⚙ প্রসেসিং সাউন্ডের ভলিউম</label><strong id="myraProcessingValue">${Math.round((settings.processingVolume ?? 0.28)*100)}%</strong></div>
      <div class="myra-row"><span class="myra-muted">কম</span><input id="myraProcessingVolume" type="range" min="0" max="100" value="${Math.round((settings.processingVolume ?? 0.28)*100)}" aria-label="প্রসেসিং সাউন্ড ভলিউম"><span class="myra-muted">বেশি</span></div>
      <div class="myra-row"><label for="myraAutoSpeak">উত্তরের পর Myra স্বয়ংক্রিয়ভাবে কথা বলবে</label><input id="myraAutoSpeak" type="checkbox" ${settings.autoSpeak?"checked":""}></div>
      <div class="myra-row"><label for="myraMicEnabled">মাইক্রোফোন ব্যবহার অনুমোদন</label><input id="myraMicEnabled" type="checkbox" ${settings.microphone?"checked":""}></div>
      <div class="myra-row"><label for="myraLanguage">কথোপকথনের ভাষা</label><select id="myraLanguage"><option value="bn" ${settings.language==="bn"?"selected":""}>বাংলা</option><option value="syl" ${settings.language==="syl"?"selected":""}>সিলেটি</option><option value="en" ${settings.language==="en"?"selected":""}>English</option></select></div>
      <div class="myra-row"><label for="myraAnimation">ভয়েস অ্যানিমেশন</label><input id="myraAnimation" type="checkbox" ${settings.animation?"checked":""}></div>
    </div><div class="myra-section">
      <b>🎧 পরীক্ষামূলক বাংলা নারী কণ্ঠ (শুধু নমুনা)</b>
      <p class="myra-muted">ভিডিও বা অডিও নমুনা এখানে চালিয়ে কণ্ঠ শুনে পরীক্ষা করুন। এটি শুধু নমুনা প্লেব্যাক—কণ্ঠ ক্লোন করে না এবং Mithi Tiny ইঞ্জিনে যোগ করে না।</p>
      <input id="myraVoiceSampleFile" type="file" accept="video/*,audio/*" aria-label="ভয়েস নমুনা নির্বাচন">
      <div id="myraVoiceSampleName" class="myra-muted">কোনো নমুনা নির্বাচন করা হয়নি।</div>
      <div class="myra-actions"><button type="button" id="myraVoiceSamplePlay" disabled>নমুনা চালাও</button><button type="button" id="myraVoiceSampleStop" disabled>থামাও</button><button type="button" id="myraVoiceSampleClear" disabled>নমুনা সরাও</button></div>
      <div id="myraVoiceSamplePlayer" style="margin-top:10px"></div>
      <div id="myraVoiceSampleStatus" class="myra-muted" role="status" aria-live="polite">নমুনা নির্বাচন করলে এখানে অবস্থা দেখাবে।</div>
    </div><div class="myra-section"><b>নিরাপত্তা ও ডেটা</b><p class="myra-muted">সেটিংস ও মেমোরি এই ডিভাইসের ব্রাউজার স্টোরেজে রাখা হয়। ব্রাউজারের ডেটা মুছে ফেললে এগুলো হারাতে পারে। API Key কখনো এখানে সংরক্ষণ করা হয় না।</p><button type="button" id="myraMicCheck">মাইক্রোফোন পারমিশন পরীক্ষা</button><p id="myraMicStatus" class="myra-muted"></p></div>`;
    const volume = content.querySelector("#myraVolume");
    volume.addEventListener("input", () => { const v=Number(volume.value)/100; content.querySelector("#myraVolumeValue").textContent=volume.value+"%"; updateSetting("volume",v); });
    content.querySelector("#myraProcessingVolume").addEventListener("input", e => { const v=Number(e.target.value)/100; content.querySelector("#myraProcessingValue").textContent=e.target.value+"%"; updateSetting("processingVolume",v); window.MyraProcessingSound?.setVolume?.(v); });
    content.querySelector("#myraAutoSpeak").addEventListener("change",e=>updateSetting("autoSpeak",e.target.checked));
    content.querySelector("#myraMicEnabled").addEventListener("change",e=>{
      const enabled=e.target.checked;
      updateSetting("microphone",enabled);
      if(!enabled) window.MinhajAIMain?.stopListening?.();
      const micStatus=content.querySelector("#myraMicStatus");
      if(micStatus) micStatus.textContent=enabled
        ? "মাইক্রোফোন অনুমোদিত। ব্যবহার করতে ভয়েস কমান্ড দিন।"
        : "মাইক্রোফোন বন্ধ; চলমান শোনা বন্ধ করা হয়েছে।";
    });
    content.querySelector("#myraLanguage").addEventListener("change",e=>{updateSetting("language",e.target.value);localStorage.setItem("minhaj-ai-language",e.target.value==="en"?"en":"bn");});
    content.querySelector("#myraAnimation").addEventListener("change",e=>updateSetting("animation",e.target.checked));
    const voiceStatus = content.querySelector("#myraBundledVoiceStatus");
    const mithi = window.MyraMithiTiny;
    const refreshVoiceEngine = async () => {
      if (!mithi) { voiceStatus.textContent = "Mithi Tiny test module লোড হয়নি।"; return; }
      const status = await mithi.getStatus();
      voiceStatus.textContent = status.ready
        ? "✓ Mithi Tiny model loaded — Charvi নারী কণ্ঠ বাংলা ও English-এর জন্য প্রস্তুত।"
        : "Mithi Tiny এখনো প্রস্তুত নয়: " + (status.reason || "মডেল লোড হয়নি।");
    };

    const voiceStyleSetting = content.querySelector("#myraVoiceStyleSetting");
    voiceStyleSetting.value = settings.voiceStyle || "neutral";
    voiceStyleSetting.addEventListener("change", e => {
      updateSetting("voiceStyle", e.target.value);
      const names = {neutral:"স্বাভাবিক",affection:"মিষ্টি ও মায়াবী",laugh:"হাসিখুশি",anger:"দৃঢ় / রাগী",sad:"দুঃখী / শান্ত",shy:"লাজুক",proud:"আত্মবিশ্বাসী",surprised:"অবাক",hurt:"অভিমানী"};
      voiceStatus.textContent = "✓ " + (names[e.target.value] || "স্বাভাবিক") + " বলার ধরন সংরক্ষিত হয়েছে।";
    });
    content.querySelector("#myraVoiceRefresh").addEventListener("click", refreshVoiceEngine);
    content.querySelector("#myraVoiceTest").addEventListener("click", async () => {
      if (!mithi) { voiceStatus.textContent = "Mithi Tiny test module পাওয়া যায়নি।"; return; }
      voiceStatus.textContent = "বাংলা নারী কণ্ঠ তৈরি হচ্ছে...";
      const result = await mithi.speak("হ্যালো BOSS, আমি MYRA। আমি বাংলায় কথা বলছি।", "bn", settings.volume);
      voiceStatus.textContent = result.spoken
        ? "✓ বাংলা WAV অডিও তৈরি ও প্লেব্যাক সফল।"
        : "বাংলা কণ্ঠ পরীক্ষা ব্যর্থ: " + (result.reason || "অজানা সমস্যা");
    });
    content.querySelector("#myraVoiceEnglishTest").addEventListener("click", async () => {
      if (!mithi) { voiceStatus.textContent = "Mithi Tiny test module পাওয়া যায়নি।"; return; }
      voiceStatus.textContent = "English female voice test চলছে...";
      const result = await mithi.speak("Hello BOSS, I am MYRA. This is a clear English pronunciation test.", "en", settings.volume);
      voiceStatus.textContent = result.spoken
        ? "✓ English WAV audio generated and played successfully."
        : "English voice test failed: " + (result.reason || "Unknown error");
    });
    content.querySelector("#myraMithiStop").addEventListener("click", () => {
      mithi?.stop?.();
      voiceStatus.textContent = "Mithi Tiny test audio stopped.";
    });
    refreshVoiceEngine();

    let sampleUrl = null;
    let sampleMedia = null;
    const sampleInput = content.querySelector("#myraVoiceSampleFile");
    const sampleName = content.querySelector("#myraVoiceSampleName");
    const samplePlayer = content.querySelector("#myraVoiceSamplePlayer");
    const sampleStatus = content.querySelector("#myraVoiceSampleStatus");
    const samplePlay = content.querySelector("#myraVoiceSamplePlay");
    const sampleStop = content.querySelector("#myraVoiceSampleStop");
    const sampleClear = content.querySelector("#myraVoiceSampleClear");
    const clearSample = () => {
      if (sampleMedia) { sampleMedia.pause(); sampleMedia.removeAttribute("src"); sampleMedia.load(); sampleMedia = null; }
      if (sampleUrl) { URL.revokeObjectURL(sampleUrl); sampleUrl = null; }
      samplePlayer.replaceChildren();
      samplePlay.disabled = sampleStop.disabled = sampleClear.disabled = true;
      sampleName.textContent = "কোনো নমুনা নির্বাচন করা হয়নি।";
      sampleStatus.textContent = "নমুনা সরানো হয়েছে। MYRA-র বর্তমান কণ্ঠ অপরিবর্তিত।";
      sampleInput.value = "";
    };
    sampleInput.addEventListener("change", () => {
      clearSample();
      const file = sampleInput.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("audio/") && !file.type.startsWith("video/")) {
        sampleStatus.textContent = "শুধু অডিও বা ভিডিও ফাইল নির্বাচন করুন।";
        return;
      }
      sampleUrl = URL.createObjectURL(file);
      sampleMedia = document.createElement(file.type.startsWith("video/") ? "video" : "audio");
      sampleMedia.controls = true;
      sampleMedia.preload = "metadata";
      sampleMedia.playsInline = true;
      sampleMedia.style.maxWidth = "100%";
      sampleMedia.style.width = "100%";
      sampleMedia.src = sampleUrl;
      samplePlayer.replaceChildren(sampleMedia);
      sampleName.textContent = file.name + " · " + Math.max(1, Math.round(file.size / 1024)) + " KB";
      samplePlay.disabled = sampleStop.disabled = sampleClear.disabled = false;
      sampleStatus.textContent = "নমুনা প্রস্তুত। চালালে শুধু এই ফাইলের অডিও শোনা যাবে; MYRA-র কথার কণ্ঠ বদলাবে না।";
    });
    samplePlay.addEventListener("click", async () => {
      if (!sampleMedia) return;
      try { await sampleMedia.play(); sampleStatus.textContent = "পরীক্ষামূলক নমুনা চলছে।"; }
      catch (error) { sampleStatus.textContent = "নমুনা চালানো যায়নি: " + (error.message || "playback error"); }
    });
    sampleStop.addEventListener("click", () => {
      if (sampleMedia) { sampleMedia.pause(); sampleMedia.currentTime = 0; }
      sampleStatus.textContent = "নমুনা থামানো হয়েছে।";
    });
    sampleClear.addEventListener("click", clearSample);
    content.querySelector("#myraMicCheck").addEventListener("click",async()=>{
      const out=content.querySelector("#myraMicStatus");
      if(!navigator.mediaDevices?.getUserMedia){out.textContent="এই ব্রাউজারে মাইক্রোফোন API নেই।";return;}
      try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());out.textContent="✓ মাইক্রোফোন অনুমতি পাওয়া গেছে।";}
      catch(err){out.textContent="মাইক্রোফোন অনুমতি পাওয়া যায়নি: "+(err.name||"error");}
    });
  }
  function renderTeam() {
    content.innerHTML = '<div class="myra-section"><b>👥 MYRA AI TEAM CONNECTION</b><p class="myra-muted">YouTube টিমের ১৬ জন সদস্যের সঙ্গে আলাদা করে সরাসরি চ্যাট করুন। বাস্তব কাজ শুরু করার আগে BOSS-এর অনুমতি বাধ্যতামূলক।</p><div id="myraTeamStatus" class="myra-muted">টিম মডিউল লোড হচ্ছে...</div><div class="myra-section" style="margin:12px 0;background:#03101e"><b>🧠 MYRA Agent Readiness</b><p class="myra-muted">এজেন্ট হাব, ব্রাউজার, অ্যাপ কন্ট্রোল ও সংযুক্ত AI provider-এর বাস্তব অবস্থা পরীক্ষা করুন। তালিকাভুক্ত specialist-রা আলাদা ৫৪৭টি AI model নয়; MYRA-র মূল AI ও সংযুক্ত নিরাপদ tool ব্যবহার করে।</p><div id="myraAgentReadiness" role="status" aria-live="polite" class="myra-muted">এজেন্ট সংযোগ পরীক্ষা হচ্ছে...</div><button type="button" id="myraAgentRefresh" style="margin-top:8px">এজেন্ট সংযোগ আবার পরীক্ষা করো</button><pre id="myraAgentRouteTests" style="white-space:pre-wrap;overflow-wrap:anywhere;color:#bffaff;background:#010914;border:1px solid #14516c;border-radius:8px;padding:10px;margin-top:8px"></pre></div><label class="myra-muted" for="myraTeamChatMember">কার সঙ্গে কথা বলবেন?</label><select id="myraTeamChatMember" style="width:100%;padding:10px;background:#081d2b;color:#d9faff;border:1px solid #14516c;border-radius:8px"></select><div id="myraTeamChatLog" role="log" aria-live="polite" style="height:260px;overflow:auto;margin-top:10px;padding:10px;background:#010914;border:1px solid #14516c;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere">সদস্য নির্বাচন করে কথা শুরু করুন, BOSS।</div><textarea id="myraTeamChatInput" rows="3" placeholder="সদস্যকে সরাসরি মেসেজ লিখুন..." style="box-sizing:border-box;width:100%;margin-top:8px;padding:10px;background:#081d2b;color:#d9faff;border:1px solid #14516c;border-radius:8px"></textarea><button type="button" id="myraTeamChatSend" style="margin-top:8px;padding:10px 14px;background:#073348;color:#8df4ff;border:1px solid #1b9bb5;border-radius:8px">মেসেজ পাঠাও</button><div id="myraTeamChatStatus" class="myra-muted" aria-live="polite"></div><hr style="border-color:#16415a;margin:16px 0"><b>🗣️ ১৬ জনের মিটিং রুম</b><p class="myra-muted">এখানে BOSS-এর মেসেজের পর ১৬ জন সদস্য পালাক্রমে লিখে উত্তর দেবে। এটি আলোচনা; বাস্তব কাজের জন্য আলাদা অনুমতি লাগবে।</p><div id="myraGroupMeetingLog" role="log" aria-live="polite" style="height:300px;overflow:auto;margin-top:8px;padding:10px;background:#010914;border:1px solid #14516c;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere">BOSS, মিটিং শুরু করতে নিচে লিখুন।</div><textarea id="myraGroupMeetingInput" rows="3" placeholder="মিটিংয়ে ১৬ জনকে যা বলতে চান লিখুন..." style="box-sizing:border-box;width:100%;margin-top:8px;padding:10px;background:#081d2b;color:#d9faff;border:1px solid #14516c;border-radius:8px"></textarea><button type="button" id="myraGroupMeetingSend" style="margin-top:8px;padding:10px 14px;background:#073348;color:#8df4ff;border:1px solid #1b9bb5;border-radius:8px">১৬ জনের মিটিংয়ে পাঠাও</button><button type="button" id="myraGroupMeetingClear" style="margin:8px 0 0 8px">মিটিং বোর্ড পরিষ্কার</button><div id="myraGroupMeetingStatus" class="myra-muted" aria-live="polite"></div><hr style="border-color:#16415a;margin:16px 0"><b>কাজের অনুমতি ও দায়িত্ব</b><p class="myra-muted">চ্যাটের মাধ্যমে আলোচনা করা যাবে। ফাইল পরিবর্তন, ডিভাইস নিয়ন্ত্রণ, ভিডিও সম্পাদনা বা YouTube-এ প্রকাশের মতো বাস্তব কাজের আগে আলাদা করে BOSS-এর অনুমতি নিতে হবে।</p><label class="myra-muted" for="myraTeamMember">কাজের দায়িত্বপ্রাপ্ত সদস্য</label><select id="myraTeamMember" style="width:100%;padding:10px;background:#081d2b;color:#d9faff;border:1px solid #14516c;border-radius:8px"></select><textarea id="myraTeamTask" rows="4" placeholder="BOSS, টিমকে কী কাজ দিতে হবে লিখুন..." style="box-sizing:border-box;width:100%;margin-top:8px;padding:10px;background:#081d2b;color:#d9faff;border:1px solid #14516c;border-radius:8px"></textarea><button type="button" id="myraTeamAssign" style="margin-top:8px;padding:10px 14px;background:#073348;color:#8df4ff;border:1px solid #1b9bb5;border-radius:8px">নির্বাচিত সদস্যকে কাজ দাও</button><div id="myraTeamTaskStatus" class="myra-muted" aria-live="polite"></div><pre id="myraTeamTaskReport" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#010914;border:1px solid #14516c;border-radius:8px;padding:10px;color:#bffaff"></pre><div id="myraTeamRoster" style="display:grid;gap:8px;margin-top:12px"></div><div id="myraAdvisorRoster" style="display:grid;gap:8px;margin-top:12px"></div><p class="myra-muted">একই সংযুক্ত AI backend নির্বাচিত সদস্যের দায়িত্ব অনুযায়ী উত্তর তৈরি করে; ১৬টি আলাদা AI মডেল নয়। Gemini/ChatGPT উপদেষ্টা চালাতে আলাদা provider সংযোগ প্রয়োজন।</p></div>';
    const status=content.querySelector("#myraTeamStatus");
    const agentReadiness=content.querySelector("#myraAgentReadiness");
    const agentRouteTests=content.querySelector("#myraAgentRouteTests");
    const refreshAgentReadiness=()=>{
      const hub=window.MyraAgentHub;
      const hubInfo=hub?.getStatus?.()||null;
      const browser=window.MyraBrowserAgent?.getStatus?.()||null;
      const appControl=window.MyraUniversalAppAgent?.getStatus?.()||null;
      const orchestrator=window.MinhajAITaskOrchestrator?.getStatus?.()||null;
      const providers=orchestrator?.registeredProviders||[];
      const checks=[
        ["Specialist Agent Hub",!!hub&&hubInfo?.ready===true,hubInfo?.agents?hubInfo.agents+" specialist routes":"মডিউল পাওয়া যায়নি"],
        ["Browser Agent",!!browser,browser?.hasOwnedTab?"নিজস্ব ট্যাব নিয়ন্ত্রণে":"মডিউল প্রস্তুত; এখনো নিজস্ব ট্যাব নেই"],
        ["Universal App Agent",!!appControl,appControl?.inAppInteraction==="not-yet-enabled"?"অ্যাপ খোলা/বন্ধের bridge আছে; in-app automation এখনো নেই":"মডিউল প্রস্তুত"],
        ["Task Orchestrator",!!orchestrator,providers.length+" AI provider সংযুক্ত"],
        ["Cognitive Engine",!!window.MyraCognitiveEngine,window.MyraCognitiveEngine?"নিরাপদ local command planner পাওয়া গেছে":"মডিউল পাওয়া যায়নি"],
        ["AI Chat Backend",!!window.MinhajAIChat?.ask,navigator.onLine?"চ্যাট adapter পাওয়া গেছে":"ডিভাইস offline"]
      ];
      agentReadiness.textContent=checks.map(([name,ok,detail])=>(ok?"✓ ":"○ ")+name+" — "+detail).join("\n");
      const tests=[
        ["বাংলা অনুবাদ","বাংলা অনুবাদ করো"],
        ["ওয়েবসাইট তৈরি","একটি ওয়েবসাইট তৈরি করো"],
        ["কার্টুন ভিডিও","কার্টুন ভিডিও তৈরি করো"],
        ["এজেন্ট সমন্বয়","এজেন্ট সমন্বয় করো"]
      ];
      agentRouteTests.textContent="ROUTING SELF-TEST\n"+tests.map(([label,query])=>{
        const matched=hub?.classify?.(query)||[];
        return label+" → "+(matched.length?matched.map(item=>item.name).join(", "):"কোনো specialist মেলেনি");
      }).join("\n")+"\n\nনোট: এই পরীক্ষা শুধু agent routing যাচাই করে; বাস্তব device action, upload বা file edit আলাদাভাবে অনুমোদিত integration ও সফল ফলাফল চায়।";
      return checks;
    };
    content.querySelector("#myraAgentRefresh")?.addEventListener("click",()=>{
      refreshAgentReadiness();
      agentReadiness.textContent="✓ সংযোগ পরীক্ষা সম্পন্ন\n"+agentReadiness.textContent;
    });
    refreshAgentReadiness();
    const show=()=>{
      const team=window.MinhajAITeam;
      if(!team){status.textContent="টিম মডিউল পাওয়া যায়নি।";return;}
      const memberSelect=content.querySelector("#myraTeamMember");
      const chatMember=content.querySelector("#myraTeamChatMember");
      team.agents.forEach(agent=>{
        const option=document.createElement("option");option.value=agent.id;option.textContent=agent.name+" — "+agent.role;memberSelect.append(option);
        const chatOption=document.createElement("option");chatOption.value=agent.id;chatOption.textContent=agent.name;chatMember.append(chatOption);
      });
      const chatLog=content.querySelector("#myraTeamChatLog");
      const chatStatus=content.querySelector("#myraTeamChatStatus");
      const chatKey="myra-team-direct-chat-v1";
      const readChats=()=>{try{return JSON.parse(localStorage.getItem(chatKey)||"{}")||{};}catch(_){return {};}};
      const writeChats=value=>{try{localStorage.setItem(chatKey,JSON.stringify(value));}catch(_){}};
      const renderChat=()=>{
        const chats=readChats()[chatMember.value]||[];
        chatLog.textContent=chats.length?chats.slice(-40).map(item=>(item.from==="boss"?"BOSS":"সদস্য")+" : "+item.text).join("\\n"):"এই সদস্যের সঙ্গে এখনো কোনো কথা হয়নি।";
        chatLog.scrollTop=chatLog.scrollHeight;
      };
      chatMember.addEventListener("change",renderChat);
      content.querySelector("#myraTeamChatSend").addEventListener("click",async()=>{
        const field=content.querySelector("#myraTeamChatInput");
        const message=String(field.value||"").trim();
        if(!message){chatStatus.textContent="BOSS, আগে মেসেজ লিখুন।";return;}
        if(!navigator.onLine||!window.MinhajAIChat?.ask){chatStatus.textContent="চ্যাটের জন্য ইন্টারনেট ও AI backend সংযোগ প্রয়োজন।";return;}
        const agent=team.agents.find(item=>item.id===chatMember.value);
        if(!agent){chatStatus.textContent="সদস্য নির্বাচন করা যায়নি।";return;}
        const chats=readChats();
        const history=Array.isArray(chats[agent.id])?chats[agent.id]:[];
        history.push({from:"boss",text:message,at:new Date().toISOString()});
        chats[agent.id]=history.slice(-40);writeChats(chats);field.value="";renderChat();
        const send=content.querySelector("#myraTeamChatSend");send.disabled=true;
        chatStatus.textContent=agent.name+" উত্তর দিচ্ছে...";
        try{
          const recent=(chats[agent.id]||[]).slice(-12).map(item=>(item.from==="boss"?"BOSS":"তুমি")+" : "+item.text).join("\n");
          const prompt="তুমি MINHAJ AI-এর টিম সদস্য "+agent.name+"। তোমার দায়িত্ব: "+agent.role+". "+team.addressRule+" BOSS-এর সঙ্গে স্বাভাবিক সরাসরি বাংলায় কথোপকথন করো। আগের কথার প্রসঙ্গ ধরে উত্তর দাও। শুধু আলোচনা, ব্যাখ্যা, খসড়া ও পরামর্শ দিতে পারো। কোনো বাস্তব কাজ, ফাইল পরিবর্তন, ডিভাইস নিয়ন্ত্রণ, অ্যাকাউন্টে প্রবেশ, ভিডিও সম্পাদনা বা প্রকাশনা শুরু/সম্পন্ন হয়েছে বলে দাবি করবে না। এমন কাজ চাইলে আগে কাজের বিবরণ বুঝিয়ে BOSS-এর স্পষ্ট অনুমতি চাইবে; অনুমতি না পাওয়া পর্যন্ত কাজ করবে না।\n\nসাম্প্রতিক কথোপকথন:\n"+recent;
          const result=await window.MinhajAIChat.ask(prompt);
          if(!result?.ok)throw new Error(result?.error||result?.reply||"AI উত্তর পাওয়া যায়নি");
          const answer=String(result.reply||"").trim()||"BOSS, আমি শুনছি। আরেকটু বলুন।";
          const latest=readChats();const list=Array.isArray(latest[agent.id])?latest[agent.id]:[];
          list.push({from:"agent",text:answer,at:new Date().toISOString()});latest[agent.id]=list.slice(-40);writeChats(latest);
          window.MyraMemory?.record?.("AI TEAM CHAT",agent.name,"BOSS: "+message+"\n"+agent.name+": "+answer,"team-chat");
          renderChat();chatStatus.textContent=agent.name+"-এর উত্তর সংরক্ষিত হয়েছে।";
        }catch(error){chatStatus.textContent="উত্তর পাওয়া যায়নি: "+(error.message||error);}
        finally{send.disabled=false;}
      });
      content.querySelector("#myraTeamChatInput").addEventListener("keydown",event=>{
        if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();content.querySelector("#myraTeamChatSend").click();}
      });
      renderChat();
      // Persistent group meeting board: each of the 16 role prompts replies in turn.
      const meetingLog=content.querySelector("#myraGroupMeetingLog");
      const meetingInput=content.querySelector("#myraGroupMeetingInput");
      const meetingStatus=content.querySelector("#myraGroupMeetingStatus");
      const meetingSend=content.querySelector("#myraGroupMeetingSend");
      const meetingKey="myra-team-group-meeting-v1";
      const readMeetingBoard=()=>{try{const value=JSON.parse(localStorage.getItem(meetingKey)||"[]");return Array.isArray(value)?value:[];}catch(_){return [];}};
      const writeMeetingBoard=value=>{try{localStorage.setItem(meetingKey,JSON.stringify(value.slice(-160)));}catch(_){}};
      const renderMeetingBoard=()=>{
        const rows=readMeetingBoard();
        meetingLog.textContent=rows.length?rows.map(item=>(item.from==="boss"?"BOSS":item.name)+" : "+item.text).join("\n\n"):"BOSS, মিটিং শুরু করতে নিচে লিখুন।";
        meetingLog.scrollTop=meetingLog.scrollHeight;
      };
      content.querySelector("#myraGroupMeetingClear").addEventListener("click",()=>{
        if(!window.confirm("BOSS, এই ডিভাইসের মিটিং বোর্ডের কথোপকথন মুছে দেবেন?"))return;
        writeMeetingBoard([]);renderMeetingBoard();meetingStatus.textContent="মিটিং বোর্ড পরিষ্কার হয়েছে।";
      });
      meetingSend.addEventListener("click",async()=>{
        const message=String(meetingInput.value||"").trim();
        if(!message){meetingStatus.textContent="BOSS, আগে মিটিংয়ের কথা লিখুন।";return;}
        if(!navigator.onLine||!window.MinhajAIChat?.ask){meetingStatus.textContent="মিটিংয়ের উত্তর পেতে ইন্টারনেট ও AI backend প্রয়োজন।";return;}
        const history=readMeetingBoard();
        history.push({from:"boss",name:"BOSS",text:message,at:new Date().toISOString()});
        writeMeetingBoard(history);meetingInput.value="";renderMeetingBoard();
        meetingSend.disabled=true;meetingStatus.textContent="১৬ জন সদস্য পালাক্রমে উত্তর তৈরি করছে...";
        try{
          for(let index=0;index<team.agents.length;index++){
            const agent=team.agents[index];
            meetingStatus.textContent=(index+1)+"/"+team.agents.length+" — "+agent.name+" উত্তর দিচ্ছে...";
            const recent=readMeetingBoard().slice(-18).map(item=>(item.from==="boss"?"BOSS":item.name)+" : "+item.text).join("\n");
            const prompt="তুমি MINHAJ AI-এর ১৬ সদস্যের গ্রুপ মিটিংয়ে "+agent.name+"। তোমার দায়িত্ব: "+agent.role+". "+team.addressRule+" BOSS-এর বক্তব্যের উত্তর দাও এবং আগের সদস্যদের কথার সঙ্গে প্রাসঙ্গিকভাবে আলোচনা করো। ২-৪টি বাক্যে বাংলায় উত্তর দাও। এটি শুধু আলোচনা, মতামত ও পরিকল্পনা; কোনো বাস্তব কাজ, ফাইল পরিবর্তন, ডিভাইস নিয়ন্ত্রণ, অ্যাকাউন্টে প্রবেশ, ভিডিও সম্পাদনা বা প্রকাশনা করবে না এবং এমন কাজ হয়েছে বলেও দাবি করবে না। কাজের প্রস্তাব উঠলে BOSS-এর স্পষ্ট অনুমতি প্রয়োজন বলে জানাবে。\n\nমিটিংয়ের সাম্প্রতিক আলোচনা:\n"+recent+"\n\nএখন "+agent.name+" হিসেবে তোমার বক্তব্য:";
            const result=await window.MinhajAIChat.ask(prompt);

            if(!result?.ok)throw new Error(agent.name+"-এর উত্তর পাওয়া যায়নি: "+(result?.error||result?.reply||"AI backend error"));
            const answer=String(result.reply||"").trim();
            const latest=readMeetingBoard();
            latest.push({from:"agent",agentId:agent.id,name:agent.name,text:answer||"BOSS, আমি আলোচনায় আছি।",at:new Date().toISOString()});
            writeMeetingBoard(latest);renderMeetingBoard();
          }
          const finalRows=readMeetingBoard().slice(-17);
          window.MyraMemory?.record?.("AI TEAM GROUP MEETING","১৬ জনের মিটিং",finalRows.map(item=>item.name+" : "+item.text).join("\n"),"team-group-meeting");
          team.saveMeeting?.({id:Date.now().toString(36),type:"group",title:"১৬ জনের মিটিং",notes:finalRows.map(item=>item.name+" : "+item.text).join("\n").slice(0,5000),createdAt:new Date().toISOString()});
          meetingStatus.textContent="✓ ১৬ জনের পালাক্রমিক উত্তর মিটিং বোর্ডে সংরক্ষিত হয়েছে।";
        }catch(error){meetingStatus.textContent="মিটিং মাঝপথে থেমেছে: "+(error.message||error)+". আবার পাঠালে আলোচনা চালানো যাবে।";}
        finally{meetingSend.disabled=false;}
      });
      meetingInput.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();meetingSend.click();}});
      renderMeetingBoard();
      const taskStatus=content.querySelector("#myraTeamTaskStatus");
      const taskReport=content.querySelector("#myraTeamTaskReport");
      content.querySelector("#myraTeamAssign").addEventListener("click",async()=>{
        const task=content.querySelector("#myraTeamTask").value.trim();
        if(!task){taskStatus.textContent="BOSS, আগে কাজের নির্দেশ লিখুন।";return;}
        if(!navigator.onLine){taskStatus.textContent="এই কাজের জন্য ইন্টারনেট ও AI backend প্রয়োজন।";return;}
        taskStatus.textContent="নির্বাচিত সদস্য AI backend-এ কাজের খসড়া তৈরি করছে...";
        taskReport.textContent="";
        const button=content.querySelector("#myraTeamAssign");button.disabled=true;
        try{const result=await team.runTask(memberSelect.value,task);taskReport.textContent=result.report;taskStatus.textContent="✓ "+result.agentName+"-এর রিপোর্ট তৈরি ও MYRA Memory-তে সেভ হয়েছে।";}
        catch(error){taskStatus.textContent="কাজটি সম্পন্ন হয়নি: "+(error.message||error);}
        finally{button.disabled=false;}
      });
      const roster=content.querySelector("#myraTeamRoster");
      team.agents.forEach((agent,index)=>{
        const card=document.createElement("div"); card.style.cssText="padding:10px;border:1px solid #14516c;border-radius:8px;background:#071a2b";
        const name=document.createElement("b"); name.textContent=(index+1)+". "+agent.name; name.style.color="#56eaff";
        const role=document.createElement("div"); role.textContent=agent.role; role.style.cssText="font-size:12px;color:#a8cbd5;margin-top:4px";
        card.append(name,role); roster.append(card);
      });
      const advisors=content.querySelector("#myraAdvisorRoster");
      team.advisors.forEach(advisor=>{
        const card=document.createElement("div");card.style.cssText="padding:10px;border:1px solid #285b83;border-radius:8px;background:#091b31";
        const name=document.createElement("b");name.textContent=advisor.name+" — উপদেষ্টা";name.style.color="#9bdcff";
        const role=document.createElement("div");role.textContent=advisor.role;role.style.cssText="font-size:12px;color:#a8cbd5;margin-top:4px";
        card.append(name,role);advisors.append(card);
      });
      status.textContent="✓ MYRA-র Settings-এ "+team.agents.length+" জন YouTube টিম সদস্য এবং "+team.advisors.length+" জন AI উপদেষ্টা তালিকাভুক্ত।";
    };
    if(window.MinhajAITeam){show();return;}
    const script=document.createElement("script");script.src="ai-team.js";script.onload=show;script.onerror=()=>{status.textContent="ai-team.js লোড করা যায়নি।";};document.head.append(script);
  }
  function renderApps() {
    content.innerHTML = `<div class="myra-section">
      <b>📱 MINHAJ AI Apps</b>
      <p class="myra-muted">অ্যাপ মডিউল ও ডিভাইস-লোকাল ইঞ্জিনের সংযোগ। MAYA-র ভয়েস মডেল ফোন/কম্পিউটারের নিজস্ব RAM-এ চলবে; কোনো ক্লাউড TTS fallback ব্যবহার হবে না।</p>
      <div style="padding:14px;border:1px solid #1b7996;border-radius:10px;background:linear-gradient(135deg,#071f35,#041326)">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:18px;color:#72efff">MAYA · Bengali Female Voice</b><span id="myraMayaAppBadge" class="myra-muted">পরীক্ষা হচ্ছে...</span></div>
        <p class="myra-muted">লোকাল মডেল · Android ফোন RAM / Windows PC RAM · Offline inference লক্ষ্য</p>
        <div id="myraMayaAppStatus" role="status" aria-live="polite" style="white-space:pre-wrap;line-height:1.6;color:#c8f5ff">MAYA runtime পরীক্ষা হচ্ছে...</div>
        <div class="myra-actions"><button type="button" id="myraMayaCheck">সংযোগ পরীক্ষা</button><button type="button" id="myraMayaLoad">লোকাল মডেল লোড</button><button type="button" id="myraMayaStop">থামাও</button></div>
        <p class="myra-muted">বড় মডেল ব্যবহার করতে ডিভাইসের স্টোরেজ ও RAM লাগবে। মডেল ডাউনলোড/লোড কেবল যাচাইকৃত native runtime থাকলে হবে। Android command bridge আলাদা; এটি MAYA model নয়। MAYA-র native model loader এখনো এই build-এ নেই। নতুন নারী voice runtime যুক্ত না হওয়া পর্যন্ত কোনো পুরোনো TTS engine চালু হবে না।</p>
      </div>
      <div class="myra-row"><label>বর্তমান সক্রিয় ভয়েস</label><strong style="color:#56eaff">কোনো পুরোনো TTS ইঞ্জিন সক্রিয় নয়</strong></div>
      <div class="myra-row"><label>Cloud TTS fallback</label><strong style="color:#ffb0bd">বন্ধ</strong></div>
    </div>`;
    const status=content.querySelector("#myraMayaAppStatus");
    const badge=content.querySelector("#myraMayaAppBadge");
    const api=window.MyraMayaApp;
    const refresh=async()=>{
      status.textContent="ডিভাইসের MAYA runtime পরীক্ষা হচ্ছে...";
      try{
        const info=await api?.getStatus?.();
        if(!info){badge.textContent="Bridge unavailable";status.textContent="MAYA app bridge পাওয়া যায়নি। অ্যাপের JavaScript bundle পরীক্ষা করুন।";return;}
        const ready=info.ready===true;
        badge.textContent=ready?"READY":(info.connected?"BRIDGE CONNECTED":"RUNTIME NOT INSTALLED");
        status.textContent=[
          ready?"✓ MAYA local model প্রস্তুত।":"MAYA local model এখনো প্রস্তুত নয়।",
          "Execution: "+(info.location||"device-local"),
          "MAYA native model: "+(info.connected?"bridge সংযুক্ত":"এখনো যুক্ত হয়নি"),
          "Android command bridge: "+(info.commanderConnected?"সংযুক্ত":"পাওয়া যায়নি"),
          info.systemOfflineTtsInstalled?"ফোনে একটি system offline TTS engine আছে; এটি MAYA নয় এবং সক্রিয় করা হয়নি.":"",
          "Cloud fallback: "+(info.cloudFallback===false?"বন্ধ":"অনুমোদিত নয়"),
          info.reason||""
        ].filter(Boolean).join("\n");
      }catch(error){badge.textContent="CHECK FAILED";status.textContent=error.message||"MAYA runtime পরীক্ষা ব্যর্থ।";}
    };
    content.querySelector("#myraMayaCheck").addEventListener("click",refresh);
    content.querySelector("#myraMayaLoad").addEventListener("click",async()=>{
      status.textContent="লোকাল model loader খোঁজা হচ্ছে...";
      try{
        const result=await api?.loadModel?.({name:"MAYA Bengali local model"});
        status.textContent=result?.ready?"✓ MAYA model loaded.":(result?.reason||"এই build-এ native model loader পাওয়া যায়নি।");
        badge.textContent=result?.ready?"READY":"NOT INSTALLED";
      }catch(error){status.textContent=error.message||"লোকাল মডেল লোড করা যায়নি।";}
    });
    content.querySelector("#myraMayaStop").addEventListener("click",async()=>{
      try{await api?.stop?.();status.textContent="MAYA speech stop command পাঠানো হয়েছে।";}
      catch(error){status.textContent=error.message||"MAYA থামানো যায়নি।";}
    });
    refresh();
  }
  function renderPython() {
    content.innerHTML = `<div class="myra-section">
      <b>🐍 MYRA Python Engine</b>
      <p class="myra-muted">Python কোড এই ডিভাইসের WebAssembly runtime-এ চলে। প্রথমবার চালু হলে স্থানীয় Python engine লোড হবে।</p>
      <textarea id="myraPythonCode" rows="9" spellcheck="false" style="width:100%;font-family:monospace" aria-label="Python code">print("Hello, BOSS!")
numbers = [1, 2, 3, 4, 5]
print("মোট যোগফল:", sum(numbers))</textarea>
      <div class="myra-row"><label for="myraPythonPackage">লাইব্রেরি</label><select id="myraPythonPackage"><option value="numpy">NumPy</option><option value="pandas">Pandas</option><option value="matplotlib">Matplotlib</option><option value="scipy">SciPy</option><option value="sympy">SymPy</option><option value="scikit-learn">Scikit-learn</option></select></div>
      <div class="myra-actions"><button type="button" id="myraPythonRun">▶ Python চালাও</button><button type="button" id="myraPythonInstall">লাইব্রেরি ইনস্টল</button><button type="button" id="myraPythonStop" class="myra-danger">থামাও</button></div>
      <p id="myraPythonStatus" class="myra-muted" aria-live="polite">প্রস্তুত।</p>
      <pre id="myraPythonOutput" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#010914;border:1px solid #14516c;border-radius:8px;padding:12px;min-height:90px;color:#bffaff"></pre>
    </div><div class="myra-section"><b>নিরাপত্তা ও অফলাইন ব্যবহার</b><p class="myra-muted">কোড আলাদা Web Worker-এ চলে এবং ১২ সেকেন্ডে সীমাবদ্ধ। Python-এর স্থানীয় standard library অফলাইনে চলে। NumPy/Pandas/Matplotlib-এর মতো অতিরিক্ত প্যাকেজ প্রথমবার নামাতে ইন্টারনেট লাগবে; অতিরিক্ত লাইব্রেরি লোড করতে ইন্টারনেট প্রয়োজন হতে পারে; অফলাইন ব্যবহারের জন্য আগে থেকেই প্রয়োজনীয় প্যাকেজ প্রস্তুত করে রাখতে হবে। এটি পূর্ণ ডেস্কটপ Python OS access নয়।</p></div>`;
    const code=content.querySelector("#myraPythonCode");
    const status=content.querySelector("#myraPythonStatus");
    const output=content.querySelector("#myraPythonOutput");
    const run=async()=>{
      status.textContent="Python runtime চালু হচ্ছে...";
      output.textContent="";
      try{
        const result=await window.MyraPython.run(code.value);
        output.textContent=[...(result.stdout||[]),result.output||"",...(result.stderr||[])].filter(Boolean).join("\n");
        status.textContent=result.ok?"✓ Python কোড সম্পন্ন":"Python-এ সমস্যা হয়েছে: "+(result.error||"Unknown error");
      }catch(error){status.textContent=error.message||"Python runtime চালানো যায়নি।";}
    };
    content.querySelector("#myraPythonRun").addEventListener("click",run);
    content.querySelector("#myraPythonInstall").addEventListener("click",async()=>{
      const name=content.querySelector("#myraPythonPackage").value;
      status.textContent=name+" প্রস্তুত হচ্ছে; প্রথমবার ইন্টারনেট লাগতে পারে...";
      try{const result=await window.MyraPython.install(name);status.textContent=result.ok?"✓ "+result.output:"লাইব্রেরি ইনস্টল হয়নি";}
      catch(error){status.textContent=error.message||"লাইব্রেরি ইনস্টল হয়নি";}
    });
    content.querySelector("#myraPythonStop").addEventListener("click",()=>{window.MyraPython.stop();status.textContent="Python execution থামানো হয়েছে।";});
  }
  function renderSelfRepair() {
    const api = window.MyraSelfRepair;
    content.innerHTML = `<div class="myra-section">
      <b>🛠 MYRA Self-Diagnostics</b>
      <p class="myra-muted">MYRA অ্যাপ চালুর সময়, প্রতি ১৫ মিনিটে এবং ইন্টারনেট ফিরে এলে নিজে পরীক্ষা ও পরিচিত সমস্যার নিরাপদ সমাধানের চেষ্টা করবে। অমীমাংসিত সমস্যা এখানে দেখাবে। কণ্ঠ, API key, সোর্স ফাইল বা ব্যক্তিগত সেটিংস বদলাবে না।</p>
      <div class="myra-actions"><button type="button" id="myraSelfCheck">সমস্যা পরীক্ষা করো</button><button type="button" id="myraSafeRepair">নিরাপদে ঠিক করার চেষ্টা</button><button type="button" id="myraPythonSelfTest">Python পরীক্ষা</button></div>
      <p id="myraRepairStatus" class="myra-muted" aria-live="polite">স্বয়ংক্রিয় পরীক্ষা চালু আছে। সর্বশেষ ফলাফল লোড হচ্ছে...</p>
      <div id="myraRepairResults" class="myra-memory-list"></div>
    </div><div class="myra-section"><b>কী নিজে ঠিক করতে পারবে?</b><p class="myra-muted">স্বয়ংক্রিয়ভাবে Python runtime পরীক্ষা ও প্রয়োজন হলে worker রিসেট, এবং AI সার্ভারের health-check পুনরায় করবে। কোডের বাগ, অনুপস্থিত মডিউল, ভুল API key বা সার্ভার কনফিগারেশন নিজে থেকে বদলাতে পারবে না; এসব সমস্যা রিপোর্ট করবে।</p></div>`;
    const status=content.querySelector("#myraRepairStatus");
    const results=content.querySelector("#myraRepairResults");
    const show=(rows)=>{results.innerHTML=rows.map(x=>'<div class="myra-memory-item"><b style="color:'+(x.ok?'#75f0bb':'#ffb0bd')+'">'+(x.ok?'✓ ':'⚠ ')+esc(x.name)+'</b><br>'+esc(x.detail)+'</div>').join("");};
    const runCheck=()=>{
      if(!api){status.textContent="Self-diagnostics module পাওয়া যায়নি।";return;}
      const rows=api.diagnose();show(rows);
      const failed=rows.filter(x=>!x.ok).length;
      status.textContent=failed?"পরীক্ষা শেষ · "+failed+"টি বিষয়ে মনোযোগ দরকার।":"✓ সব পরীক্ষা সফল।";
    };
    content.querySelector("#myraSelfCheck").addEventListener("click",runCheck);
    // Show the latest diagnosis immediately whenever this tab is opened.
    runCheck();
    const autoRepairListener = event => {
      const report = event.detail || {};
      if (!overlay.contains(content) || tab !== "repair") return;
      show(report.results || api?.diagnose?.() || []);
      status.textContent = (report.actions || []).join(" · ") || "স্বয়ংক্রিয় পরীক্ষা ও নিরাপদ সমাধানের চেষ্টা সম্পন্ন।";
      if (report.unresolved?.length) status.textContent += " · বাকি সমস্যা: " + report.unresolved.join(", ");
    };
    window.addEventListener("myra-safe-repair-complete", autoRepairListener);
    content.querySelector("#myraSafeRepair").addEventListener("click",async()=>{
      if(!api){status.textContent="Self-repair module পাওয়া যায়নি।";return;}
      status.textContent="নিরাপদ রিকভারি চলছে...";
      try{const report=await api.repairSafe();show(report.results);status.textContent=report.actions.join(" · ");}
      catch(error){status.textContent="রিকভারি ব্যর্থ: "+(error.message||error);}
    });
    content.querySelector("#myraPythonSelfTest").addEventListener("click",async()=>{
      if(!api){status.textContent="Self-diagnostics module পাওয়া যায়নি।";return;}
      status.textContent="Python runtime পরীক্ষা হচ্ছে...";
      try{await api.testPython();status.textContent="✓ Python runtime সফলভাবে পরীক্ষা হয়েছে।";show(api.diagnose());}
      catch(error){status.textContent="Python পরীক্ষা ব্যর্থ: "+(error.message||error);show(api.diagnose());}
    });
  }
  function renderUpdate() {
    const updater = window.MyraSelfUpdate;
    content.innerHTML = `<div class="myra-section">
      <b>⬆ MYRA Self-Update</b>
      <p class="myra-muted">MYRA চালু হলে ১৫ সেকেন্ড পর এবং এরপর প্রতি ৬ ঘণ্টায় অফিসিয়াল আপডেট পরীক্ষা করবে। Windows EXE-তে নতুন সংস্করণ ব্যাকগ্রাউন্ডে নামবে এবং অ্যাপ বন্ধ হলে ইনস্টল হবে। Android-এ APK ডাউনলোডের পর আপনার অনুমতি লাগবে; অ্যাপ নিজে থেকে আনইনস্টল বা ডেটা মুছবে না। Android-এর পুরোনো অ্যাপের signing key না মিললে Android আপডেট আটকাতে পারে।</p>
      <div class="myra-actions"><button type="button" id="myraUpdateCheck">এখনই আপডেট পরীক্ষা করো</button><button type="button" id="myraOpenRelease">অফিসিয়াল Release খুলুন</button></div>
      <p id="myraUpdateStatus" class="myra-muted" aria-live="polite">সর্বশেষ সংস্করণ পরীক্ষা করা হয়নি।</p>
      <div id="myraUpdateDetails" class="myra-memory-list"></div>
    </div><div class="myra-section"><b>নিরাপত্তা</b><p class="myra-muted">শুধু এই প্রকল্পের অফিসিয়াল GitHub Release দেখানো হবে। MYRA নিজের কণ্ঠ, API Key বা ব্যক্তিগত সেটিংস আপডেটের নামে বদলাবে না। বড় কোড পরিবর্তন পরীক্ষা ও অনুমোদনের পর Release করতে হবে।</p></div>`;
    const status=content.querySelector("#myraUpdateStatus"), details=content.querySelector("#myraUpdateDetails");
    content.querySelector("#myraUpdateCheck").addEventListener("click",async()=>{
      if(!updater){status.textContent="Update module পাওয়া যায়নি।";return;}
      status.textContent="অফিসিয়াল Release পরীক্ষা হচ্ছে...";details.textContent="";
      try{
        const info=await updater.check();
        status.textContent=info.updateAvailable?"⬆ নতুন সংস্করণ পাওয়া গেছে: "+info.version:"✓ সর্বশেষ Release: "+info.version+" · বর্তমান অ্যাপ: "+info.currentVersion;
        const lines=[info.name,info.publishedAt?"প্রকাশ: "+new Date(info.publishedAt).toLocaleString():"",info.apkUrl?"Android APK পাওয়া গেছে":"Android APK এখনো Release-এ প্রকাশিত হয়নি",info.exeUrl?"Windows EXE পাওয়া গেছে":"Windows EXE পাওয়া যায়নি",info.notes].filter(Boolean);
        details.textContent=lines.join("\n");
        if(info.apkUrl){
          const apk=document.createElement("button");apk.type="button";apk.textContent="Android APK ডাউনলোড";
          apk.addEventListener("click",()=>updater.openApk());details.appendChild(apk);
        }
      }catch(error){status.textContent=error.message||"আপডেট পরীক্ষা ব্যর্থ হয়েছে।";}
    });
    // Check the official release automatically when the update tab is opened.
    content.querySelector("#myraUpdateCheck").click();
    content.querySelector("#myraOpenRelease").addEventListener("click",()=>{
      if(updater) updater.openRelease();
      else window.open("https://github.com/minhaj20086-max/Minhaj-Ai/releases/latest","_blank","noopener");
    });
  }
  async function renderHybridMemory() {
    const api = window.MyraHybridMemory;
    const native = window.Capacitor?.Plugins?.MyraCommander;
    const desktop = window.MyraDesktop;
    content.innerHTML = `<div class="myra-section">
      <b>▦ MYRA Hybrid Memory</b>
      <p class="myra-muted">ফোন ও Windows PC একই Wi-Fi/LAN-এ যুক্ত করে নিরাপদ RAM headroom ও অনুমোদিত কাজ ভাগ করা যাবে। RAM physically একত্র হয় না।</p>
      <div id="myraHybridStatus" class="myra-memory-list" role="status" aria-live="polite">RAM পরীক্ষা হচ্ছে...</div>
      <div class="myra-actions"><button type="button" id="myraHybridRefresh">RAM রিফ্রেশ</button></div>
    </div>
    <div class="myra-section" id="myraHybridPairPanel">
      <b>🔐 Phone ↔ PC Pairing</b>
      <div id="myraPcPairInfo" class="myra-memory-list">Pairing তথ্য দেখা হচ্ছে...</div>
      <div id="myraPhonePairForm" style="display:none">
        <label for="myraPcHost">Windows PC-এর LAN IP</label>
        <input id="myraPcHost" type="text" inputmode="decimal" placeholder="যেমন 192.168.1.10" style="width:100%;margin:6px 0">
        <label for="myraPcPin">PC স্ক্রিনে দেখানো ৬ সংখ্যার PIN</label>
        <input id="myraPcPin" type="text" inputmode="numeric" maxlength="6" placeholder="৬ সংখ্যার PIN" style="width:100%;margin:6px 0">
        <div class="myra-actions"><button type="button" id="myraPcPairButton">এই PC-এর সঙ্গে Pair করো</button><button type="button" id="myraPcUnpairButton" class="myra-danger">Unpair</button></div>
      </div>
      <p class="myra-muted">দুই ডিভাইস একই trusted home Wi-Fi-তে রাখো। Windows Firewall-এ শুধু Private network অনুমতি দেবে। এই LAN connection-এ data encryption নেই—public Wi-Fi-তে Pair করবে না।</p>
      <div id="myraPairResult" class="myra-muted" role="status" aria-live="polite"></div>
    </div>
    <div class="myra-section" id="myraPcAiControl" style="display:none">
      <b>🧠 PC AI Worker (Ollama)</b>
      <p class="myra-muted">PC-তে Ollama এবং অন্তত একটি local model install থাকলে ফোনের prompt PC-তে চালানো যাবে। এটি default-এ বন্ধ থাকবে; Windows PC থেকে স্পষ্টভাবে চালু করতে হবে।</p>
      <div id="myraPcAiState" class="myra-memory-list">AI Worker বন্ধ</div>
      <div class="myra-actions"><button type="button" id="myraPcAiToggle">AI Worker চালু করো</button><button type="button" id="myraPcOllamaInstall">Ollama ডাউনলোড</button></div>
      <p class="myra-muted">Ollama এবং একটি model নিজে install করতে হবে। MYRA কোনো model নিজে থেকে download করবে না; এতে অপ্রত্যাশিত RAM বা disk ব্যবহার হবে না।</p>
    </div>
    <div class="myra-section" id="myraPhoneAiPanel" style="display:none">
      <b>💻 Paired PC-তে AI চালাও</b>
      <p class="myra-muted">Prompt PC-তে পাঠানো হবে। PC-তে Ollama চালু ও Windows MYRA-তে AI Worker অনুমোদিত থাকতে হবে।</p>
      <label for="myraPcAiModel">PC-তে আগে থেকে install করা Ollama model</label>
      <div class="myra-actions">
        <select id="myraPcAiModel" style="flex:1;min-width:0"><option value="">Model list আনো</option></select>
        <button type="button" id="myraPcAiModels">রিফ্রেশ</button>
      </div>
      <label for="myraPcAiPrompt">AI Prompt</label>
      <textarea id="myraPcAiPrompt" rows="4" maxlength="8000" style="width:100%" placeholder="PC-তে যে কাজটি করাতে চাও..."></textarea>
      <div class="myra-actions"><button type="button" id="myraPcAiRun">PC-তে AI চালাও</button></div>
      <div id="myraPcAiResult" class="myra-memory-list" role="status" aria-live="polite"></div>
    </div>
    <div class="myra-section" id="myraPcTestPanel">
      <b>PC Worker পরীক্ষা</b>
      <p class="myra-muted">এই সীমিত পরীক্ষায় লেখা PC-তে পাঠিয়ে শব্দ/অক্ষর গণনা ও SHA-256 তৈরি হবে। এটি AI model inference নয়।</p>
      <textarea id="myraPcTestInput" rows="2" style="width:100%" placeholder="PC worker-এ পরীক্ষার জন্য লেখা..."></textarea>
      <div class="myra-actions"><button type="button" id="myraPcTestRun">PC-তে পরীক্ষা চালাও</button></div>
      <div id="myraPcTestResult" class="myra-muted" role="status" aria-live="polite"></div>
    </div>`;
    const statusNode = content.querySelector("#myraHybridStatus");
    if (!native) content.querySelector("#myraPcTestPanel").style.display = "none";
    if (desktop?.setPcOllamaEnabled) content.querySelector("#myraPcAiControl").style.display = "block";
    if (native?.runPcOllamaChat) content.querySelector("#myraPhoneAiPanel").style.display = "block";
    const pairInfo = content.querySelector("#myraPcPairInfo");
    const pairResult = content.querySelector("#myraPairResult");
    const phoneForm = content.querySelector("#myraPhonePairForm");
    const refresh = async () => {
      statusNode.textContent = "RAM তথ্য সংগ্রহ হচ্ছে...";
      try {
        if (!api) throw new Error("Hybrid Memory controller লোড হয়নি।");
        const status = await api.getStatus();
        const m = status.local || {};
        const rows = [];
        if (m.ok) rows.push("এই ডিভাইস: " + m.device, "মোট RAM: " + m.totalMB + " MB", "ব্যবহৃত: " + m.usedMB + " MB (" + m.usedPercent + "%)", "OS-এ ফাঁকা: " + m.availableMB + " MB", "MYRA নিরাপদ সীমা: " + m.safeLimitPercent + "% · ফাঁকা বাজেট " + m.safeAvailableMB + " MB");
        else rows.push(m.reason || "Local RAM তথ্য পাওয়া যায়নি।");
        if (status.peer?.ok) rows.push("Paired PC: " + status.peer.device, "PC মোট RAM: " + status.peer.totalMB + " MB", "PC-তে OS ফাঁকা: " + status.peer.availableMB + " MB", "PC নিরাপদ ফাঁকা বাজেট: " + status.peer.safeAvailableMB + " MB", "PC AI Worker: " + (status.peer.ollamaEnabled ? "চালু" : "বন্ধ"), "দুই ডিভাইসের হিসাবকৃত নিরাপদ headroom: " + status.combinedSafeAvailableMB + " MB");
        else rows.push("Paired PC: সংযুক্ত নয়");
        rows.push(status.note || "");
        statusNode.textContent = rows.join("\n");
      } catch (error) { statusNode.textContent = error.message || "RAM পরীক্ষা ব্যর্থ হয়েছে।"; }
    };
    const loadPairInfo = async () => {
      if (desktop?.getPcPairingInfo) {
        phoneForm.style.display = "none";
        try {
          const info = await desktop.getPcPairingInfo();
          const aiState = content.querySelector("#myraPcAiState");
          const aiToggle = content.querySelector("#myraPcAiToggle");
          if (aiState && aiToggle) {
            aiState.textContent = info.ollamaEnabled ? "PC AI Worker: চালু" : "PC AI Worker: বন্ধ (ডিফল্ট নিরাপদ অবস্থা)";
            aiToggle.textContent = info.ollamaEnabled ? "AI Worker বন্ধ করো" : "AI Worker চালু করো";
            aiToggle.dataset.enabled = info.ollamaEnabled ? "true" : "false";
          }
          pairInfo.textContent = info.ok
            ? ["এই Windows PC-টি Pairing-এর জন্য প্রস্তুত।", "PC নাম: " + info.pcName, "LAN IP: " + (info.addresses || []).join(", "), "Port: " + info.port, "একবার ব্যবহারযোগ্য PIN: " + info.code, info.pairingAvailable ? "PIN একবার ব্যবহারযোগ্য; Pair হওয়ার পর নতুন PIN নিতে PC app restart করতে হবে।" : "এই PIN ব্যবহার হয়েছে; নতুন PIN নিতে PC app restart করো।"].join("\n")
            : "PC companion worker চালু নয়।";
        } catch (error) { pairInfo.textContent = error.message; }
      } else if (native?.pairWithPc) {
        phoneForm.style.display = "block";
        pairInfo.textContent = "Windows MYRA অ্যাপের Hybrid RAM প্যানেল থেকে IP ও PIN নাও।";
        try {
          const peer = await native.getPairedPcMemoryInfo();
          if (peer?.ok) pairResult.textContent = "✓ " + peer.pcName + " আগে থেকেই paired আছে।";
          else pairResult.textContent = "এখনো কোনো PC pair করা নেই।";
        } catch (_) { pairResult.textContent = "এখনো কোনো PC pair করা নেই বা PC offline।"; }
      } else {
        phoneForm.style.display = "none";
        pairInfo.textContent = "Pairing করতে Windows Desktop app এবং Android APK প্রয়োজন। সাধারণ Browser/PWA-তে Native LAN bridge নেই।";
      }
    };
    content.querySelector("#myraHybridRefresh").addEventListener("click", refresh);
    content.querySelector("#myraPcOllamaInstall").addEventListener("click", () => desktop.openBrowser("https://ollama.com/download/windows"));
    content.querySelector("#myraPcAiToggle").addEventListener("click", async () => {
      const button = content.querySelector("#myraPcAiToggle");
      const enable = button.dataset.enabled !== "true";
      const state = content.querySelector("#myraPcAiState");
      state.textContent = enable ? "PC AI Worker চালু হচ্ছে..." : "PC AI Worker বন্ধ হচ্ছে...";
      try {
        const result = await desktop.setPcOllamaEnabled(enable);
        state.textContent = result.ollamaEnabled ? "PC AI Worker চালু। Pair করা ফোন অনুমোদিত prompt পাঠাতে পারবে।" : "PC AI Worker বন্ধ।";
        button.dataset.enabled = result.ollamaEnabled ? "true" : "false";
        button.textContent = result.ollamaEnabled ? "AI Worker বন্ধ করো" : "AI Worker চালু করো";
      } catch (error) { state.textContent = error.message || "AI Worker সেটিং বদলানো যায়নি।"; }
    });
    content.querySelector("#myraPcAiModels").addEventListener("click", async () => {
      const select = content.querySelector("#myraPcAiModel");
      const result = content.querySelector("#myraPcAiResult");
      result.textContent = "PC-এর Ollama model list আনা হচ্ছে...";
      try {
        const models = await api.getPcOllamaModels();
        select.innerHTML = "";
        models.forEach(name => { const option = document.createElement("option"); option.value = name; option.textContent = name; select.appendChild(option); });
        result.textContent = models.length ? models.length + "টি installed model পাওয়া গেছে।" : "PC-তে কোনো Ollama model install নেই।";
      } catch (error) { result.textContent = error.message || "Model list পাওয়া যায়নি।"; }
    });
    content.querySelector("#myraPcAiRun").addEventListener("click", async () => {
      const output = content.querySelector("#myraPcAiResult");
      const model = content.querySelector("#myraPcAiModel").value;
      const prompt = content.querySelector("#myraPcAiPrompt").value.trim();
      if (!model || !prompt) { output.textContent = "একটি installed model এবং prompt বেছে দাও।"; return; }
      output.textContent = "Prompt PC-তে পাঠানো হচ্ছে; model load হতে সময় লাগতে পারে...";
      try {
        const result = await api.runOllamaChat(model, prompt);
        output.textContent = "PC: " + result.pcName + " · Model: " + result.model + "\n\n" + result.response;
      } catch (error) { output.textContent = error.message || "PC AI inference ব্যর্থ হয়েছে।"; }
    });
    content.querySelector("#myraPcPairButton").addEventListener("click", async () => {
      const host = content.querySelector("#myraPcHost").value.trim();
      const code = content.querySelector("#myraPcPin").value.trim();
      pairResult.textContent = "PC-এর সঙ্গে Pair হচ্ছে...";
      try {
        const result = await native.pairWithPc({ host, port:43771, code });
        pairResult.textContent = "✓ " + result.pcName + " Pair হয়েছে।";
        await refresh();
      } catch (error) { pairResult.textContent = error.message || "Pairing ব্যর্থ হয়েছে।"; }
    });
    content.querySelector("#myraPcUnpairButton").addEventListener("click", async () => {
      try { await native?.unpairPc?.(); pairResult.textContent = "এই ফোন থেকে PC pairing সরানো হয়েছে।"; await refresh(); }
      catch (error) { pairResult.textContent = error.message || "Unpair ব্যর্থ হয়েছে।"; }
    });
    content.querySelector("#myraPcTestRun").addEventListener("click", async () => {
      const output = content.querySelector("#myraPcTestResult");
      output.textContent = "PC worker-এ পাঠানো হচ্ছে...";
      try {
        const result = await api.runTextStats(content.querySelector("#myraPcTestInput").value);
        const data = result.result || {};
        output.textContent = "PC: " + result.pcName + " · অক্ষর: " + data.characters + " · শব্দ: " + data.words + " · লাইন: " + data.lines + " · SHA-256: " + data.sha256;
      } catch (error) { output.textContent = error.message || "PC worker পরীক্ষা ব্যর্থ হয়েছে।"; }
    });
    await loadPairInfo();
    await refresh();
  }
  function renderMemory() {
    const memory = window.MyraMemory;
    const all = memory?.getAll?.() || {};
    let commandMemory=[]; try{commandMemory=JSON.parse(localStorage.getItem("minhaj-ai-user-memory-v1")||"[]");}catch(_){}
    const activity=(all.activity||[]).slice().reverse().slice(0,80);
    const facts=(all.importantFacts||[]).slice().reverse();
    const items=[...facts.map(x=>({label:"গুরুত্বপূর্ণ তথ্য",text:x})),...commandMemory.slice().reverse().map(x=>({label:"Boss-এর নির্দেশ",text:x.text})),...activity.map(x=>({label:(x.speaker||"সিস্টেম")+" · "+(x.source||""),text:x.content,date:x.createdAt}))];
    content.innerHTML=`<div class="myra-section">
      <div class="myra-row"><b>🧠 মেমোরি অটো-সেভ</b><strong style="color:#56eaff">সবসময় চালু</strong></div>
      <p class="myra-muted">চ্যাট ও গুরুত্বপূর্ণ তথ্য এই ডিভাইসে স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।</p>
      <textarea id="myraMemoryNote" rows="2" style="width:100%" placeholder="যে তথ্য Myra-কে মনে রাখতে বলবে..."></textarea>
      <button type="button" id="myraMemoryAdd">মেমোরিতে যোগ করো</button>
      <div class="myra-row"><b>সংরক্ষিত তথ্য · ${items.length}</b><button type="button" id="myraMemoryRefresh">রিফ্রেশ</button></div>
      <div class="myra-memory-list">${items.length?items.map(x=>'<div class="myra-memory-item"><b>'+esc(x.label)+'</b><br>'+esc(x.text)+'<div class="myra-muted">'+(x.date?esc(new Date(x.date).toLocaleString()):"")+'</div></div>').join(""):'এখনো কোনো মেমোরি নেই।'}</div>
      <p class="myra-muted">অটো-সেভ বন্ধ করলে MyraMemory-এর নতুন কথোপকথন সংরক্ষণ বন্ধ হবে। আগে সংরক্ষিত তথ্য থাকবে।</p>
    </div>`;
    content.querySelector("#myraMemoryAdd").addEventListener("click",()=>{
      const field=content.querySelector("#myraMemoryNote"), value=field.value.trim();
      if(!value){field.focus();return;}
      if(memory?.isEnabled?.()===false) memory.enable();
      memory?.record?.("MEMORY PANEL","BOSS",value,"saved-note");
      try{const arr=JSON.parse(localStorage.getItem("minhaj-ai-user-memory-v1")||"[]");arr.push({text:value,savedAt:new Date().toISOString()});localStorage.setItem("minhaj-ai-user-memory-v1",JSON.stringify(arr.slice(-100)));}catch(_){}
      renderMemory();state.textContent="✓ মেমোরিতে সংরক্ষিত";
    });
    content.querySelector("#myraMemoryRefresh").addEventListener("click",renderMemory);
  }
  function renderBrain() {
    const regions = [
      {id:"reason",name:"যুক্তি ও বিশ্লেষণ",en:"REASONING CORTEX",desc:"প্রশ্ন ভাঙা, তথ্য তুলনা, যুক্তি যাচাই ও উত্তর তৈরি।",color:"#ff8ac7"},
      {id:"memory",name:"স্মৃতি",en:"MEMORY NETWORK",desc:"আগের কথোপকথন ও সংরক্ষিত তথ্য থেকে প্রাসঙ্গিক স্মৃতি খোঁজা।",color:"#c59aff"},
      {id:"language",name:"ভাষা বোঝা",en:"LANGUAGE CENTER",desc:"বাংলা ও English নির্দেশের অর্থ, প্রসঙ্গ ও উদ্দেশ্য বোঝা।",color:"#79dcff"},
      {id:"plan",name:"পরিকল্পনা",en:"PLANNING NETWORK",desc:"কাজকে ধাপে ভাগ করা, প্রয়োজনীয় টুল নির্বাচন ও অনুমতি যাচাই।",color:"#ffd18a"},
      {id:"emotion",name:"আবেগ মডেল",en:"EMOTION MODEL",desc:"কথার আবেগগত সুর শনাক্ত করে উপযুক্ত ভঙ্গিতে উত্তর সাজানো।",color:"#ff8d9c"},
      {id:"vision",name:"দৃষ্টি ও উপলব্ধি",en:"PERCEPTION SYSTEM",desc:"অনুমোদিত ছবি বা ক্যামেরা ইনপুট বিশ্লেষণ করা।",color:"#8ce8b5"},
      {id:"speech",name:"কথা বলা",en:"SPEECH OUTPUT",desc:"উত্তরকে MYRA-র সংযুক্ত নারী কণ্ঠে অডিওতে রূপান্তর করা।",color:"#8baaff"}
    ];
    content.innerHTML = `
      <style>
      .myra-brain-wrap{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(230px,.8fr);gap:12px}
      .myra-brain-stage{position:relative;min-height:330px;display:grid;place-items:center;overflow:hidden;border:1px solid #6b3268;border-radius:14px;background:radial-gradient(ellipse at 50% 48%,#30143d 0%,#10162d 48%,#050b19 100%)}
      .myra-brain-stage:before,.myra-brain-stage:after{content:"";position:absolute;inset:10%;border:1px solid #a34f9b33;border-radius:50%;animation:myraBrainOrbit 18s linear infinite}
      .myra-brain-stage:after{inset:18%;animation-duration:12s;animation-direction:reverse}
      .myra-brain-svg{width:min(100%,510px);height:auto;max-height:330px;filter:drop-shadow(0 0 18px #ec65ce55);position:relative;z-index:1}
      .myra-brain-pulse{animation:myraBrainPulse 2.3s ease-in-out infinite;transform-origin:center}
      .myra-brain-path{stroke-dasharray:5 10;animation:myraBrainFlow 3s linear infinite}
      .myra-brain-node{animation:myraBrainBlink 1.6s ease-in-out infinite alternate}
      .myra-brain-key{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
      .myra-brain-key button{font-size:11px;padding:7px 9px}
      .myra-brain-key button[aria-pressed="true"]{background:#54224d;border-color:#ff86d7;color:#fff}
      .myra-brain-detail{border:1px solid #5e3564;border-radius:12px;padding:13px;background:linear-gradient(145deg,#1b1230,#071326)}
      .myra-brain-detail h3{font-size:14px;color:#ffc2e9;margin:0 0 5px}
      .myra-brain-meter{height:7px;border-radius:9px;background:#14283b;overflow:hidden;margin:8px 0}
      .myra-brain-meter span{display:block;height:100%;width:60%;background:linear-gradient(90deg,#7c65ff,#ff76c8);border-radius:9px;transition:width .4s}
      .myra-brain-feed{height:150px;overflow:auto;white-space:pre-wrap;font-size:11px;line-height:1.6;color:#b9d6e8;background:#030b18;border:1px solid #23415a;border-radius:8px;padding:9px}
      @keyframes myraBrainOrbit{to{transform:rotate(360deg)}}@keyframes myraBrainPulse{50%{filter:brightness(1.28)}}@keyframes myraBrainFlow{to{stroke-dashoffset:-60}}@keyframes myraBrainBlink{to{opacity:.25}}
      @media(max-width:620px){.myra-brain-wrap{grid-template-columns:1fr}.myra-brain-stage{min-height:255px}.myra-brain-svg{max-height:255px}}
      @media(prefers-reduced-motion:reduce){.myra-brain-stage:before,.myra-brain-stage:after,.myra-brain-pulse,.myra-brain-path,.myra-brain-node{animation:none!important}}
      </style>
      <div class="myra-section">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:17px;color:#ffc0e9">🧠 MYRA HUMAN-LIKE BRAIN</b><span id="myraBrainState" class="myra-muted">সিস্টেম প্রস্তুত</span></div>
        <p class="myra-muted">মেয়েলি রঙের থিমে মানুষের মস্তিষ্কের পূর্ণ anatomical-inspired 3D-style ভিজ্যুয়াল। এটি MYRA-র AI মডিউলগুলোর কাজের ধারণাগত লাইভ মানচিত্র—জৈবিক মস্তিষ্ক বা গোপন চিন্তার সরাসরি স্ক্যান নয়।</p>
        <div class="myra-brain-wrap">
          <div>
            <div class="myra-brain-stage" aria-label="মানব মস্তিষ্কের অ্যানিমেটেড ভিজ্যুয়াল">
              <svg class="myra-brain-svg" viewBox="0 0 520 340" role="img" aria-label="মানব মস্তিষ্ক, সেরিব্রাম, সেরিবেলাম ও ব্রেইনস্টেম">
                <defs>
                  <linearGradient id="myraBrainFill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9bd6"/><stop offset=".45" stop-color="#b66be8"/><stop offset="1" stop-color="#557be8"/></linearGradient>
                  <linearGradient id="myraBrainStem" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ff9ccf"/><stop offset="1" stop-color="#7a75df"/></linearGradient>
                  <filter id="myraBrainGlow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                </defs>
                <g class="myra-brain-pulse" filter="url(#myraBrainGlow)">
                  <path d="M105 190 C75 168 81 130 105 111 C93 77 126 48 158 57 C178 24 222 33 239 49 C269 20 309 38 315 60 C352 42 385 67 380 91 C415 92 435 124 418 151 C447 174 429 208 405 217 C405 249 374 263 350 250 C330 278 294 267 281 251 C251 274 216 260 209 242 C177 263 145 243 148 218 C119 225 97 209 105 190Z" fill="url(#myraBrainFill)" stroke="#ffd0ef" stroke-width="3"/>
                  <path d="M145 84 C123 102 148 119 132 136 C118 153 145 164 128 182 M183 56 C165 78 195 91 175 111 C159 130 187 144 169 161 C151 178 176 195 158 214 M230 51 C209 73 242 91 218 110 C198 129 229 147 207 166 C190 184 216 204 198 225 M278 52 C253 74 288 88 266 111 C245 132 277 151 252 171 C236 190 259 211 243 235 M325 66 C301 87 335 104 312 125 C293 145 325 164 301 185 C286 204 308 222 292 244 M370 92 C348 111 379 126 357 145 C337 166 366 184 347 203 C330 219 350 237 336 247 M112 150 C146 139 151 157 176 145 M191 83 C213 99 204 119 229 126 M252 74 C278 91 267 111 294 118 M314 96 C339 108 328 128 353 138 M145 201 C175 183 189 201 207 215 M230 189 C253 170 270 191 286 204 M315 204 C337 185 359 201 377 214" fill="none" stroke="#632a83" stroke-width="5" stroke-linecap="round" opacity=".65"/>
                  <path d="M320 240 C338 221 361 217 384 229 C414 241 414 276 392 290 C367 308 329 293 320 269 C311 260 311 249 320 240Z" fill="#8c65c9" stroke="#efb9ff" stroke-width="3"/>
                  <path d="M332 241l12 48m0-53 12 57m2-59 11 58m4-55 9 48m7-40 4 31" stroke="#e8b8ff" stroke-width="3" opacity=".8"/>
                  <path d="M294 253 C291 278 301 293 294 316 C291 326 294 334 304 337 L332 337 C325 315 340 292 333 272" fill="url(#myraBrainStem)" stroke="#ffc3e9" stroke-width="3"/>
                  <g fill="none" stroke="#fff0fa" stroke-width="2" opacity=".85"><path d="M125 121l28 17 18-24 24 16 22-26 24 20 25-25 22 18 24-18 22 19 27-14"/><path d="M119 181l25-11 19 21 25-14 19 19 25-15 23 18 27-17 20 18 28-13 23 17"/></g>
                  <g fill="#fff" filter="url(#myraBrainGlow)"><circle class="myra-brain-node" cx="153" cy="138" r="4"/><circle class="myra-brain-node" cx="217" cy="104" r="4"/><circle class="myra-brain-node" cx="278" cy="121" r="4"/><circle class="myra-brain-node" cx="351" cy="145" r="4"/><circle class="myra-brain-node" cx="199" cy="211" r="4"/><circle class="myra-brain-node" cx="291" cy="205" r="4"/></g>
                </g>
                <g class="myra-brain-path" fill="none" stroke="#78eaff" stroke-width="2" opacity=".8"><path d="M70 80Q180 10 260 90T455 85"/><path d="M60 250Q180 330 260 240T460 260"/></g>
              </svg>
            </div>
            <div class="myra-brain-key" id="myraBrainRegionButtons"></div>
          </div>
          <div class="myra-brain-detail">
            <h3 id="myraBrainRegionTitle">যুক্তি ও বিশ্লেষণ</h3>
            <div id="myraBrainRegionEnglish" class="myra-muted">REASONING CORTEX</div>
            <p id="myraBrainRegionDesc" style="font-size:12px;line-height:1.6;color:#c9d9ec">প্রশ্ন ভাঙা, তথ্য তুলনা, যুক্তি যাচাই ও উত্তর তৈরি।</p>
            <div class="myra-muted">ভিজ্যুয়াল অ্যাক্টিভিটি</div><div class="myra-brain-meter"><span id="myraBrainMeter"></span></div>
            <div id="myraBrainPercent" class="myra-muted">সিমুলেশন প্রস্তুত</div>
            <hr style="border-color:#493050;margin:14px 0">
            <b style="font-size:12px;color:#f2c9ed">কাজের ধাপ</b><div id="myraBrainSteps" class="myra-muted" style="line-height:1.8;margin-top:7px">১. ইনপুট বোঝা<br>২. প্রসঙ্গ মিলানো<br>৩. যুক্তি যাচাই<br>৪. উত্তর সাজানো</div>
          </div>
        </div>
      </div>
      <div class="myra-section"><b>⚡ Brain Activity Monitor</b><p class="myra-muted">MYRA-র মডিউল থেকে পাওয়া ইভেন্ট এখানে দেখাবে। কোনো বাস্তব ইভেন্ট না এলে নিচে উদাহরণধর্মী সিমুলেশন দেখানো হবে।</p><div id="myraBrainFeed" class="myra-brain-feed" role="log" aria-live="polite">MYRA Brain visualizer প্রস্তুত…</div><div class="myra-actions"><button type="button" id="myraBrainDemo">ডেমো প্রসেস চালাও</button><button type="button" id="myraBrainClear">লগ পরিষ্কার</button></div></div>
    `;
    const feed=content.querySelector("#myraBrainFeed");
    const stateNode=content.querySelector("#myraBrainState");
    const meter=content.querySelector("#myraBrainMeter");
    const percent=content.querySelector("#myraBrainPercent");
    let selected="reason", realEventSeen=false, demoTimer=null;
    const log=[];
    const addLog=(message,source="SYSTEM")=>{log.push(new Date().toLocaleTimeString()+" · "+source+" · "+message);while(log.length>40)log.shift();feed.textContent=log.join("\\n");feed.scrollTop=feed.scrollHeight;};
    const selectRegion=id=>{
      const r=regions.find(x=>x.id===id)||regions[0];selected=r.id;
      content.querySelector("#myraBrainRegionTitle").textContent=r.name;
      content.querySelector("#myraBrainRegionEnglish").textContent=r.en;
      content.querySelector("#myraBrainRegionDesc").textContent=r.desc;
      content.querySelector("#myraBrainRegionButtons").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.region===id)));
      const level=35+Math.round(Math.random()*55);meter.style.width=level+"%";percent.textContent="ভিজ্যুয়াল লোড: "+level+"% · ধারণাগত";
      stateNode.textContent="ফোকাস: "+r.name;
      addLog(r.name+" মডিউল নির্বাচন করা হয়েছে","UI");
    };
    const buttons=content.querySelector("#myraBrainRegionButtons");
    regions.forEach(r=>{const b=document.createElement("button");b.type="button";b.dataset.region=r.id;b.textContent=r.name;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>selectRegion(r.id));buttons.appendChild(b);});
    const onActivity=e=>{
      const detail=e?.detail||{};const name=String(detail.module||detail.region||"MYRA MODULE");const message=String(detail.message||detail.action||"প্রসেসিং ইভেন্ট পাওয়া গেছে");
      realEventSeen=true;stateNode.textContent="লাইভ ইভেন্ট · "+name;addLog(message,name);
      const match=regions.find(r=>r.id===detail.region||r.en.toLowerCase().includes(name.toLowerCase()));
      if(match)selectRegion(match.id);
    };
    ["myra:brain-activity","myra:request-start","myra:reply-ready","myra:memory-saved","myra:voice-start"].forEach(name=>window.addEventListener(name,onActivity));
    addLog("Brain visualization চালু হয়েছে; এটি AI processing-এর ব্যাখ্যামূলক মানচিত্র","SYSTEM");
    addLog("বাস্তব মডিউল ইভেন্টের অপেক্ষায়; কোনো event না থাকলে ডেমো চালানো যাবে","SYSTEM");
    content.querySelector("#myraBrainDemo").addEventListener("click",()=>{
      const steps=[["language","ইনপুটের ভাষা ও উদ্দেশ্য বোঝা"],["memory","প্রাসঙ্গিক স্মৃতি খোঁজা"],["reason","তথ্য বিশ্লেষণ ও যুক্তি যাচাই"],["plan","উত্তরের ধাপ পরিকল্পনা"],["emotion","উত্তরের ভঙ্গি নির্বাচন"],["speech","নারী কণ্ঠে উত্তর প্রস্তুত"]];
      let i=0;clearInterval(demoTimer);stateNode.textContent="ডেমো প্রসেস চলছে";
      demoTimer=setInterval(()=>{const item=steps[i++];if(!item){clearInterval(demoTimer);stateNode.textContent="ডেমো সম্পন্ন";addLog("ডেমো প্রসেস শেষ","DEMO");return;}selectRegion(item[0]);addLog(item[1],"DEMO");},850);
    });
    content.querySelector("#myraBrainClear").addEventListener("click",()=>{log.length=0;feed.textContent="লগ পরিষ্কার করা হয়েছে।";});
    selectRegion("reason");
  }
  function renderVoiceStudio() {
    const styles = [
      {id:"neutral",name:"স্বাভাবিক",desc:"পরিষ্কার ও দৈনন্দিন কথার ধরন",sample:"হ্যালো BOSS, আমি MYRA। কীভাবে সাহায্য করতে পারি?"},
      {id:"affection",name:"মিষ্টি ও মায়াবী",desc:"নরম, স্নেহপূর্ণ ও উষ্ণ ভঙ্গি",sample:"BOSS, তোমার সঙ্গে কথা বলতে আমার ভালো লাগে।"},
      {id:"laugh",name:"হাসিখুশি",desc:"প্রাণবন্ত ও আনন্দময় ভঙ্গি",sample:"হাহা BOSS! দারুণ মজা তো!"},
      {id:"anger",name:"দৃঢ় / রাগী",desc:"দৃঢ়, স্পষ্ট ও জোরালো ভঙ্গি",sample:"BOSS, এটা ঠিক হয়নি। বিষয়টা এবার পরিষ্কার করে বলি।"},
      {id:"sad",name:"আবেগী / শান্ত",desc:"ধীর, কোমল ও আবেগপূর্ণ ভঙ্গি",sample:"BOSS, মন খারাপ কোরো না। আমি তোমার কথা শুনছি।"},
      {id:"shy",name:"লাজুক",desc:"লাজুক ও কোমল ভঙ্গি",sample:"আচ্ছা BOSS… তুমি এমন বললে আমার একটু লজ্জা লাগে।"}
    ];
    const selected = styles.some(x=>x.id===settings.voiceStyle) ? settings.voiceStyle : "neutral";
    content.innerHTML = `<div class="myra-section">
      <b>🎙 MYRA Voice Studio</b>
      <p class="myra-muted">MYRA-র প্রধান Mithi Tiny / Charvi নারী কণ্ঠ অপরিবর্তিত রেখে কথার আবেগ, গতি ও বলার ভঙ্গি বেছে নিন। নির্বাচিত ভঙ্গি এই ডিভাইসে সংরক্ষিত হবে।</p>
      <div class="myra-row"><b>প্রধান কণ্ঠ</b><strong style="color:#56eaff">Mithi Tiny · Charvi</strong></div>
      <div class="myra-row"><b>ইঞ্জিনের ধরন</b><span class="myra-muted">একটি নারী কণ্ঠ, একাধিক আবেগ/স্টাইল</span></div>
      <div id="myraVoiceStyleList" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin-top:12px"></div>
      <p id="myraVoiceStyleStatus" class="myra-muted" aria-live="polite">বর্তমান স্টাইল: ${styles.find(x=>x.id===selected).name}</p>
      <div class="myra-actions"><button type="button" id="myraVoiceStyleTest">নির্বাচিত কণ্ঠ পরীক্ষা</button><button type="button" id="myraVoiceStyleStop">অডিও থামাও</button><button type="button" id="myraVoiceStyleDefault">ডিফল্টে ফেরাও</button></div>
      <p class="myra-muted">নোট: এই সংস্করণে আলাদা পাঁচ/ছয়টি মানুষের মতো পৃথক ভয়েস নয়; একই Charvi কণ্ঠে ভিন্ন আবেগ ও বলার ধরন প্রয়োগ হয়। সম্পূর্ণ আলাদা কণ্ঠ যোগ করতে অতিরিক্ত voice model ও server support লাগবে।</p>
    </div>`;
    const list=content.querySelector("#myraVoiceStyleList");
    const status=content.querySelector("#myraVoiceStyleStatus");
    const draw=()=>{
      list.replaceChildren();
      styles.forEach(style=>{
        const button=document.createElement("button");
        button.type="button";
        button.style.cssText="text-align:left;padding:12px;border-radius:10px;white-space:normal;min-height:76px";
        button.classList.toggle("active",settings.voiceStyle===style.id);
        button.setAttribute("aria-pressed",String(settings.voiceStyle===style.id));
        const title=document.createElement("b");title.textContent=style.name;
        const desc=document.createElement("div");desc.className="myra-muted";desc.textContent=style.desc;
        button.append(title,desc);
        button.addEventListener("click",()=>{updateSetting("voiceStyle",style.id);status.textContent="✓ "+style.name+" স্টাইল সংরক্ষিত হয়েছে।";draw();});
        list.append(button);
      });
    };
    draw();
    content.querySelector("#myraVoiceStyleTest").addEventListener("click",async()=>{
      const engine=window.MyraMithiTiny;
      if(!engine){status.textContent="Mithi Tiny voice module পাওয়া যায়নি।";return;}
      const style=styles.find(x=>x.id===settings.voiceStyle)||styles[0];
      status.textContent=style.name+" কণ্ঠের নমুনা তৈরি হচ্ছে...";
      try{
        const result=await engine.speak(style.sample,"bn",settings.volume,{emotion:style.id});
        status.textContent=result.spoken?"✓ "+style.name+" নমুনা প্লে হয়েছে।":"কণ্ঠ পরীক্ষা ব্যর্থ: "+(result.reason||"অজানা সমস্যা");
      }catch(error){status.textContent="কণ্ঠ পরীক্ষা ব্যর্থ: "+(error.message||error);}
    });
    content.querySelector("#myraVoiceStyleStop").addEventListener("click",()=>{window.MyraMithiTiny?.stop?.();status.textContent="ভয়েস প্লেব্যাক থামানো হয়েছে।";});
    content.querySelector("#myraVoiceStyleDefault").addEventListener("click",()=>{updateSetting("voiceStyle","neutral");status.textContent="ডিফল্ট স্বাভাবিক কণ্ঠ নির্বাচন করা হয়েছে।";draw();});
  }
  function render(){overlay.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));tab==="settings"?renderSettings():tab==="voiceStudio"?renderVoiceStudio():tab==="apps"?renderApps():tab==="team"?renderTeam():tab==="memory"?renderMemory():tab==="hybrid"?renderHybridMemory():tab==="brain"?renderBrain():tab==="python"?renderPython():tab==="repair"?renderSelfRepair():renderUpdate();}
  function open(){overlay.style.display="flex";tab="settings";render();}
  function close(){overlay.style.display="none";}
  overlay.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab=b.dataset.tab;render();}));
  overlay.querySelector("#myraSettingsClose").addEventListener("click",close);
  overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&overlay.style.display==="flex")close();});
  const button=document.getElementById("settingsBtn");
  button?.addEventListener("click",open);
  window.MyraSettings={open,close,get:()=>({...settings}),save,setMicrophoneEnabled:(enabled)=>{updateSetting("microphone",!!enabled);return settings.microphone;}};
  window.MyraAudioPlayer?.setVolume?.(settings.volume);
  window.MyraProcessingSound?.setVolume?.(settings.processingVolume ?? 0.28);
  document.documentElement.classList.toggle("myra-motion-off", !settings.animation);
  console.info("MYRA settings and memory panel ready");
})();
