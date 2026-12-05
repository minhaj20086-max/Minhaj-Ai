(function () {
  if (window.MINHAJ_LEARNING) return;

  const Memory = window.MINHAJ_MEMORY;
  const SETTINGS_KEY = "minhaj_auto_memory_enabled_v1";

  if (!Memory) {
    console.error("MINHAJ Memory not loaded");
    return;
  }

  function isEnabled() {
    return localStorage.getItem(SETTINGS_KEY) !== "false";
  }

  function containsSensitiveInfo(message) {
    return /(password|passcode|পাসওয়ার্ড|পাসওয়ার্ড|গোপন কোড|otp|ওটিপি|api[ _-]?key|secret[ _-]?key|প্রাইভেট[ _-]?কি|কার্ড নম্বর|card number|cvv|cvc|ব্যাংক অ্যাকাউন্ট|bank account|জাতীয় পরিচয়পত্র|জাতীয় পরিচয়পত্র|নিদ|nid|পিন নম্বর|pin number)/i.test(message);
  }

  function learnFromConversation(userMessage, aiReply) {
    if (!userMessage || !isEnabled()) return false;

    const message = String(userMessage).trim();
    if (!message || message.length > 1200 || containsSensitiveInfo(message)) return false;

    const lower = message.toLowerCase();

    // Explicit requests are saved, unless they contain sensitive information.
    const rememberPattern = /(?:মনে রেখো|মনে রাখো|মনে রাখবে|remember this|remember that)\s*[:：-]?\s*/i;
    if (rememberPattern.test(message)) {
      const detail = message.replace(rememberPattern, "").trim();
      if (detail && detail.length <= 500) Memory.addMemory(detail, "user-requested");
    }

    // Learn useful facts the user directly shares about themselves.
    const personalPatterns = [
      /আমি\s+(?:একজন\s+)?(?:ছাত্র|ছাত্রী|শিক্ষার্থী|ডেভেলপার|প্রোগ্রামার|ব্যবসায়ী|ব্যবসায়ী|ফ্রিল্যান্সার|গেমার|ডিজাইনার)\b/i,
      /আমার\s+(?:লক্ষ্য|স্বপ্ন|পরিকল্পনা|শখ|আগ্রহ|পেশা|কাজ|প্রজেক্ট|প্রকল্প)\s*(?:হলো|হল|হচ্ছে|:)?/i,
      /আমি\s+(?:থাকি|বাস করি|পড়ি|পড়ি|কাজ করি|শিখছি|শিখতে চাই|তৈরি করছি|বানাচ্ছি)\b/i,
      /আমার\s+(?:নাম|ডাকনাম)\s*(?:হলো|হল|:)?/i,
      /আমি\s+(?:পছন্দ করি|ভালোবাসি|অপছন্দ করি|চাই|চাই না)\b/i,
      /আমার\s+(?:ভালো লাগে|খারাপ লাগে|পছন্দ|অপছন্দ)\b/i,
      /\b(?:i am|i'm|my name is|i live in|i study|i work as|i like|i love|i dislike|my goal is|my hobby is|i am learning)\b/i
    ];

    if (personalPatterns.some(pattern => pattern.test(message))) {
      const category = /(পছন্দ|ভালোবাসি|ভালো লাগে|অপছন্দ|i like|i love|i dislike)/i.test(message)
        ? "preference"
        : /(লক্ষ্য|স্বপ্ন|পরিকল্পনা|goal|hobby|শখ|আগ্রহ)/i.test(message)
          ? "goals-and-interests"
          : "about-user";
      Memory.addMemory(message.slice(0, 500), category);
    }

    // Keep preference statements even when phrased naturally.
    const preferenceWords = ["আমি পছন্দ করি", "আমার পছন্দ", "আমি চাই", "আমার ভালো লাগে", "আমি ভালোবাসি", "i prefer", "i like", "i love"];
    if (preferenceWords.some(word => lower.includes(word))) {
      Memory.addMemory(message.slice(0, 500), "preference");
    }

    // Save unfinished tasks for later follow-up.
    const taskWords = ["কাজ বাকি", "পরে করব", "শেষ করতে হবে", "অসমাপ্ত", "continue later", "i need to finish", "remind me to"];
    if (taskWords.some(word => lower.includes(word))) {
      Memory.saveTask(message.slice(0, 500), String(aiReply || "").slice(0, 1000), "unfinished");
    }

    return true;
  }

  window.MINHAJ_LEARNING = {
    learnFromConversation,
    isEnabled,
    setEnabled(value) {
      localStorage.setItem(SETTINGS_KEY, value ? "true" : "false");
      return isEnabled();
    },
    getMemoryContext() {
      return Memory.getContext();
    }
  };

  console.log("MINHAJ Automatic Learning Ready!");
})();
