/* ULTRON command surface for MINHAJ AI */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("minhajCommandForm"), input = $("userInput");
  const activity = $("commandActivity"), voice = $("voiceCommandBtn"), interrupt = $("interruptCommandBtn");
  let listening = false;
  let pendingFeatureProposal = null;
  const featureTrigger = /(?:নতুন\s*ফিচার|ফিচার\s*আপলোড|ফিচার\s*যোগ|feature\s*upload|add\s+(?:a\s+)?feature|implement\s+feature)/i;
  const pcTrigger = /(?:কম্পিউটার|পিসি|pc|windows|ল্যাপটপ).*(?:সমস্যা|error|সমাধান|slow|ধীর|চালু হচ্ছে না)|(?:সমস্যা|error|slow|ধীর).*(?:কম্পিউটার|পিসি|pc|windows|ল্যাপটপ)/i;
  const approvalTrigger = /^(?:অনুমোদন(?:\s*করো)?|approve(?:\s*it)?|হ্যাঁ\s*অনুমোদন)$/i;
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
      if (approvalTrigger.test(message) && pendingFeatureProposal) {
        const outcome = await window.MinhajFeatureCoder?.approve?.();
        if (!outcome) throw new Error("অনুমোদনের জন্য কোনো pending feature proposal নেই।");
        log("MINHAJ: GitHub Pull Request তৈরি হয়েছে: " + outcome.url, "complete");
        if(status) status.textContent = "FEATURE PR CREATED — REVIEW REQUIRED";
        pendingFeatureProposal = null;
        return;
      }
      if (featureTrigger.test(message)) {
        const request = message.replace(/^(?:মিনহাজ[,: ]*)?(?:নতুন\s*ফিচার\s*(?:আপলোড|যোগ|এড)?|ফিচার\s*আপলোড|feature\s*upload)\s*[:：-]?\s*/i, "").trim() || message;
        let key = window.MinhajFeatureCoder?.getKey?.();
        if (!key) key = window.prompt("BOSS ACCESS KEY দিন (এটি এই সেশনের জন্যই থাকবে):") || "";
        if (!key) throw new Error("Access key দেওয়া হয়নি। Feature upload বাতিল।");
        const proposal = await window.MinhajFeatureCoder?.propose?.(request, key);
        if (!proposal) throw new Error("Feature proposal তৈরি হয়নি।");
        pendingFeatureProposal = proposal;
        log("MINHAJ FEATURE PROPOSAL: " + proposal.summary + " — ফাইল: " + proposal.files.map(f => f.path).join(", ") + ". পর্যালোচনা করে COMMANDER BOX-এ ‘অনুমোদন করো’ লিখলে GitHub PR তৈরি হবে।", "complete");
        if(status) status.textContent = "FEATURE PROPOSAL READY — TYPE অনুমোদন করো TO CREATE PR";
        return;
      }
      if (pcTrigger.test(message)) {
        const diagnosticPrompt = "BOSS-এর কম্পিউটার সমস্যা সমাধান করো। Windows/PC troubleshooting specialist হিসেবে ধাপে ধাপে diagnose করো। প্রথমে লক্ষণ ও সম্ভাব্য কারণ বোঝাও; নিরাপদ, সহজ পরীক্ষা দিয়ে শুরু করো; প্রতিটি ধাপের ফল কীভাবে বুঝবে বলো। কোনো command, registry edit, file deletion, driver removal বা system setting change ঝুঁকিপূর্ণ হলে আগে সতর্ক করো এবং স্পষ্ট অনুমতি ছাড়া তা চালাতে বলবে না। তুমি PC-র ভেতরের অবস্থা সরাসরি দেখতে বা নিজে পরিবর্তন করতে পারো না—তাই যাচাই না করে সমাধান হয়েছে বলবে না। সমস্যা: " + message;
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
