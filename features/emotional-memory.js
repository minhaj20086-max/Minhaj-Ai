/* MINHAJ AI - Emotional Memory & user-controlled warmth */
(() => {
  if (window.MINHAJ_EMOTIONAL) return;
  const KEY = "minhaj_emotional_memory_v1";
  const defaults = { enabled: true, proactiveCheckins: true, moments: [], style: "warm-friendly" };
  function load() {
    try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; }
    catch (_) { return { ...defaults }; }
  }
  let state = load();
  // Check-ins stay enabled by default, including for existing installs.
  state.proactiveCheckins = true;
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function setEnabled(value) { state.enabled = !!value; save(); return state.enabled; }
  function setProactiveCheckins(value) { state.proactiveCheckins = !!value; save(); return state.proactiveCheckins; }
  function getSettings() { return { enabled: state.enabled, proactiveCheckins: state.proactiveCheckins }; }
  function learn(message) {
    if (!state.enabled || typeof message !== "string") return null;
    const text = message.trim();
    if (!text) return null;
    const rules = [
      ["sad", /(মন খারাপ|খুব কষ্ট|দুঃখিত|একাকী লাগছে|কাঁদতে ইচ্ছে|বিষণ্ণ|sad|upset|lonely|feeling down)/i],
      ["happy", /(খুব ভালো লাগছে|অনেক খুশি|আজ আনন্দিত|খুশি হয়েছি|happy|excited|great news)/i],
      ["stressed", /(চাপ লাগছে|অনেক টেনশন|দুশ্চিন্তা|ভয় লাগছে|চিন্তায় আছি|stressed|anxious|worried)/i],
      ["angry", /(রাগ হচ্ছে|খুব বিরক্ত|মেজাজ খারাপ|রেগে আছি|angry|frustrated)/i]
    ];
    const found = rules.find(([, re]) => re.test(text));
    if (!found) return null;
    const item = { mood: found[0], note: text.slice(0, 240), at: new Date().toISOString() };
    state.moments.push(item);
    state.moments = state.moments.slice(-12);
    save();
    return item.mood;
  }
  function getCheckin() {
    if (!state.enabled || !state.proactiveCheckins) return null;
    const last = state.moments.at(-1);
    if (!last || !["sad", "stressed"].includes(last.mood)) return null;
    const previous = Date.parse(state.lastCheckinAt || 0);
    if (Date.now() - previous < 24 * 60 * 60 * 1000) return null;
    state.lastCheckinAt = new Date().toISOString();
    save();
    return last.mood === "sad"
      ? "আজ কেমন আছো? আগের কথায় তোমার মন খারাপের ইঙ্গিত পেয়েছিলাম। বলতে ইচ্ছে করলে আমি শুনছি—কোনো চাপ নেই।"
      : "আজ কেমন চলছে? আগেরবার তোমার কিছুটা চাপের কথা বলেছিলে। চাইলে আমরা একসাথে বিষয়গুলো গুছিয়ে নিতে পারি।";
  }
  function getContext() {
    if (!state.enabled) return { enabled: false, moments: [] };
    return { enabled: true, latestMood: state.moments.at(-1)?.mood || null, moments: state.moments.slice(-4) };
  }
  function clear() { state.moments = []; save(); }
  window.MINHAJ_EMOTIONAL = { learn, getContext, getCheckin, getSettings, setEnabled, setProactiveCheckins, clear };
  console.log("MINHAJ Emotional Memory Ready");
})();