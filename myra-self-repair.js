/* MYRA self-diagnostics and safe recovery.
 * Checks loaded modules, browser capabilities, backend and runtime errors.
 * Never edits source files, API keys, permissions, voice settings or user data.
 */
(() => {
  "use strict";
  if (window.MyraSelfRepair) return;
  let lastBackend = null;
  let lastReport = null;
  let lastRepair = null;
  let lastRepairAt = 0;
  let repairAttempts = 0;
  const runtimeErrors = [];
  const rememberError = (kind, message) => {
    runtimeErrors.push({ kind, message: String(message || "Unknown error").slice(0, 500), at: new Date().toISOString() });
    if (runtimeErrors.length > 20) runtimeErrors.shift();
    window.dispatchEvent(new CustomEvent("myra-diagnostic-issue", { detail: runtimeErrors[runtimeErrors.length - 1] }));
  };
  window.addEventListener("error", event => {
    if (event?.message) rememberError("JavaScript", event.message);
    else if (event?.target && (event.target.src || event.target.href)) rememberError("Asset load", event.target.src || event.target.href);
  }, true);
  window.addEventListener("unhandledrejection", event => {
    rememberError("Promise", event.reason?.message || event.reason || "Unhandled promise rejection");
  });
  window.addEventListener("minhaj-backend-health", event => {
    lastBackend = event.detail || null;
    // Refresh the visible diagnostic report as soon as the asynchronous backend check finishes.
    // This prevents startup timing from leaving a permanent "health result not received" warning.
    if (lastReport) {
      try { diagnose(); } catch (error) { rememberError("Backend health refresh", error.message || error); }
    }
  });
  const scriptLoaded = name => Array.from(document.scripts).some(script => (script.src || "").includes(name));
  const checkStorage = () => {
    const key = "__myra_selfcheck__";
    try {
      localStorage.setItem(key, "ok");
      const ok = localStorage.getItem(key) === "ok";
      localStorage.removeItem(key);
      return { name: "ডিভাইস স্টোরেজ", ok, detail: ok ? "পড়া ও লেখা যাচ্ছে" : "স্টোরেজ যাচাই ব্যর্থ" };
    } catch (error) {
      try { localStorage.removeItem(key); } catch (_) {}
      return { name: "ডিভাইস স্টোরেজ", ok: false, detail: String(error.message || error) };
    }
  };
  function diagnose() {
    const voiceConfigured = !!(window.MyraMithiTiny?.getStatus && String(window.MINHAJ_AI_MITHI_TTS_ENDPOINT || "").trim() && String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim());
    const results = [
      { name: "ইন্টারনেট", ok: navigator.onLine, detail: navigator.onLine ? "ডিভাইস অনলাইন" : "ডিভাইস অফলাইন" },
      checkStorage(),
      { name: "AI Chat Bridge", ok: !!window.MinhajAIChat?.ask, detail: window.MinhajAIChat?.ask ? "AI কথোপকথন মডিউল চালু" : "AI Chat Bridge পাওয়া যায়নি" },
      { name: "MYRA Memory", ok: !!window.MyraMemory, detail: window.MyraMemory ? "মেমোরি মডিউল চালু" : "মেমোরি মডিউল পাওয়া যায়নি" },
      { name: "MYRA Settings", ok: !!window.MyraSettings, detail: window.MyraSettings ? "সেটিংস মডিউল চালু" : "সেটিংস মডিউল পাওয়া যায়নি" },
      { name: "Python ইঞ্জিন", ok: !!window.MyraPython, detail: window.MyraPython ? "ইঞ্জিন API পাওয়া গেছে; বাস্তব রান আলাদা করে পরীক্ষা করতে হবে" : "Python engine script পাওয়া যায়নি" },
      { name: "কার্টুন টিম", ok: !!window.MyraCartoonTeam || !!window.MinhaJCartoonTeam || scriptLoaded("cartoon-team.js"), detail: "কার্টুন টিম স্ক্রিপ্ট/API উপস্থিতি পরীক্ষা" },
      { name: "AI সার্ভার", ok: lastBackend?.ok === true, detail: lastBackend ? (lastBackend.ok ? "সার্ভার স্বাস্থ্য পরীক্ষা সফল" : "সার্ভার সমস্যা: " + (lastBackend.error || "সংযোগ ব্যর্থ")) : "এখনো সার্ভারের স্বাস্থ্য-ফল পাওয়া যায়নি" },
      { name: "MYRA কণ্ঠ", ok: !!window.MyraMithiTiny?.speak && voiceConfigured, detail: window.MyraMithiTiny?.speak && voiceConfigured ? "Mithi Tiny API ও সার্ভার ঠিকানা পাওয়া গেছে; অডিও পরীক্ষা আলাদা করে করতে হবে" : "Mithi Tiny API বা সার্ভার ঠিকানা পাওয়া যায়নি; কণ্ঠের সেটিংস বদলানো হয়নি" },
      { name: "Web Worker", ok: typeof Worker === "function", detail: typeof Worker === "function" ? "Worker সমর্থিত" : "এই পরিবেশে Worker নেই" },
      { name: "Voice Recognition", ok: !!(window.SpeechRecognition || window.webkitSpeechRecognition || window.Capacitor?.Plugins?.MyraCommander?.recognizeOnce), detail: "ডিভাইসের voice recognition API পরীক্ষা" },
      { name: "Voice Output", ok: !!window.MyraMithiTiny?.speak || ("speechSynthesis" in window), detail: "Mithi Tiny বা ডিভাইসের কণ্ঠ চালানোর API উপস্থিতি পরীক্ষা" },
      { name: "MYRA MONITOR Screen", ok: !!document.getElementById("myraMonitorScreen"), detail: document.getElementById("myraMonitorScreen") ? "লাইভ মনিটর স্ক্রিন DOM-এ পাওয়া গেছে" : "myraMonitorScreen element পাওয়া যায়নি" },
      { name: "Mind & Heart Monitor", ok: !!window.MyraMindHeartMonitor?.show, detail: window.MyraMindHeartMonitor?.show ? "Brain/Heart live view API প্রস্তুত" : "Mind & Heart monitor API পাওয়া যায়নি" },
      { name: "Agent Hub", ok: !!window.MyraAgentHub?.classify && !!window.MyraAgentHub?.execute, detail: window.MyraAgentHub?.classify ? "Specialist routing API প্রস্তুত" : "Agent Hub API পাওয়া যায়নি" },
      { name: "GitHub Uploader", ok: !!window.MyraGitHubUploader?.open, detail: window.MyraGitHubUploader?.open ? "অনুমতিনির্ভর GitHub uploader প্রস্তুত" : "GitHub uploader API পাওয়া যায়নি" },
      { name: "MYRA Command Bridge", ok: !!window.MinhajAIMain?.sendMessage, detail: window.MinhajAIMain?.sendMessage ? "Monitor থেকে chat/task পাঠানোর bridge প্রস্তুত" : "Main sendMessage bridge পাওয়া যায়নি" },
      { name: "Monitor Control", ok: !!window.MyraMonitorControl?.handleCommand, detail: window.MyraMonitorControl?.handleCommand ? "Monitor power/media command API প্রস্তুত" : "Monitor control API পাওয়া যায়নি" }
    ];
    results.push({
      name: "সাম্প্রতিক JavaScript সমস্যা",
      ok: runtimeErrors.length === 0,
      detail: runtimeErrors.length ? runtimeErrors.slice(-5).map(x => x.kind + ": " + x.message).join(" | ") : "এই সেশনে ধরা পড়া কোনো runtime error নেই"
    });
    lastReport = {
      checkedAt: new Date().toISOString(),
      ready: results.filter(x => x.ok).length,
      total: results.length,
      overall: results.every(x => x.ok) ? "healthy" : "needs_attention",
      results,
      recentErrors: runtimeErrors.slice(-10)
    };
    window.dispatchEvent(new CustomEvent("myra-self-diagnostic-complete", { detail: lastReport }));
    return results;
  }
  async function repairSafe(options = {}) {
    const actions = [];
    const automatic = options.automatic === true;
    const before = diagnose();
    const python = before.find(item => item.name === "Python ইঞ্জিন");
    if (python?.ok && window.MyraPython?.run) {
      try {
        await testPython();
        actions.push("Python self-test সফল; রিসেটের প্রয়োজন হয়নি");
      } catch (firstError) {
        try {
          if (typeof window.MyraPython.stop === "function") window.MyraPython.stop();
          actions.push("Python worker নিরাপদে রিসেট করা হয়েছে");
          await testPython();
          actions.push("Python পুনরায় পরীক্ষা সফল");
        } catch (retryError) {
          actions.push("Python সমস্যা রয়ে গেছে: " + String(retryError.message || retryError));
        }
      }
    } else actions.push("Python ইঞ্জিন অনুপস্থিত; স্বয়ংক্রিয়ভাবে ইনস্টল/পরিবর্তন করা হয়নি");
    if (navigator.onLine && window.MinhajConnectionHealth?.check) {
      // Retry transient network/provider failures automatically with bounded backoff.
      let healthy = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await window.MinhajConnectionHealth.check();
          healthy = window.MyraSelfRepair ? diagnose().some(x => x.name === "AI সার্ভার" && x.ok) : false;
          if (healthy) break;
        } catch (error) {
          actions.push("AI সার্ভার retry " + attempt + ": " + String(error.message || error).slice(0, 160));
        }
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 2500));
      }
      actions.push(healthy ? "AI সার্ভার পুনরায় সংযোগ সফল" : "AI সার্ভার এখনো অনুপলব্ধ; স্বয়ংক্রিয় retry চালু থাকবে");
    } else actions.push("ইন্টারনেট নেই অথবা health-check ব্যবস্থা নেই; সংযোগ ফিরলে নিজে আবার চেষ্টা হবে");
    const voiceHealthUrl = String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim();
    if (navigator.onLine && voiceHealthUrl) {
      try {
        const response = await fetch(voiceHealthUrl, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(12000) });
        actions.push("Mithi voice health-check: " + (response.ok ? "সফল" : "HTTP " + response.status));
      } catch (error) {
        actions.push("Mithi voice service এখনো সাড়া দিচ্ছে না: " + String(error.message || error));
      }
    } else actions.push("Mithi voice health endpoint নেই অথবা ডিভাইস অফলাইন");
    actions.push("কণ্ঠের মডেল, API key, সোর্স ফাইল, অনুমতি ও ব্যক্তিগত সেটিংস অপরিবর্তিত রাখা হয়েছে");
    const results = diagnose();
    const report = { automatic, reason: options.reason || "manual", checkedAt: new Date().toISOString(), actions, results, unresolved: results.filter(item => !item.ok).map(item => item.name) };
    lastRepair = report;
    window.dispatchEvent(new CustomEvent("myra-safe-repair-complete", { detail: report }));
    return report;
  }
  async function testPython() {
    if (!window.MyraPython) throw new Error("Python engine পাওয়া যায়নি");
    const result = await window.MyraPython.run('print("MYRA_SELF_TEST_OK")');
    if (!result?.ok || !(result.stdout || []).some(line => String(line).includes("MYRA_SELF_TEST_OK"))) {
      throw new Error(result?.error || "Python self-test-এর প্রত্যাশিত ফল পাওয়া যায়নি");
    }
    return true;
  }
  function startAutoDiagnostics() {
    if (window.__myraAutoDiagnosticsStarted) return;
    window.__myraAutoDiagnosticsStarted = true;
    let failureStreak = 0;
    let lastAttemptAt = 0;
    const run = () => {
      try { return diagnose(); }
      catch (error) { rememberError("Diagnostics", error.message || error); return []; }
    };
    const recover = async reason => {
      if (!navigator.onLine || window.__myraAutoRepairRunning || Date.now() - lastAttemptAt < 60000) return;
      const results = run();
      const recoverable = results.filter(item =>
        !item.ok && /AI সার্ভার|Python ইঞ্জিন|MYRA কণ্ঠ|Web Worker|সাম্প্রতিক JavaScript সমস্যা/.test(item.name)
      );
      if (!recoverable.length) { failureStreak = 0; return; }
      // Continue periodic recovery instead of permanently stopping after a few failures.
      // Back off after repeated failures to avoid hammering an unavailable free service.
      failureStreak = Math.min(failureStreak + 1, 6);
      const cooldown = Math.min(5 * 60 * 1000, 60000 * Math.pow(2, Math.max(0, failureStreak - 1)));
      if (Date.now() - lastAttemptAt < cooldown) return;
      window.__myraAutoRepairRunning = true;
      lastAttemptAt = Date.now();
      lastRepairAt = lastAttemptAt;
      repairAttempts += 1;
      try {
        const report = await repairSafe({ automatic: true, reason });
        const fresh = run();
        const unresolved = fresh.filter(item => !item.ok && /AI সার্ভার|Python ইঞ্জিন|MYRA কণ্ঠ|Web Worker|সাম্প্রতিক JavaScript সমস্যা/.test(item.name));
        if (!unresolved.length) failureStreak = 0;
        window.dispatchEvent(new CustomEvent("myra-self-management-status", {
          detail: {
            state: unresolved.length ? "retrying" : "recovered",
            attempt: repairAttempts,
            automatic: true,
            asksUser: false,
            report: { ...report, unresolved: unresolved.map(item => item.name) },
            message: unresolved.length
              ? "সমস্যা শনাক্ত হয়েছে। MYRA নিজে নিরাপদ recovery ও retry চালিয়ে যাবে; ব্যবহারকারীকে প্রশ্ন করা হবে না।"
              : "স্বয়ংক্রিয় recovery সফল।"
          }
        }));
      } catch (error) {
        rememberError("Autonomous recovery", error.message || error);
      } finally {
        window.__myraAutoRepairRunning = false;
      }
    };
    const startup = () => { run(); setTimeout(() => recover("startup"), 5000); };
    if (document.readyState === "complete") setTimeout(startup, 2500);
    else window.addEventListener("load", () => setTimeout(startup, 2500), { once: true });

    // Frequent lightweight checks; recovery itself is rate-limited and backs off.
    window.setInterval(() => { run(); recover("scheduled"); }, 60000);
    window.addEventListener("online", () => { run(); setTimeout(() => recover("internet-restored"), 1500); });
    window.addEventListener("offline", () => {
      window.dispatchEvent(new CustomEvent("myra-self-management-status", {
        detail: { state: "offline", automatic: true, asksUser: false, message: "ইন্টারনেট ফিরলে MYRA নিজে পুনরায় সংযোগের চেষ্টা করবে।" }
      }));
      run();
    });
  }
  window.MyraSelfRepair = Object.freeze({
    diagnose, repairSafe, testPython,
    getLastReport: () => lastReport ? JSON.parse(JSON.stringify(lastReport)) : null,
    getRecentErrors: () => runtimeErrors.slice(),
    getLastRepair: () => lastRepair ? JSON.parse(JSON.stringify(lastRepair)) : null,
    getStatus: () => ({ running: !!window.__myraAutoRepairRunning, attempts: repairAttempts, lastRepairAt: lastRepairAt || null, lastReport: lastReport ? JSON.parse(JSON.stringify(lastReport)) : null, lastRepair: lastRepair ? JSON.parse(JSON.stringify(lastRepair)) : null }),
    startAutoDiagnostics
  });
  startAutoDiagnostics();
  console.info("MYRA automatic self-diagnostics ready.");
})();
