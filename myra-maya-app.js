/* MAYA app bridge — local device runtime only. No cloud TTS fallback. */
(() => {
  "use strict";
  const getBridge = () => {
    const capacitor = window.Capacitor?.Plugins?.MyraMaya;
    if (capacitor) return capacitor;
    const desktop = window.MyraDesktop?.mayaVoice;
    if (desktop) return desktop;
    return null;
  };
  const adapter = {
    async getStatus() {
      const native = getBridge();
      if (!native) return { ready: false, onDevice: true, reason: "এই অ্যাপ বিল্ডে MAYA-র native local model runtime এখনো যুক্ত হয়নি।" };
      if (typeof native.getStatus !== "function") return { ready: false, onDevice: true, reason: "MAYA native runtime-এর getStatus সংযোগ নেই।" };
      return await native.getStatus();
    },
    async loadModel(manifest) {
      const native = getBridge();
      if (!native || typeof native.loadModel !== "function") {
        return { ready: false, reason: "ফোন/কম্পিউটারের native MAYA model loader এই build-এ নেই।" };
      }
      return await native.loadModel(manifest || {});
    },
    async speak({ text, volume }) {
      const native = getBridge();
      if (!native || typeof native.speak !== "function") return { spoken: false, reason: "MAYA-র device-local speech runtime পাওয়া যায়নি।" };
      return await native.speak({ text, volume });
    },
    async stop() {
      const native = getBridge();
      if (native?.stop) await native.stop();
    }
  };
  const api = Object.freeze({
    getStatus: async () => {
      const native = getBridge();
      const status = await adapter.getStatus();
      return { ...status, connected: !!native, location: "device-local", cloudFallback: false };
    },
    loadModel: async manifest => {
      const native = getBridge();
      if (!native) return { ready: false, reason: "এই APK/Windows build-এ MAYA native runtime যুক্ত হয়নি।" };
      return window.MyraVoiceEngine?.loadModel?.(manifest || {}) || { ready: false, reason: "MYRA Voice Engine পাওয়া যায়নি।" };
    },
    speak: (text, volume) => window.MyraVoiceEngine?.speak?.(text, volume),
    stop: () => window.MyraVoiceEngine?.stop?.()
  });
  window.MyraMayaApp = api;
  if (getBridge() && window.MyraVoiceEngine?.attachRuntime) {
    window.MyraVoiceEngine.attachRuntime(adapter).catch(error => console.warn("[MAYA] Runtime attach failed:", error));
  }
  window.dispatchEvent(new CustomEvent("myra-maya-app-ready"));
})();
