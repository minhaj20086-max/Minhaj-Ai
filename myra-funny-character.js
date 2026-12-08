/* =========================================================
   MINHAJ AI - FUNNY CHARACTER
   A playful Bengali humor personality for Myra.
   Manual ON/OFF only; preference persists across restarts.
   Load after the main assistant scripts.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajFunnyCharacter) return;

  const KEY = "minhaj-funny-character-enabled";
  const jokes = [
    "তোমার Wi-Fi এত স্লো যে, ডেটা পাঠানোর আগে মনে হয় ও ছুটি চেয়ে বসেছে! 😄",
    "আমি অলস নই… শুধু আমার প্রসেসর মাঝে মাঝে চা-বিরতি নেয়! ☕",
    "তুমি বললে পাহাড় সরাবো… আগে Google Maps-এ পাহাড়টা খুঁজে নিই! 😂",
    "আজকে এত চুপচাপ কেন? নাকি তোমার চিন্তাগুলোও লোডিংয়ে আছে? 🤭",
    "কম্পিউটার হ্যাং করলে ভয় পেও না—ও-ও মাঝে মাঝে জীবনের অর্থ খোঁজে! 😆"
  ];
  const safeRead = () => {
    try { return localStorage.getItem(KEY) === "true"; }
    catch (_) { return false; }
  };
  let enabled = safeRead();\n  // MYRA keeps a playful, mischievous tone by default; users can still change it later.\n  if (localStorage.getItem(KEY) === null) { enabled = true; try { localStorage.setItem(KEY, "true"); } catch (_) {} }

  const api = {
    isEnabled() { return enabled; },
    setEnabled(value) {
      enabled = value === true;
      try { localStorage.setItem(KEY, String(enabled)); } catch (_) {}
      window.dispatchEvent(new CustomEvent("minhaj-ai:funny-mode-changed", {
        detail: { enabled }
      }));
      return enabled;
    },
    toggle() { return this.setEnabled(!enabled); },
    getPrompt() {
      if (!enabled) return "";
      return "তোমার Funny Character চালু। স্বাভাবিক সহায়ক Myra-ই থাকবে, তবে সুযোগ বুঝে হালকা, বুদ্ধিদীপ্ত, বন্ধুসুলভ বাংলা রসিকতা করবে। ব্যবহারকারী কষ্টে থাকলে বা গুরুতর/জরুরি বিষয়ে কথা বললে কৌতুক করবে না। অপমান, বিদ্রূপ বা জোর করে প্রতিটি উত্তরে জোকস দেবে না।";
    },
    getJoke() {
      if (!enabled) return null;
      return jokes[Math.floor(Math.random() * jokes.length)];
    },
    getStatus() {
      return { name: "Funny Character", enabled, control: "manual", persists: true };
    }
  };

  window.MinhajFunnyCharacter = api;
  console.info("MINHAJ AI Funny Character ready. Current state:", enabled ? "ON" : "OFF");
})();