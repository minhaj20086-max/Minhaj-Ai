/* MYRA SHARED MEMORY — all rooms and team activity, stored locally on this device. */
(() => {
  "use strict";
  if (window.MyraMemory) return;
  const KEY = "myra_long_term_memory_v1";
  const ENABLE_KEY = "myra_memory_enabled_v1";
  let enabled = true;
  try { enabled = localStorage.getItem(ENABLE_KEY) !== "false"; } catch (_) {}
  const empty = () => ({ profile: {}, preferences: {}, importantFacts: [], activity: [], updatedAt: null });
  function getAll() {
    try { return { ...empty(), ...(JSON.parse(localStorage.getItem(KEY) || "null") || {}) }; }
    catch { return empty(); }
  }
  function save(data) {
    if (!enabled) return false;
    const current = getAll();
    const next = { ...current, ...data, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(next)); return true; }
    catch (error) { console.error("MYRA memory save failed:", error); return false; }
  }
  function record(source, speaker, content, kind = "conversation") {
    const value = String(content || "").trim();
    if (!value || !enabled) return false;
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2,6), source: String(source || "MINHAJ AI"), speaker: String(speaker || "সিস্টেম"), kind, content: value.slice(0, 5000), createdAt: new Date().toISOString() };
    const data = getAll();
    return save({ activity: [...(data.activity || []), entry].slice(-600) });
  }
  const api = {
    get enabled() { return enabled; },
    enable() { enabled = true; localStorage.setItem(ENABLE_KEY, "true"); return true; },
    disable() { enabled = false; try { localStorage.setItem(ENABLE_KEY, "false"); } catch (_) {} return true; },
    isEnabled() { return enabled; },
    getAll, save, record,
    getActivity() { return getAll().activity || []; },
    saveName(name) { if (!String(name || "").trim()) return false; const d = getAll(); return save({ profile: { ...d.profile, name: String(name).trim() } }); },
    savePreference(key, value) { if (!key) return false; const d = getAll(); return save({ preferences: { ...d.preferences, [key]: value } }); },
    saveFact(fact) { if (!String(fact || "").trim()) return false; const d = getAll(); return save({ importantFacts: [...d.importantFacts, String(fact).trim()].slice(-100) }); },
    getName() { return getAll().profile.name || null; },
    getPreference(key) { return getAll().preferences[key]; },
    getFacts() { return getAll().importantFacts; },
    getPrompt() {
      if (!enabled) return "";
      const d = getAll();
      // Keep prompt context compact so large chat histories do not slow every request.
      const recent = (d.activity || []).slice(-20).map(x => ({
        source: String(x.source || "").slice(0, 60),
        speaker: String(x.speaker || "").slice(0, 40),
        kind: String(x.kind || "conversation").slice(0, 40),
        content: String(x.content || "").slice(0, 700),
        at: x.createdAt || null
      }));
      return "MYRA-র দীর্ঘমেয়াদি স্মৃতি ও কথোপকথনের প্রেক্ষাপট: " + JSON.stringify({
        profile: d.profile,
        preferences: d.preferences,
        importantFacts: d.importantFacts.slice(-30),
        recentActivity: recent
      }) + "\\nস্মৃতি ব্যবহারের নিয়ম: আগের কথার সঙ্গে বর্তমান কথার সম্পর্ক মিলিয়ে বুঝবে; সর্বশেষ বার্তাকে একা ধরে উত্তর দেবে না। BOSS-এর নির্দেশ, পছন্দ, চলমান কাজ ও আগে দেওয়া তথ্যকে প্রাসঙ্গিক হলে কাজে লাগাবে। স্মৃতিতে উত্তর না থাকলে বানিয়ে বলবে না; পরিষ্কার প্রশ্ন করবে। একাধিক প্রশ্ন থাকলে প্রতিটির উত্তর দেবে।";
    },
    clear() { try { localStorage.removeItem(KEY); return true; } catch { return false; } }
  };
  window.MyraMemory = api;
  window.dispatchEvent(new CustomEvent("myra-memory-ready"));
  console.info("MYRA shared memory ready; automatic local memory is " + (enabled ? "ON" : "OFF"));
})();