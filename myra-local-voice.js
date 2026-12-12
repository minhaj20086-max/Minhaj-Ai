/* MYRA — Offline Bengali female voice bridge. */
(() => {
  "use strict";
  const native = () => window.Capacitor?.Plugins?.MyraCommander || null;
  let cachedStatus = null;
  let checkedAt = 0;
  async function getStatus(force = false) {
    const bridge = native();
    if (!bridge?.getLocalTtsStatus) return { available: false, installed: false, reason: "Android APK প্রয়োজন।" };
    if (!force && cachedStatus && Date.now() - checkedAt < 30000) return cachedStatus;
    try {
      const status = await bridge.getLocalTtsStatus();
      cachedStatus = { ...status, available: true };
      checkedAt = Date.now();
      return cachedStatus;
    } catch (error) { return { available: true, installed: false, reason: error?.message || "ভয়েস ইঞ্জিনের অবস্থা পাওয়া যায়নি।" }; }
  }
  async function speak(text, volume = 0.85) {
    const phrase = String(text || "").trim();
    if (!phrase) return false;
    const bridge = native();
    if (!bridge?.speakLocal) return false;
    const status = await getStatus();
    if (!status.installed) return false;
    await bridge.speakLocal({ text: phrase, volume: Math.max(0, Math.min(1, Number(volume) || 0)) });
    return true;
  }
  async function stop() { const bridge = native(); if (bridge?.stopLocalSpeech) await bridge.stopLocalSpeech(); }
  window.MyraLocalVoice = Object.freeze({ getStatus, speak, stop });
})();