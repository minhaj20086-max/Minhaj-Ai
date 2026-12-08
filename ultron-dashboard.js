/* ULTRON command surface for MINHAJ AI */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("minhajCommandForm"), input = $("userInput");
  const activity = $("commandActivity"), voice = $("voiceCommandBtn"), interrupt = $("interruptCommandBtn");
  let listening = false;
  let pendingFeatureProposal = null;
  let pendingPCDiagnosis = null;
  const featureTrigger = /(?:নতুন\s*ফিচার|ফিচার\s*আপলোড|ফিচার\s*যোগ|feature\s*upload|add\s+(?:a\s+)?feature|implement\s+feature)/i;
  const pcTrigger = /(?:কম্পিউটার|পিসি|pc|windows|ল্যাপটপ).*(?:সমস্যা|error|সমাধান|slow|ধীর|চালু হচ্ছে না)|(?:সমস্যা|error|slow|ধীর).*(?:কম্পিউটার|পিসি|pc|windows|ল্যাপটপ)|(?:ইন্টারনেট|নেটওয়ার্ক|ওয়াই.?ফাই|dns|internet|network|wifi).*(?:সমস্যা|চলছে না|কাজ করছে না|error|slow|disconnect)|(?:সমস্যা|চলছে না|কাজ করছে না|error|slow|disconnect).*(?:ইন্টারনেট|নেটওয়ার্ক|ওয়াই.?ফাই|dns|internet|network|wifi)/i;
  const approvalTrigger = /^(?:ok|okay|ঠিক\s*আছে|অনুমোদন(?:\s*করো)?|approve(?:\s*it)?|হ্যাঁ\s*অনুমোদন)$/i;
  const repairTrigger = /^(?:সমাধান\\s*করো|ঠিক\\s*করো|মেরামত\\s*করো|নিজে\\s*সমাধান\\s*করো|fix\\s*it|repair\\s*it)$/i;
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
        const request = message.replace(/^(?:মিনহাজ[,: ]*)?(?:নতুন\s*ফিচার\s*(?:আপলোড|যোগ|এড)?\s*(?:করো|করুন)?|ফিচার\s*আপলোড\s*(?:করো|করুন)?|feature\s*upload)\s*[:：-]?\s*/i, "").trim() || message;
        const proposal = await window.MinhajFeatureCoder?.propose?.(request);
        if (!proposal) throw new Error("Feature proposal তৈরি হয়নি।");
        pendingFeatureProposal = proposal;
        log("MINHAJ FEATURE PROPOSAL: " + proposal.summary + " — ফাইল: " + proposal.files.map(f => f.path).join(", ") + ". GitHub-এ PR তৈরি করতে COMMANDER BOX-এ OK লিখুন।", "complete");
        if(status) status.textContent = "FEATURE PROPOSAL READY — TYPE OK TO CREATE PR";
        return;
      }
      if (repairTrigger.test(message) && pendingPCDiagnosis) {
        const networkIssue = /internet|network|wifi|wi-?fi|dns|ইন্টারনেট|নেটওয়ার্ক|ওয়াই.?ফাই/i.test(pendingPCDiagnosis.message);
        if (!networkIssue) throw new Error("এই সমস্যার জন্য নিরাপদ স্বয়ংক্রিয় repair নির্ধারিত নেই। রিপোর্টটি দেখুন; নির্দিষ্ট সমাধান চাইলে সমস্যাটি জানান।");
        const result = await window.MyraDesktop?.repairPC?.("flush-dns");
        if (!result) throw new Error("Windows EXE-এর Local PC Repair সুবিধা পাওয়া যায়নি।");
        log("MINHAJ: " + result.message, result.ok ? "complete" : "error");
        if (result.output) log(result.output, "work");
        if(status) status.textContent = result.ok ? "SAFE REPAIR COMPLETED" : "REPAIR CANCELLED";
        if(result.ok) pendingPCDiagnosis = null;
        return;
      }
      if (pcTrigger.test(message)) {
        let localReport = null;
        if (window.MyraDesktop?.diagnosePC) {
          const diagnostic = await window.MyraDesktop.diagnosePC();
          if (diagnostic?.ok) { localReport = diagnostic.report; pendingPCDiagnosis = { message, report: localReport }; }
          else log("MINHAJ PC CHECK: " + (diagnostic?.message || "Local diagnostics unavailable"), "error");
        }
        const diagnosticPrompt = "তুমি MINHAJ AI Windows troubleshooting specialist। BOSS-এর সমস্যাটি বিশ্লেষণ করো। নিচে Windows EXE থেকে পাওয়া বাস্তব diagnostics থাকলে সেগুলো ব্যবহার করো; না থাকলে সরাসরি PC দেখতে পারছ না বলে জানাও। লক্ষণ ও রিপোর্ট মিলিয়ে সম্ভাব্য কারণ, নিরাপদ পরবর্তী পরীক্ষা, এবং সমাধান ব্যাখ্যা করো। কোনো system change, registry edit, file deletion, driver removal বা command চালানোর আগে BOSS-এর অনুমতি চাইবে। এই EXE-তে আপাতত কেবল DNS cache flush অনুমোদিত নিরাপদ repair; অন্য পরিবর্তন নিজে করবে না। সমস্যা: " + message + "\\nWindows diagnostics: " + JSON.stringify(localReport || { available: false });
        const reply = await window.MinhajAIMain?.answerUser?.(diagnosticPrompt);
        if (!reply) throw new Error("AI troubleshooting উত্তর পাওয়া যায়নি।");
        log("MINHAJ: " + reply, "complete");
        if(status) status.textContent = pendingPCDiagnosis ? "LOCAL PC DIAGNOSTICS COMPLETE" : "PC DIAGNOSIS READY — FOLLOW SAFE STEPS";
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
