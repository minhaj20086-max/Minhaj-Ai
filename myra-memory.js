/* MYRA LOCAL MEMORY — browser localStorage only */
(() => {
  "use strict";
  if (window.MyraMemory) return;
  const KEY = "myra_long_term_memory_v1";
  let enabled = false;
  const empty = () => ({ profile: {}, preferences: {}, importantFacts: [], updatedAt: null });
  function getAll() {
    try { return { ...empty(), ...(JSON.parse(localStorage.getItem(KEY) || "null") || {}) }; }
    catch { return empty(); }
  }
  function save(data) {
    if (!enabled) return false;
    const current = getAll();
    const next = { ...current, ...data, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(next)); return true; }
    catch (error) { console.error("MyraMemory save failed:", error); return false; }
  }
  const api = {
    enabled: false,
    enable() { enabled = true; this.enabled = true; return true; },
    disable() { enabled = false; this.enabled = false; return true; },
    isEnabled() { return enabled; },
    getAll,
    save,
    saveName(name) { if (!String(name || "").trim()) return false; const d = getAll(); return save({ profile: { ...d.profile, name: String(name).trim() } }); },
    savePreference(key, value) { if (!key) return false; const d = getAll(); return save({ preferences: { ...d.preferences, [key]: value } }); },
    saveFact(fact) { if (!String(fact || "").trim()) return false; const d = getAll(); return save({ importantFacts: [...d.importantFacts, String(fact).trim()].slice(-100) }); },
    getName() { return getAll().profile.name || null; },
    getPreference(key) { return getAll().preferences[key]; },
    getFacts() { return getAll().importantFacts; },
    getPrompt() {
      if (!enabled) return "";
      const d = getAll();
      return "Known user context (use only when relevant): " + JSON.stringify(d);
    },
    clear() { try { localStorage.removeItem(KEY); return true; } catch { return false; } }
  };
  window.MyraMemory = api;
  console.info("MyraMemory ready. Memory is OFF until explicitly enabled.");
})();