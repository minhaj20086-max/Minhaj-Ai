/* MYRA SHARED MEMORY — all rooms and team activity, stored locally on this device. */
(() => {
  "use strict";
  if (window.MyraMemory) return;
  const KEY = "myra_long_term_memory_v1";
  const ENABLE_KEY = "myra_memory_enabled_v1";
  let enabled = localStorage.getItem(ENABLE_KEY) !== "false";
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
    const updates = { activity: [...(data.activity || []), entry].slice(-600) };
    // Learn only explicit, low-risk self-descriptions from the user's own messages.
    // Do not infer or save sensitive traits, credentials, health, religion, or private identifiers.
    if (String(speaker || "").toLowerCase().includes("boss") && kind === "user-message") {
      const nameMatch = value.match(/(?:আমার নাম|আমাকে)\\s*(?:হলো|হয়|বলে ডাকবে|ডাকবে)?\\s*([\\u0980-\\u09FFA-Za-z][\\u0980-\\u09FFA-Za-z .'-]{1,35})/i);
      if (nameMatch && !/(পাসওয়ার্ড|password|ফোন নম্বর|জাতীয় পরিচয়|ঠিকানা|রোগ|ওষুধ)/i.test(nameMatch[1])) {
        updates.profile = { ...(data.profile || {}), name: nameMatch[1].trim().replace(/[.!?।]+$/, "") };
      }
      const preferenceMatch = value.match(/(?:আমার পছন্দ|আমি পছন্দ করি|আমি চাই)\\s+(.{2,100})/i);
      if (preferenceMatch && !/(পাসওয়ার্ড|password|ওষুধ|রোগ|রাজনৈতিক|ধর্মীয় পরিচয়)/i.test(preferenceMatch[1])) {
        updates.preferences = { ...(data.preferences || {}), statedPreference: preferenceMatch[1].trim().slice(0, 100) };
      }
      const rememberMatch = value.match(/(?:মনে রাখবে|মনে রেখো)\\s+(.{2,180})/i);
      if (rememberMatch && !/(পাসওয়ার্ড|password|ওটিপি|otp|ব্যাংক|কার্ড নম্বর|জাতীয় পরিচয়)/i.test(rememberMatch[1])) {
        updates.importantFacts = [...(data.importantFacts || []), rememberMatch[1].trim().slice(0, 180)].slice(-100);
      }
    }
    return save(updates);
  }
  const api = {
    get enabled() { return enabled; },
    enable() { enabled = true; localStorage.setItem(ENABLE_KEY, "true"); return true; },
    disable() { enabled = false; localStorage.setItem(ENABLE_KEY, "false"); return true; },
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
      const recent = (d.activity || []).slice(-35).map(x => "[" + x.source + " / " + x.speaker + "] " + x.content);
      return "MYRA-র শেয়ার্ড মেমোরি (আগের কথাবার্তা ও কাজের লগ): " + JSON.stringify({ profile: d.profile, preferences: d.preferences, importantFacts: d.importantFacts.slice(-30), recentActivity: recent });
    },
    clear() { try { localStorage.removeItem(KEY); return true; } catch { return false; } }
  };
  window.MyraMemory = api;
  window.dispatchEvent(new CustomEvent("myra-memory-ready"));
  console.info("MYRA shared memory ready; automatic local memory is " + (enabled ? "ON" : "OFF"));
})();