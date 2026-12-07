/* ULTRON command surface for MINHAJ AI */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("minhajCommandForm"), input = $("userInput");
  const activity = $("commandActivity"), voice = $("voiceCommandBtn"), interrupt = $("interruptCommandBtn");
  let listening = false;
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
