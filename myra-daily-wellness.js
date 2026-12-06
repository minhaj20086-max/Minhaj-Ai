/* =========================================================
   MINHAJ AI - DAILY WELLNESS CHECK-IN
   Lightweight mood journal and daily intention tracker.
   No diagnosis or medical advice. Local browser storage only.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajDailyWellness) return;
  const KEY = "minhaj-daily-wellness-v1";
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return { entries: Array.isArray(v.entries) ? v.entries : [], intentions: Array.isArray(v.intentions) ? v.intentions : [] };
    } catch (_) { return { entries: [], intentions: [] }; }
  };
  const write = v => localStorage.setItem(KEY, JSON.stringify(v));
  const moods = new Set(["খুশি", "শান্ত", "উৎসাহী", "চিন্তিত", "মন খারাপ", "ক্লান্ত"]);
  const api = {
    checkIn(mood, note = "") {
      if (!moods.has(mood)) throw new Error("Choose a listed mood");
      const data = read();
      const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), mood, note: String(note).slice(0,1000), date: new Date().toISOString() };
      data.entries.unshift(entry);
      data.entries = data.entries.slice(0,365);
      write(data);
      return { ...entry };
    },
    getEntries(limit = 30) { return read().entries.slice(0, Math.max(1, Math.min(365, Number(limit)||30))); },
    addIntention(text) {
      const value = String(text || "").trim();
      if (!value) throw new Error("Intention cannot be empty");
      const data = read();
      const item = { id: Date.now().toString(36), text: value.slice(0,300), done: false, date: new Date().toISOString() };
      data.intentions.unshift(item); write(data); return { ...item };
    },
    completeIntention(id) {
      const data = read(); const item = data.intentions.find(x => x.id === id);
      if (!item) throw new Error("Intention not found");
      item.done = true; write(data); return { ...item };
    },
    getIntentions() { return read().intentions.map(x => ({ ...x })); },
    getPrompt() {
      return "ব্যবহারকারী চাইলে দিনের মুড ও ছোট নোট লিখে রাখতে, এবং আজকের একটি লক্ষ্য ঠিক করতে সাহায্য করবে। সহানুভূতিশীল থাকবে; রোগ নির্ণয় বা চিকিৎসার পরামর্শ দেবে না। ব্যক্তিগত নোট গোপনীয়—ব্যবহারকারীর অনুমতি ছাড়া শেয়ার করবে না।";
    }
  };
  window.MinhajDailyWellness = api;
  console.info("MINHAJ AI Daily Wellness ready.");
})();