/* MAYA app bridge — device-local only; never substitutes another voice for MAYA. */
(() => {
  "use strict";
  const getMayaBridge = () => window.Capacitor?.Plugins?.MyraMaya || window.MyraDesktop?.mayaVoice || null;
  const getCommanderBridge = () => window.Capacitor?.Plugins?.MyraCommander || null;
  const getDeviceMemory = async () => {
    const commander = getCommanderBridge();
    if (!commander?.getMayaDeviceInfo) return null;
    try { return await commander.getMayaDeviceInfo(); } catch (_) { return null; }
  };
  const adapter = {
    async getStatus() {
      const native = getMayaBridge();
      if (!native) return { ready: false, onDevice: true, reason: "এই build-এ MAYA-র নিজস্ব native model runtime নেই।" };
      if (typeof native.getStatus !== "function") return { ready: false, onDevice: true, reason: "MAYA native runtime-এর getStatus সংযোগ নেই।" };
      return await native.getStatus();
    },
    async loadModel(manifest) {
      const native = getMayaBridge();
      if (!native || typeof native.loadModel !== "function") {
        return { ready: false, reason: "যাচাইকৃত MAYA Bengali model loader এই build-এ নেই; কোনো বিকল্প ভয়েস চালু করা হয়নি।" };
      }
      return await native.loadModel(manifest || {});
    },
    async speak({ text, volume }) {
      const native = getMayaBridge();
      if (!native || typeof native.speak !== "function") return { spoken: false, reason: "MAYA-র নিজস্ব device-local speech runtime পাওয়া যায়নি।" };
      return await native.speak({ text, volume });
    },
    async stop() {
      const native = getMayaBridge();
      if (native?.stop) await native.stop();
    }
  };
  const api = Object.freeze({
    getStatus: async () => {
      const maya = getMayaBridge();
      const commander = getCommanderBridge();
      if (maya) {
        const status = await adapter.getStatus();
        return { ...status, connected: true, commanderConnected: !!commander, location: "device-local", cloudFallback: false };
      }
      let systemTts = null;
      if (commander?.getLocalTtsStatus) {
        try { systemTts = await commander.getLocalTtsStatus(); } catch (_) {}
      }
      const deviceMemory = await getDeviceMemory();
      return {
        deviceMemory,
        ready: false,
        connected: false,
        commanderConnected: !!commander,
        systemOfflineTtsInstalled: systemTts?.installed === true,
        systemOfflineTtsPackage: systemTts?.enginePackage || "",
        location: "device-local",
        cloudFallback: false,
        reason: "Android native command bridge পাওয়া গেছে, কিন্তু এটি MAYA model নয়। ফোনের system/Sherpa TTS-কে MAYA হিসেবে ব্যবহার করা হচ্ছে না। MAYA-র যাচাইকৃত Bengali model ও নিজস্ব inference runtime এখনো যুক্ত হয়নি।"
      };
    },
    loadModel: async manifest => {
      const native = getMayaBridge();
      if (!native) return { ready: false, reason: "এই APK/Windows build-এ MAYA-র নিজস্ব native model loader যুক্ত হয়নি।" };
      if (!window.MyraVoiceEngine?.loadModel) return { ready: false, reason: "MYRA Voice Engine পাওয়া যায়নি।" };
      return await window.MyraVoiceEngine.loadModel(manifest || {});
    },
    speak: (text, volume) => window.MyraVoiceEngine?.speak?.(text, volume),
    stop: () => window.MyraVoiceEngine?.stop?.()
  });
  window.MyraMayaApp = api;
  if (getMayaBridge() && window.MyraVoiceEngine?.attachRuntime) {
    window.MyraVoiceEngine.attachRuntime(adapter).catch(error => console.warn("[MAYA] Runtime attach failed:", error));
  }
  window.dispatchEvent(new CustomEvent("myra-maya-app-ready"));
})();
