/* MYRA bundled voice bridge.
 * Calls only the voice runtime packaged inside MINHAJ AI.
 * It never invokes Android system TTS, a browser voice, or a remote TTS API.
 */
(() => {
  "use strict";
  const native = () => window.Capacitor?.Plugins?.MyraCommander || null;

  async function getStatus() {
    const plugin = native();
    if (!plugin?.getBundledVoiceStatus) {
      return { available: false, ready: false, reason: "অ্যাপের ভেতরের ভয়েস রানটাইম এখনো তৈরি হয়নি।" };
    }
    try {
      const status = await plugin.getBundledVoiceStatus();
      return { available: true, ...status };
    } catch (error) {
      return { available: true, ready: false, reason: error?.message || "ভয়েস ইঞ্জিনের অবস্থা পাওয়া যায়নি।" };
    }
  }

  async function speak(text, volume = 0.85) {
    const phrase = String(text || "").trim();
    if (!phrase) return false;
    const plugin = native();
    if (!plugin?.speakBundledVoice) return false;
    const status = await getStatus();
    if (!status.ready) return false;
    const result = await plugin.speakBundledVoice({
      text: phrase,
      volume: Math.max(0, Math.min(1, Number(volume) || 0))
    });
    return result?.spoken === true;
  }

  async function stop() {
    const plugin = native();
    if (plugin?.stopBundledVoice) await plugin.stopBundledVoice();
  }

  window.MyraBundledVoice = Object.freeze({ getStatus, speak, stop });
})();
