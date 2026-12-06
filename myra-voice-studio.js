/* =========================================================
   MINHAJ AI - VOICE STUDIO
   Selectable voice profiles and five user-configurable voice slots.
   Uses voices installed in the user's browser/OS. It cannot
   create new voice identities; pitch/rate are profile effects.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajVoiceStudio) return;
  const KEY = "minhaj-voice-studio-settings-v2";
  const profiles = [
    { id: "boy1", name: "Boy Voice 1", lang: "bn-BD", pitch: 0.88, rate: 0.98, volume: 1, group: "৫টি বয়েজ ভয়েস" },
    { id: "boy2", name: "Boy Voice 2", lang: "bn-BD", pitch: 0.96, rate: 1.02, volume: 1, group: "৫টি বয়েজ ভয়েস" },
    { id: "boy3", name: "Boy Voice 3", lang: "bn-BD", pitch: 0.80, rate: 0.92, volume: 1, group: "৫টি বয়েজ ভয়েস" },
    { id: "boy4", name: "Boy Voice 4", lang: "bn-BD", pitch: 1.02, rate: 1.08, volume: 1, group: "৫টি বয়েজ ভয়েস" },
    { id: "boy5", name: "Boy Voice 5", lang: "bn-BD", pitch: 0.91, rate: 1.12, volume: 1, group: "৫টি বয়েজ ভয়েস" },
    { id: "ghost", name: "ভূতের গল্প", lang: "bn-BD", pitch: 0.62, rate: 0.78, volume: 1, group: "বিশেষ কণ্ঠ" },
    { id: "normal", name: "স্বাভাবিক কণ্ঠ", lang: "bn-BD", pitch: 1.05, rate: 1.0, volume: 1, group: "বিশেষ কণ্ঠ" },
    { id: "funny", name: "হাসির কণ্ঠ", lang: "bn-BD", pitch: 1.35, rate: 1.12, volume: 1, group: "বিশেষ কণ্ঠ" },
    { id: "englishTeacher", name: "English Teacher", lang: "en-US", pitch: 1.0, rate: 0.88, volume: 1, group: "বিশেষ কণ্ঠ" }
  ];
  const defaults = { presetId: "normal", voiceURI: "", lang: "bn-BD", pitch: 1.05, rate: 1, volume: 1, voiceAssignments: {} };
  const clamp = (n, min, max, fallback) => {
    n = Number(n);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        ...defaults, ...v,
        presetId: profiles.some(p => p.id === v.presetId) ? v.presetId : defaults.presetId,
        voiceURI: typeof v.voiceURI === "string" ? v.voiceURI : "",
        lang: typeof v.lang === "string" ? v.lang : defaults.lang,
        pitch: clamp(v.pitch, 0.5, 2, defaults.pitch),
        rate: clamp(v.rate, 0.5, 2, defaults.rate),
        volume: clamp(v.volume, 0, 1, defaults.volume),
        voiceAssignments: v.voiceAssignments && typeof v.voiceAssignments === "object" ? v.voiceAssignments : {}
      };
    } catch (_) { return { ...defaults, voiceAssignments: {} }; }
  };
  let settings = read();
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
    window.dispatchEvent(new CustomEvent("minhaj-ai:voice-settings-changed", { detail: api.getSettings() }));
  };
  const applyProfile = profile => {
    settings.presetId = profile.id;
    settings.voiceURI = settings.voiceAssignments[profile.id] || "";
    settings.lang = profile.lang;
    settings.pitch = profile.pitch;
    settings.rate = profile.rate;
    settings.volume = profile.volume;
  };
  const api = {
    getSettings() { return { ...settings, voiceAssignments: { ...settings.voiceAssignments } }; },
    getProfiles() { return profiles.map(p => ({ ...p, selected: p.id === settings.presetId, assignedVoiceURI: settings.voiceAssignments[p.id] || "" })); },
    selectProfile(id) {
      const profile = profiles.find(p => p.id === id);
      if (!profile) throw new Error("Unknown voice profile");
      applyProfile(profile);
      persist();
      return api.getSettings();
    },
    setProfileVoice(id, voiceURI) {
      if (!profiles.some(p => p.id === id)) throw new Error("Unknown voice profile");
      const exists = api.getAvailableVoices().some(v => v.voiceURI === voiceURI);
      if (voiceURI && !exists) throw new Error("Selected voice is not available on this device");
      settings.voiceAssignments[id] = voiceURI || "";
      if (settings.presetId === id) settings.voiceURI = voiceURI || "";
      persist();
      return api.getProfiles();
    },
    setSettings(next = {}) {
      settings = {
        ...settings,
        voiceURI: typeof next.voiceURI === "string" ? next.voiceURI : settings.voiceURI,
        lang: typeof next.lang === "string" ? next.lang : settings.lang,
        pitch: clamp(next.pitch ?? settings.pitch, 0.5, 2, settings.pitch),
        rate: clamp(next.rate ?? settings.rate, 0.5, 2, settings.rate),
        volume: clamp(next.volume ?? settings.volume, 0, 1, settings.volume)
      };
      persist();
      return api.getSettings();
    },
    getAvailableVoices() {
      if (!("speechSynthesis" in window)) return [];
      return window.speechSynthesis.getVoices().map(v => ({ name: v.name, lang: v.lang, voiceURI: v.voiceURI, default: v.default }));
    },
    applyToUtterance(utterance) {
      if (!utterance || typeof utterance !== "object") throw new Error("A SpeechSynthesisUtterance is required");
      const nativeVoices = "speechSynthesis" in window ? window.speechSynthesis.getVoices() : [];
      const voice = nativeVoices.find(v => v.voiceURI === settings.voiceURI);
      if (voice) utterance.voice = voice;
      utterance.lang = settings.lang || "bn-BD";
      utterance.pitch = settings.pitch;
      utterance.rate = settings.rate;
      utterance.volume = settings.volume;
      return utterance;
    },
    speak(text) {
      if (!("speechSynthesis" in window)) return { ok: false, reason: "Speech synthesis is not supported in this browser." };
      const utterance = new SpeechSynthesisUtterance(String(text || ""));
      api.applyToUtterance(utterance);
      window.speechSynthesis.speak(utterance);
      return { ok: true };
    },
    stop() { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); },
    reset() {
      settings = { ...defaults, voiceAssignments: {} };
      persist();
      return api.getSettings();
    }
  };
  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      window.dispatchEvent(new CustomEvent("minhaj-ai:voices-ready", { detail: api.getAvailableVoices() }));
    });
  }
  window.MinhajVoiceStudio = api;
  console.info("MINHAJ AI Voice Studio ready. Selectable profiles:", profiles.length);
})();