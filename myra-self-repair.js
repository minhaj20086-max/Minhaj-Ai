/* MYRA self-diagnostics and safe recovery. Never edits source files or voice settings. */
(() => {
  "use strict";
  if (window.MyraSelfRepair) return;
  let lastBackend = null;
  window.addEventListener("minhaj-backend-health", event => {
    lastBackend = event.detail || null;
  });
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
    const voice = window.MinhajElevenLabs;
    const voiceConfigured = !!String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
    return [
      { name: "ইন্টারনেট", ok: navigator.onLine, detail: navigator.onLine ? "ডিভাইস অনলাইন" : "ডিভাইস অফলাইন" },
      checkStorage(),
      { name: "Web Worker", ok: typeof Worker === "function", detail: typeof Worker === "function" ? "Python worker চালানো সম্ভব" : "এই পরিবেশে Worker নেই" },
      { name: "Python ইঞ্জিন", ok: !!window.MyraPython, detail: window.MyraPython ? "ইঞ্জিন API পাওয়া গেছে; বাস্তব রান আলাদা করে পরীক্ষা করতে হবে" : "Python engine script পাওয়া যায়নি" },
      { name: "AI সার্ভার", ok: lastBackend?.ok === true, detail: lastBackend ? (lastBackend.ok ? "সার্ভার স্বাস্থ্য পরীক্ষা সফল" : "সার্ভার সমস্যা: " + (lastBackend.error || "সংযোগ ব্যর্থ")) : "এখনো সার্ভারের স্বাস্থ্য-ফল পাওয়া যায়নি" },
      { name: "MYRA কণ্ঠ", ok: !!voice && voiceConfigured, detail: voice && voiceConfigured ? "কণ্ঠ API ও সার্ভার ঠিকানা আছে; অডিও পরীক্ষা করা হয়নি" : "কণ্ঠ API বা সার্ভার ঠিকানা পাওয়া যায়নি; কণ্ঠের সেটিংস বদলানো হয়নি" }
    ];
  }
  async function repairSafe() {
    const actions = [];
    if (window.MyraPython) {
      try {
        window.MyraPython.stop();
        actions.push("Python worker রিসেট করা হয়েছে");
      } catch (error) {
        actions.push("Python রিসেট হয়নি: " + String(error.message || error));
      }
    } else {
      actions.push("Python engine পাওয়া যায়নি; শুধু রিসেট করে ঠিক করা সম্ভব নয়");
    }
    if (navigator.onLine && window.MinhajConnectionHealth?.check) {
      try {
        await window.MinhajConnectionHealth.check();
        actions.push("AI সার্ভারের স্বাস্থ্য পরীক্ষা আবার চালানো হয়েছে");
      } catch (error) {
        actions.push("সার্ভার পুনরায় পরীক্ষা ব্যর্থ: " + String(error.message || error));
      }
    } else {
      actions.push("ইন্টারনেট নেই অথবা সার্ভার health-check ব্যবস্থা নেই; সার্ভার পরিবর্তন করা হয়নি");
    }
    actions.push("কণ্ঠ, API key, ফাইল ও সিস্টেম সেটিংস অপরিবর্তিত রাখা হয়েছে");
    return { actions, results: diagnose() };
  }
  async function testPython() {
    if (!window.MyraPython) throw new Error("Python engine পাওয়া যায়নি");
    const result = await window.MyraPython.run('print("MYRA_SELF_TEST_OK")');
    if (!result?.ok || !(result.stdout || []).some(line => String(line).includes("MYRA_SELF_TEST_OK"))) {
      throw new Error(result?.error || "Python self-test-এর প্রত্যাশিত ফল পাওয়া যায়নি");
    }
    return true;
  }
  window.MyraSelfRepair = Object.freeze({ diagnose, repairSafe, testPython });
})();
