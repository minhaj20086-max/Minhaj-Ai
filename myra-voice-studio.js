/* =========================================================
   MINHAJ AI - VOICE STUDIO
   Browser speech synthesis voice selection and tuning.
   Manual user settings; saved locally. Browser voices vary
   by OS/browser and may not include a Bengali female voice.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajVoiceStudio) return;
  const KEY = "minhaj-voice-studio-settings-v1";
  const defaults = { voiceURI: "", lang: "bn-BD", pitch: 1.12, rate: 0.96, volume: 1 };
  const clamp = (n, min, max, fallback) => {
    n = Number(n);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        voiceURI: typeof v.voiceURI === "string" ? v.voiceURI : defaults.voiceURI,
        lang: typeof v.lang === "string" ? v.lang : defaults.lang,
        pitch: clamp(v.pitch, 0.5, 2, defaults.pitch),
        rate: clamp(v.rate, 0.5, 2, defaults.rate),
        volume: clamp(v.volume, 0, 1, defaults.volume)
      };
    } catch (_) { return { ...defaults }; }
  };
  let settings = read();
  const api = {
    getSettings() { return { ...settings }; },
    setSettings(next = {}) {
      settings = {
        voiceURI: typeof next.voiceURI === "string" ? next.voiceURI : settings.voiceURI,
        lang: typeof next.lang === "string" ? next.lang : settings.lang,
        pitch: clamp(next.pitch ?? settings.pitch, 0.5, 2, settings.pitch),
        rate: clamp(next.rate ?? settings.rate, 0.5, 2, settings.rate),
        volume: clamp(next.volume ?? settings.volume, 0, 1, settings.volume)
      };
      try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
      window.dispatchEvent(new CustomEvent("minhaj-ai:voice-settings-changed", { detail: api.getSettings() }));
      return api.getSettings();
    },
    getAvailableVoices() {
      if (!("speechSynthesis" in window)) return [];
      return window.speechSynthesis.getVoices().map(v => ({
        name: v.name, lang: v.lang, voiceURI: v.voiceURI, default: v.default
      }));
    },
    applyToUtterance(utterance) {
      if (!utterance || typeof utterance !== "object") throw new Error("A SpeechSynthesisUtterance is required");
      const voices = api.getAvailableVoices();
      const voice = voices.find(v => v.voiceURI === settings.voiceURI);
      if (voice) utterance.voice = window.speechSynthesis.getVoices().find(v => v.voiceURI === voice.voiceURI) || null;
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
    stop() {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    reset() { return api.setSettings(defaults); }
  };
  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      window.dispatchEvent(new CustomEvent("minhaj-ai:voices-ready", { detail: api.getAvailableVoices() }));
    });
  }
  window.MinhajVoiceStudio = api;
  console.info("MINHAJ AI Voice Studio ready.");
})();