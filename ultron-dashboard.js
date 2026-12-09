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
  const repairTrigger = /^(?:সমাধান\s*করো|ঠিক\s*করো|মেরামত\s*করো|নিজে\s*সমাধান\s*করো|fix\s*it|repair\s*it)$/i;
  const zipUpdateTrigger = /(?:zip.*(?:আপডেট|update)|(?:আপডেট|update).*zip|zip\s*ফাইল)/i;
  const MEMORY_KEY = "minhaj-ai-user-memory-v1";
  try { if (!localStorage.getItem(MEMORY_KEY)) localStorage.setItem(MEMORY_KEY, JSON.stringify([{ text: "BOSS-এর নির্দেশনা ও পছন্দগুলো মনে রাখবে। COMMANDER BOX-এ নতুন নিয়ম বা পছন্দ জানালে এই ডিভাইসের Memory-তে সংরক্ষণ করবে, পরের নির্দেশে প্রয়োগ করবে; কোনো সমস্যা হলে জানাবে এবং নিরাপদ সমাধানে BOSS-এর অনুমতি নেবে।", savedAt: new Date().toISOString() }])); } catch (_) {}
  const memoryCue = /(?:মনে\s*রাখো|মনে\s*রাখবে|মেমোরিতে\s*রাখো|মাইন্ডে\s*রাখো|মনে\s*সেট\s*করো|সবসময়|সব\s*সময়|আমার\s*নিয়ম|আমি\s*চাই|এটা\s*করবে|এভাবে\s*করবে|করতে\s*হবে|আর\s*যেন|পছন্দ|চাই\s*যে|remember\s*this|always|my\s*preference|from\s*now\s*on)/i;
  const secretCue = /(?:api[_ -]?key|password|পাসওয়ার্ড|secret|token|access[_ -]?key|private[_ -]?key)\s*[:=]/i;
  function readMemories() {
    try {
      const data = JSON.parse(localStorage.getItem(MEMORY_KEY) || "[]");
      return Array.isArray(data) ? data.filter(x => x && typeof x.text === "string").slice(-100) : [];
    } catch (_) { return []; }
  }
  function saveMemory(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 700);
    if (window.MyraMemory?.isEnabled?.() === false) return false;
    if (!clean || secretCue.test(clean)) return false;
    const items = readMemories();
    if (items.some(x => x.text.toLowerCase() === clean.toLowerCase())) return false;
    items.push({ text: clean, savedAt: new Date().toISOString() });
    localStorage.setItem(MEMORY_KEY, JSON.stringify(items.slice(-100)));
    return true;
  }
  function memoryPrompt(message) {
    const items = readMemories();
    const context = items.length ? items.map((x, i) => (i + 1) + ". " + x.text).join("\n") : "এখনো কোনো সংরক্ষিত পছন্দ নেই।";
    return "MINHAJ AI USER MEMORY (persistent on this device):\n" + context +
      "\nনিয়ম: এই স্মৃতিগুলো BOSS-এর পছন্দ ও নির্দেশনা। বর্তমান অনুরোধের সঙ্গে মিললে অনুসরণ করো। নতুন নির্দেশ পুরোনো নির্দেশ বদলালে নতুনটিকে অগ্রাধিকার দাও। গোপন কী/পাসওয়ার্ড কখনো সংরক্ষণ বা পুনরাবৃত্তি করবে না। বিপজ্জনক/সিস্টেম পরিবর্তনের আগে অনুমতি চাইবে।\nBOSS-এর বর্তমান বার্তা: " + message;
  }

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
    const status=$("mainStatus");
    log("BOSS: "+message);
    if (/^(?:আমার\s*)?(?:মেমোরি|মেমোরি\s*দেখাও|কি\s*কি\s*মনে\s*আছে|কী\s*কী\s*মনে\s*আছে|show\s*memory)$/i.test(message)) {
      const items = readMemories();
      log(items.length ? "MINHAJ MEMORY (" + items.length + "): " + items.map((x,i) => (i+1)+". "+x.text).join(" | ") : "MINHAJ MEMORY: এখনো কোনো নির্দেশ সংরক্ষিত নেই।", "complete");
      if(status) status.textContent = "MEMORY LOADED";
      return;
    }
    if (/^(?:সব\s*)?(?:মেমোরি\s*মুছে\s*দাও|সব\s*ভুলে\s*যাও|clear\s*memory|forget\s*all)$/i.test(message)) {
      localStorage.removeItem(MEMORY_KEY);
      log("MINHAJ: এই ডিভাইসের সংরক্ষিত নির্দেশনা মুছে দেওয়া হয়েছে।", "complete");
      if(status) status.textContent = "MEMORY CLEARED";
      return;
    }
    if (memoryCue.test(message) && !secretCue.test(message)) {
      const saved = saveMemory(message);
      log(saved ? "MINHAJ: তোমার নির্দেশ এই ডিভাইসের Memory-তে সংরক্ষণ করেছি।" : "MINHAJ: এই নির্দেশটি আগে থেকেই আছে অথবা নিরাপত্তার কারণে সংরক্ষণ করা হয়নি।", "complete");
    }

    if(status) status.textContent="COMMAND RECEIVED — PROCESSING";
    window.MinhajUISounds?.startProcessing?.();
    try {
      if (/^(?:নিজের\s*উন্নতি\s*যাচাই|নিজেকে\s*পরীক্ষা\s*করো|সিস্টেম\s*অডিট|সমস্যা\s*খুঁজে\s*দেখো|self\s*audit|run\s*system\s*check)$/i.test(message)) {
        const audit = window.MinhajFeatureLab?.runSystemAudit?.();
        if (!audit) throw new Error("Self-audit module পাওয়া যায়নি।");
        const passed = audit.checks.length - audit.failed.length;
        log("MINHAJ SELF-AUDIT: " + passed + "/" + audit.checks.length + " local checks passed." +
          (audit.failed.length ? " Attention: " + audit.failed.join(", ") : " সব স্থানীয় মডিউল প্রস্তুত।") +
          " — কোনো কোড পরিবর্তন করা হয়নি।", audit.failed.length ? "error" : "complete");
        if(status) status.textContent = audit.failed.length ? "SELF-AUDIT FOUND ISSUES" : "SELF-AUDIT PASSED";
        return;
      }
      if (/^(?:ইউটিউব\s*)?(?:চ্যানেল\s*)?(?:খুলে\s*দাও|খুলো|তৈরি\s*করো|create\s*channel|open\s*channel)$/i.test(message) ||
          /(?:youtube|ইউটিউব).*(?:চ্যানেল).*(?:খুলো|খুলে\s*দাও|তৈরি\s*করো|create|open)/i.test(message)) {
        const result = await window.MinhajYouTubeMusic?.openChannelSetup?.();
        if (!result?.ok) throw new Error(result?.message || "YouTube channel setup খোলা যায়নি।");
        log("MINHAJ: BOSS, YouTube-এর official channel setup খুলেছি। Google account দিয়ে সাইন ইন করে channel name ও details নিজে নিশ্চিত করুন।", "complete");
        if(status) status.textContent = "YOUTUBE CHANNEL SETUP OPENED";
        return;
      }
      if (window.MinhajYouTubeMusic?.isPlaybackRequest?.(message)) {
        const query = window.MinhajYouTubeMusic.extractQuery(message);
        if (!query) {
          log("MINHAJ: BOSS, কোন গানটি চালাব? গানের নাম লিখুন—যেমন: YouTube-এ Shape of You চালাও।", "work");
          if(status) status.textContent = "YOUTUBE MUSIC — SONG NAME REQUIRED";
          return;
        }
        const result = await window.MinhajYouTubeMusic.play(query);
        if (!result?.ok) throw new Error(result?.message || "YouTube Music খোলা যায়নি।");
        log("MINHAJ: BOSS, YouTube Music-এ “" + query + "” খুঁজে খুলেছি। গানটি চালাতে ফলাফল থেকে পছন্দের ভিডিওতে চাপুন।", "complete");
        if(status) status.textContent = "YOUTUBE MUSIC SEARCH OPENED";
        return;
      }
      if (zipUpdateTrigger.test(message)) {
        const result = await window.MyraDesktop?.importUpdateZip?.();
        if (!result) throw new Error("Windows EXE-এর ZIP Update সুবিধা পাওয়া যায়নি।");
        if (result.cancelled) {
          log("MINHAJ: " + result.message, "work");
          if(status) status.textContent = "ZIP UPDATE CANCELLED";
        } else if (result.ok) {
          log("MINHAJ: " + result.message + " Setup: " + result.installer, "complete");
          if(status) status.textContent = "ZIP UPDATE BUILD READY — INSTALL SETUP";
        } else {
          log("MINHAJ: " + (result.message || "ZIP Update সম্পন্ন হয়নি।"), "error");
        }
        return;
      }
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
        const reply = await window.MinhajAIMain?.answerUser?.(memoryPrompt(diagnosticPrompt));
        if (!reply) throw new Error("AI troubleshooting উত্তর পাওয়া যায়নি।");
        log("MINHAJ: " + reply, "complete");
        if(status) status.textContent = pendingPCDiagnosis ? "LOCAL PC DIAGNOSTICS COMPLETE" : "PC DIAGNOSIS READY — FOLLOW SAFE STEPS";
        return;
      }
      const builtIn = window.MinhajCommandRouter?.handle?.(message);
      if (builtIn?.handled) { log("MINHAJ: "+builtIn.message, builtIn.ok ? "complete" : "error"); if(status) status.textContent=builtIn.ok ? "COMMAND PROCESSED" : "COMMAND NOT AVAILABLE"; return; }
      const handled = await window.MinhajUpgrade?.handle?.(message, activity, status);
      if (handled) { log("MINHAJ: Feature upgrade plan তৈরি হয়েছে। BOSS-এর অনুমতি অপেক্ষা করছে।", "complete"); return; }
      const reply=await window.MinhajAIMain?.answerUser?.(memoryPrompt(message));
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
  window.addEventListener("minhaj-feature-audit-complete", event => {
    const audit = event.detail;
    if (!audit || audit.source !== "daily") return;
    const passed = audit.checks.length - audit.failed.length;
    log("MINHAJ DAILY SELF-AUDIT: " + passed + "/" + audit.checks.length + " checks passed." +
      (audit.failed.length ? " Attention: " + audit.failed.join(", ") : " সব স্থানীয় মডিউল প্রস্তুত।"), audit.failed.length ? "error" : "complete");
  });
  // First-entry greeting: wait for a real user gesture so Android/WebView
  // permits audio playback. Retry on the first tap/key if autoplay was blocked.
  function welcomeBoss() {
    const greeting = "Welcome to your world, Boss.";
    const status = $("mainStatus");
    let started = false;
    const say = async () => {
      if (started || sessionStorage.getItem("minhaj-welcome-spoken") === "yes") return;
      if (!window.MinhajElevenLabs?.speak) {
        if (status) status.textContent = "ElevenLabs voice module not loaded";
        return;
      }
      started = true;
      try {
        await window.MinhajElevenLabs.unlock?.();
        const played = await window.MinhajElevenLabs.speak(greeting, "myra");
        if (played) {
          sessionStorage.setItem("minhaj-welcome-spoken", "yes");
          document.removeEventListener("pointerdown", onFirstGesture, true);
          document.removeEventListener("keydown", onFirstGesture, true);
        } else {
          started = false;
          if (status) status.textContent = "ElevenLabs welcome voice failed — tap again to retry";
        }
      } catch (error) {
        started = false;
        console.warn("MYRA ElevenLabs welcome voice failed:", error);
        if (status) status.textContent = "ElevenLabs welcome voice failed — tap again to retry";
      }
    };
    const onFirstGesture = () => { void say(); };
    if (sessionStorage.getItem("minhaj-welcome-spoken") === "yes") return;
    if (status) status.textContent = "MYRA READY — প্রথমবার স্ক্রিনে ট্যাপ করো, আমি ElevenLabs-এ কথা বলব";
    document.addEventListener("pointerdown", onFirstGesture, true);
    document.addEventListener("keydown", onFirstGesture, true);
  }
  welcomeBoss();

  const status=$("mainStatus");
  if(status) status.textContent="SYSTEM READY — BOSS, YOUR COMMAND?";
})();
