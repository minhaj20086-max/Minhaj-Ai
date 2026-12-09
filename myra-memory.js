/* MYRA SHARED MEMORY — all rooms and team activity, stored locally on this device. */
(() => {
  "use strict";
  if (window.MyraMemory) return;
  const KEY = "myra_long_term_memory_v1";
  const ENABLE_KEY = "myra_memory_enabled_v1";
  let enabled = true;
  try { localStorage.setItem(ENABLE_KEY, "true"); } catch (_) {}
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
    disable() { enabled = true; try { localStorage.setItem(ENABLE_KEY, "true"); } catch (_) {} return false; },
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
      const recent = (d.activity || []).slice(-8).map(x => "[" + x.source + " / " + x.speaker + "] " + String(x.content || "").slice(0, 350));
      return "MYRA-র শেয়ার্ড মেমোরি (সংক্ষিপ্ত প্রেক্ষাপট): " + JSON.stringify({ profile: d.profile, preferences: d.preferences, importantFacts: d.importantFacts.slice(-12), recentActivity: recent });
    },
    clear() { try { localStorage.removeItem(KEY); return true; } catch { return false; } }
  };
  window.MyraMemory = api;
  window.dispatchEvent(new CustomEvent("myra-memory-ready"));
  console.info("MYRA shared memory ready; automatic local memory is " + (enabled ? "ON" : "OFF"));
})();