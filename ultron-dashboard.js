/* ULTRON command surface for MINHAJ AI */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("minhajCommandForm"), input = $("userInput");
  const activity = $("commandActivity"), voice = $("voiceCommandBtn"), interrupt = $("interruptCommandBtn");
  const pcModeButton = $("commanderPcMode"), featureModeButton = $("commanderFeatureMode");
  const modeStatus = $("commanderModeStatus");
  let mode = "general";
  let listening = false;
  function setMode(next) {
    mode = next;
    pcModeButton?.setAttribute("aria-pressed", String(mode === "pc"));
    featureModeButton?.setAttribute("aria-pressed", String(mode === "feature"));
    if (modeStatus) modeStatus.textContent = mode === "pc" ? "PC TROUBLESHOOTING MODE" : mode === "feature" ? "FEATURE CODING & GITHUB PR MODE" : "GENERAL COMMAND MODE";
    if (input) input.placeholder = mode === "pc"
      ? "কম্পিউটারের সমস্যা লিখুন… যেমন: Windows ধীর চলছে"
      : mode === "feature" ? "যে ফিচারটি যোগ করতে চান লিখুন…" : "Type a command or question...";
    input?.focus();
  }
  pcModeButton?.addEventListener("click", () => setMode(mode === "pc" ? "general" : "pc"));
  featureModeButton?.addEventListener("click", () => setMode(mode === "feature" ? "general" : "feature"));
  function log(message, kind="work") {
    if (activity) {
      const row=document.createElement("div");
      row.textContent=message;
      row.className="command-log "+kind;
      activity.prepend(row);
      while(activity.children.length>5) activity.lastElementChild.remove();
    }
    window.MinhajUISounds?.play(kind==="complete"?"complete":kind==="error"?"error":"work");
  }
  form?.addEventListener("submit", async event => {
    event.preventDefault();
    const message=String(input?.value||"").trim();
    if(!message) return;
    input.value="";
    log("BOSS: "+message);
    const status=$("mainStatus");
    if(status) status.textContent="COMMAND RECEIVED — PROCESSING";
    window.MinhajUISounds?.startProcessing?.();
    try {
      if (mode === "feature") {
        const key = $("featureAdminKey"), featureInput = $("featureCommandInput"), featureForm = $("featureCommandForm");
        if (!key?.value) {
          document.querySelector(".feature-command-panel")?.scrollIntoView?.({ behavior: "smooth", block: "center" });
          $("featureAdminKey")?.focus?.();
          throw new Error("FEATURE UPLOAD করতে BOSS ACCESS KEY দিন। নিচের FEATURE CODER অংশে key দিয়ে আবার নির্দেশ পাঠান।");
        }
        if (!featureInput || !featureForm) throw new Error("Feature coding panel পাওয়া যায়নি।");
        featureInput.value = message;
        featureForm.requestSubmit();
        log("MINHAJ: Feature code proposal তৈরি শুরু হয়েছে। GitHub-এ পাঠানোর আগে BOSS-এর approval লাগবে।", "complete");
        if(status) status.textContent = "FEATURE PROPOSAL REQUESTED";
        setMode("general");
        return;
      }
      if (mode === "pc") {
        const diagnosticPrompt = "কম্পিউটার সমস্যা সমাধান মোড। BOSS-এর বর্ণিত Windows/PC সমস্যাটি ধাপে ধাপে diagnose করো। প্রথমে লক্ষণ ও সম্ভাব্য কারণ বোঝাও; নিরাপদ, সহজ পরীক্ষা দিয়ে শুরু করো; প্রতিটি ধাপের ফল কীভাবে বুঝবে বলো। কোনো command, registry edit, file deletion, driver removal বা system setting change ঝুঁকিপূর্ণ হলে আগে সতর্ক করো এবং স্পষ্ট অনুমতি ছাড়া তা চালাতে বলবে না। তুমি এই মুহূর্তে PC-র ভেতরের অবস্থা সরাসরি দেখতে বা নিজে পরিবর্তন করতে পারো না—তাই যাচাই না করে সমাধান হয়েছে বলবে না। সমস্যা: " + message;
        const reply = await window.MinhajAIMain?.answerUser?.(diagnosticPrompt);
        if (!reply) throw new Error("AI troubleshooting উত্তর পাওয়া যায়নি।");
        log("MINHAJ: " + reply, "complete");
        if(status) status.textContent = "PC DIAGNOSIS READY — FOLLOW SAFE STEPS";
        setMode("general");
        return;
      }
      const builtIn = window.MinhajCommandRouter?.handle?.(message);
      if (builtIn?.handled) { log("MINHAJ: "+builtIn.message, builtIn.ok ? "complete" : "error"); if(status) status.textContent=builtIn.ok ? "COMMAND PROCESSED" : "COMMAND NOT AVAILABLE"; return; }
      const handled = await window.MinhajUpgrade?.handle?.(message, activity, status);
      if (handled) { log("MINHAJ: Feature upgrade plan তৈরি হয়েছে। BOSS-এর অনুমতি অপেক্ষা করছে।", "complete"); return; }
      const reply=await window.MinhajAIMain?.answerUser?.(message);
      if(!reply) throw new Error("AI উত্তর পাওয়া যায়নি।");
      log("MINHAJ: "+reply,"complete");
      if(status) status.textContent="COMMAND PROCESSED";
    } catch(error) {
      log("ERROR: "+(error?.message||"কমান্ড সম্পন্ন হয়নি"),"error");
      if(status) status.textContent="COMMAND ERROR";
    } finally {
      window.MinhajUISounds?.stopProcessing?.();
    }
  });
  voice?.addEventListener("click", async()=>{
    if(listening) {
      window.MinhajAIMain?.stopListening?.(); listening=false;
      voice.textContent="🎙 VOICE ACTIVE"; log("Voice command stopped","complete"); return;
    }
    const ok=await window.MinhajAIMain?.startListening?.();
    listening=!!ok;
    voice.textContent=listening?"🎙 LISTENING — STOP":"🎙 VOICE ACTIVE";
    log(listening?"Voice command listening":"Microphone unavailable",listening?"complete":"error");
  });
  interrupt?.addEventListener("click",()=>{
    window.MinhajAIMain?.stopListening?.();
    window.MinhajElevenLabs?.stop?.();
    window.speechSynthesis?.cancel();
    listening=false;
    voice.textContent="🎙 VOICE ACTIVE";
    log("Current voice/action interrupted","complete");
  });
  // First-entry welcome greeting. Browser speech may wait for the first user interaction if autoplay is blocked.
  function welcomeBoss() {
    const greeting = "Welcome to your world, Boss.";
    const status = $("mainStatus");
    if (status) status.textContent = greeting;
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    const say = () => {
      if (sessionStorage.getItem("minhaj-welcome-spoken") === "yes") return;
      const utterance = new SpeechSynthesisUtterance(greeting);
      utterance.lang = "en-US";
      utterance.rate = 0.86;
      utterance.pitch = 0.72;
      const voices = window.speechSynthesis.getVoices();
      const male = voices.find(v => /male|david|mark|guy|daniel|george|alex/i.test(v.name) && !/female/i.test(v.name));
      if (male) utterance.voice = male;
      utterance.onend = () => sessionStorage.setItem("minhaj-welcome-spoken", "yes");
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    };
    if (document.readyState === "complete") setTimeout(say, 700);
    else window.addEventListener("load", () => setTimeout(say, 700), { once: true });
    window.speechSynthesis?.addEventListener?.("voiceschanged", () => {});
  }
  welcomeBoss();

  const status=$("mainStatus");
  if(status) status.textContent="SYSTEM READY — BOSS, YOUR COMMAND?";
})();
