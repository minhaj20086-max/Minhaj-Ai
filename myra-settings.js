/* MYRA SETTINGS + MEMORY PANEL */
(() => {
  "use strict";
  if (window.MyraSettings) return;
  const KEY = "myra_settings_v1";
  const defaults = { volume: 0.8, autoSpeak: true, microphone: true, language: "bn", animation: true, voiceCharacter: "myra" };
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
    <div class="myra-tabs"><button type="button" data-tab="settings" class="active">⚙ সেটিংস</button><button type="button" data-tab="memory">▤ মেমোরি</button></div>
    <div id="myraSettingsContent"></div>
    <div class="myra-actions"><span id="myraSaveState" class="myra-muted" aria-live="polite">সেটিংস এই ডিভাইসে সংরক্ষিত</span><button type="button" id="myraSettingsClose">বন্ধ করুন</button></div>
  </section>`;
  document.body.appendChild(overlay);
  const content = overlay.querySelector("#myraSettingsContent");
  const state = overlay.querySelector("#myraSaveState");
  let tab = "settings";
  function updateSetting(key, value) {
    settings[key] = value; save();
    if (key === "animation") document.documentElement.classList.toggle("myra-motion-off", !value);
    state.textContent = "✓ স্বয়ংক্রিয়ভাবে সংরক্ষিত";
  }
  function renderSettings() {
    content.innerHTML = `<div class="myra-section">
      <div class="myra-row"><label for="myraVolume">🔊 Myra-র কথা বলার সাউন্ড</label><strong id="myraVolumeValue">${Math.round(settings.volume*100)}%</strong></div>
      <div class="myra-row"><span class="myra-muted">কম</span><input id="myraVolume" type="range" min="0" max="100" value="${Math.round(settings.volume*100)}" aria-label="ভয়েস ভলিউম"><span class="myra-muted">বেশি</span></div>
      <div class="myra-row"><label>AI চরিত্র ও কথা বলার কণ্ঠ</label><strong style="color:#56eaff">MYRA · Local Bengali Neural Voice (প্রধান)</strong></div>
      <div class="myra-row"><label for="myraAutoSpeak">উত্তরের পর Myra স্বয়ংক্রিয়ভাবে কথা বলবে</label><input id="myraAutoSpeak" type="checkbox" ${settings.autoSpeak?"checked":""}></div>
      <div class="myra-row"><label for="myraMicEnabled">মাইক্রোফোন ব্যবহার অনুমোদন</label><input id="myraMicEnabled" type="checkbox" ${settings.microphone?"checked":""}></div>
      <div class="myra-row"><label for="myraLanguage">কথোপকথনের ভাষা</label><select id="myraLanguage"><option value="bn" ${settings.language==="bn"?"selected":""}>বাংলা</option><option value="en" ${settings.language==="en"?"selected":""}>English</option></select></div>
      <div class="myra-row"><label for="myraAnimation">ভয়েস অ্যানিমেশন</label><input id="myraAnimation" type="checkbox" ${settings.animation?"checked":""}></div>
    </div><div class="myra-section">
      <b>MYRA নিজের বাংলা Voice Engine</b>
      <p class="myra-muted">এই Engine ডিভাইসের লোকাল মডেল দিয়ে বাংলা লেখা থেকে অডিও তৈরি করে। ElevenLabs, Google/Azure TTS বা কোনো ক্লাউড TTS ব্যবহার করে না।</p>
      <div class="myra-row"><span>Engine status</span><strong id="myraLocalVoiceStatus">পরীক্ষা করা হয়নি</strong></div>
      <div class="myra-row"><span>মডেল</span><strong>facebook/mms-tts-ben</strong></div>
      <div class="myra-row"><span>লোকাল ঠিকানা</span><strong>127.0.0.1:8765</strong></div>
      <div class="myra-actions"><button type="button" id="myraLocalVoiceCheck">Engine পরীক্ষা</button><button type="button" id="myraLocalVoiceTest">বাংলা কণ্ঠ পরীক্ষা</button></div>
      <p id="myraLocalVoiceHelp" class="myra-muted">Windows: Python environment-এ requirements-myra-local-voice.txt install করে python myra_local_tts.py চালু করুন। প্রথমবার মডেল নামাতে ইন্টারনেট লাগবে; পরে ক্যাশ করা মডেল লোকালেই চলবে। Android-এর native on-device runtime এখনো যুক্ত হয়নি।</p>
    </div><div class="myra-section"><b>নিরাপত্তা ও ডেটা</b><p class="myra-muted">সেটিংস ও মেমোরি এই ডিভাইসের ব্রাউজার স্টোরেজে রাখা হয়। ব্রাউজারের ডেটা মুছে ফেললে এগুলো হারাতে পারে। MYRA Local Voice Engine ডিভাইসেই অডিও তৈরি করে; কোনো TTS API Key লাগে না।</p><button type="button" id="myraMicCheck">মাইক্রোফোন পারমিশন পরীক্ষা</button><p id="myraMicStatus" class="myra-muted"></p></div>`;
    const volume = content.querySelector("#myraVolume");
    volume.addEventListener("input", () => { const v=Number(volume.value)/100; content.querySelector("#myraVolumeValue").textContent=volume.value+"%"; updateSetting("volume",v); });
    const localStatus = content.querySelector("#myraLocalVoiceStatus");
    const localHelp = content.querySelector("#myraLocalVoiceHelp");
    const checkLocalVoice = async () => {
      localStatus.textContent = "পরীক্ষা হচ্ছে…";
      try {
        const result = await window.MyraLocalVoice?.status?.();
        if (result?.ready) {
          localStatus.textContent = "লোকাল Engine পাওয়া গেছে";
          localHelp.textContent = result.model_loaded
            ? "✓ বাংলা মডেল লোড করা আছে; ভয়েস পরীক্ষা করা যাবে।"
            : "✓ লোকাল Engine চলছে। প্রথম কথা বলার সময় বাংলা মডেল লোড হবে; প্রথমবার ইন্টারনেট লাগতে পারে।";
        } else {
          localStatus.textContent = "Engine চালু নেই";
          localHelp.textContent = "Windows/Desktop-এ Python dependencies install করে python myra_local_tts.py চালু করুন। Android-এর native offline engine এখনো প্রস্তুত নয়।";
        }
      } catch (_) {
        localStatus.textContent = "Engine পাওয়া যায়নি";
      }
    };
    content.querySelector("#myraLocalVoiceCheck").addEventListener("click", checkLocalVoice);
    content.querySelector("#myraLocalVoiceTest").addEventListener("click", async () => {
      localStatus.textContent = "বাংলা ভয়েস তৈরি হচ্ছে…";
      try {
        const ok = await window.MyraLocalVoice?.speak?.("বস, আমি মায়রা। এটি আমার নিজের লোকাল বাংলা ভয়েস ইঞ্জিনের পরীক্ষা।");
        localStatus.textContent = ok ? "বাংলা ভয়েস পরীক্ষা সফল" : "ভয়েস পরীক্ষা ব্যর্থ";
      } catch (error) {
        localStatus.textContent = "সমস্যা: " + String(error?.message || "লোকাল Engine চালু নেই");
      }
    });
    checkLocalVoice();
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
    content.querySelector("#myraLanguage").addEventListener("change",e=>{updateSetting("language",e.target.value);localStorage.setItem("minhaj-ai-language",e.target.value);});
    content.querySelector("#myraAnimation").addEventListener("change",e=>updateSetting("animation",e.target.checked));
    content.querySelector("#myraMicCheck").addEventListener("click",async()=>{
      const out=content.querySelector("#myraMicStatus");
      if(!navigator.mediaDevices?.getUserMedia){out.textContent="এই ব্রাউজারে মাইক্রোফোন API নেই।";return;}
      try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());out.textContent="✓ মাইক্রোফোন অনুমতি পাওয়া গেছে।";}
      catch(err){out.textContent="মাইক্রোফোন অনুমতি পাওয়া যায়নি: "+(err.name||"error");}
    });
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
  function render(){overlay.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));tab==="settings"?renderSettings():renderMemory();}
  function open(){overlay.style.display="flex";tab="settings";render();}
  function close(){overlay.style.display="none";}
  overlay.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab=b.dataset.tab;render();}));
  overlay.querySelector("#myraSettingsClose").addEventListener("click",close);
  overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&overlay.style.display==="flex")close();});
  const button=document.getElementById("settingsBtn");
  button?.addEventListener("click",open);
  window.MyraSettings={open,close,get:()=>({...settings}),save,setMicrophoneEnabled:(enabled)=>{updateSetting("microphone",!!enabled);return settings.microphone;}};
  document.documentElement.classList.toggle("myra-motion-off", !settings.animation);
  console.info("MYRA settings and memory panel ready");
})();
