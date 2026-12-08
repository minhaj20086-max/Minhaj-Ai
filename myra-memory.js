/* MYRA SMART MEMORY — fast local recall shared by chat, teams and rooms. */
(() => {
  "use strict";
  if (window.MyraMemory) return;

  const KEY = "myra_long_term_memory_v1";
  const ENABLE_KEY = "myra_memory_enabled_v1";
  const MAX_ACTIVITY = 500;
  const MAX_FACTS = 120;
  let enabled = localStorage.getItem(ENABLE_KEY) !== "false";
  const empty = () => ({ profile: {}, preferences: {}, importantFacts: [], activity: [], summary: "", updatedAt: null });

  function getAll() {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) || "null") || {};
      return { ...empty(), ...stored, profile: stored.profile || {}, preferences: stored.preferences || {}, importantFacts: Array.isArray(stored.importantFacts) ? stored.importantFacts : [], activity: Array.isArray(stored.activity) ? stored.activity : [] };
    } catch { return empty(); }
  }

  function save(data) {
    if (!enabled) return false;
    const current = getAll();
    const next = { ...current, ...data, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(next)); return true; }
    catch (error) { console.warn("MYRA memory storage is full or unavailable:", error); return false; }
  }

  // Never persist obvious credentials or highly sensitive one-time secrets in chat memory.
  function looksSensitive(value) {
    return /(?:password|passcode|otp|one.time.password|api[_ -]?key|secret|token|পাসওয়ার্ড|পাসওয়ার্ড|ওটিপি|গোপন কোড)\s*[:=：]?\s*\S+/i.test(value);
  }

  function record(source, speaker, content, kind = "conversation") {
    const value = String(content || "").trim();
    if (!value || !enabled || looksSensitive(value)) return false;
    const data = getAll();
    const last = data.activity[data.activity.length - 1];
    if (last && last.content === value && last.speaker === String(speaker || "সিস্টেম")) return true;
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      source: String(source || "MINHAJ AI"),
      speaker: String(speaker || "সিস্টেম"),
      kind: String(kind || "conversation"),
      content: value.slice(0, 1800),
      createdAt: new Date().toISOString()
    };
    return save({ activity: [...data.activity, entry].slice(-MAX_ACTIVITY) });
  }

  function normalize(value) {
    return String(value || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  }

  function terms(value) {
    return [...new Set(normalize(value).split(" ").filter(word => word.length > 1))];
  }

  function retrieve(query, limit = 8) {
    const data = getAll();
    const words = terms(query);
    if (!words.length) return data.activity.slice(-Math.min(limit, 5)).reverse();
    const scored = data.activity.map((entry, index) => {
      const text = normalize(entry.source + " " + entry.speaker + " " + entry.kind + " " + entry.content);
      let score = 0;
      for (const word of words) if (text.includes(word)) score += word.length > 4 ? 3 : 1;
      if (entry.kind === "preference" || entry.kind === "important-fact") score += 2;
      return { entry, score, index };
    }).filter(item => item.score > 0);
    scored.sort((a, b) => b.score - a.score || b.index - a.index);
    return scored.slice(0, Math.max(1, Math.min(12, limit))).map(item => item.entry);
  }

  function uniqueFacts(facts) {
    const seen = new Set();
    return (facts || []).map(value => String(value || "").trim()).filter(value => {
      const key = normalize(value);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(-MAX_FACTS);
  }

  const api = {
    get enabled() { return enabled; },
    enable() { enabled = true; localStorage.setItem(ENABLE_KEY, "true"); return true; },
    disable() { enabled = false; localStorage.setItem(ENABLE_KEY, "false"); return true; },
    isEnabled() { return enabled; },
    getAll,
    save,
    record,
    retrieve,
    getActivity() { return getAll().activity; },
    saveName(name) {
      const value = String(name || "").trim();
      if (!value) return false;
      const d = getAll();
      return save({ profile: { ...d.profile, name: value } });
    },
    savePreference(key, value) {
      if (!String(key || "").trim() || looksSensitive(String(value || ""))) return false;
      const d = getAll();
      return save({ preferences: { ...d.preferences, [key]: value } });
    },
    saveFact(fact) {
      const value = String(fact || "").trim();
      if (!value || looksSensitive(value)) return false;
      const d = getAll();
      return save({ importantFacts: uniqueFacts([...d.importantFacts, value]) });
    },
    saveSummary(summary) {
      const value = String(summary || "").trim();
      if (!value || looksSensitive(value)) return false;
      return save({ summary: value.slice(0, 3000) });
    },
    getName() { return getAll().profile.name || null; },
    getPreference(key) { return getAll().preferences[key]; },
    getFacts() { return getAll().importantFacts; },
    getPrompt(query) {
      if (!enabled) return "";
      const d = getAll();
      const facts = uniqueFacts(d.importantFacts).slice(-24);
      const relevant = retrieve(query, query ? 7 : 4).map(x => ({
        from: x.source, who: x.speaker, topic: x.kind, note: x.content.slice(0, 420)
      }));
      const compact = {
        profile: d.profile,
        preferences: d.preferences,
        importantFacts: facts,
        summary: d.summary || "",
        relevantPastContext: relevant
      };
      return "MYRA-র শেয়ার্ড মেমোরি (স্থানীয় ডিভাইসে সংরক্ষিত): " + JSON.stringify(compact);
    },
    clear() {
      try { localStorage.removeItem(KEY); return true; }
      catch { return false; }
    }
  };

  window.MyraMemory = api;
  window.dispatchEvent(new CustomEvent("myra-memory-ready"));
  console.info("MYRA smart memory ready; automatic local memory is " + (enabled ? "ON" : "OFF"));
})();
