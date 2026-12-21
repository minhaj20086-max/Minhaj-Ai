/* MYRA Mithi Tiny — sole primary online voice adapter (Charvi female).
 * Speech requests are serialized to prevent one reply cancelling another.
 * No TinySwara, BF, browser TTS, or offline voice fallback is used.
 */
(() => {
  "use strict";
  if (window.MyraMithiTiny) return;
  const healthUrl = () => String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim();
  const ttsUrl = () => String(window.MINHAJ_AI_MITHI_TTS_ENDPOINT || "").trim();
  let cachedStatus = null;
  let statusCheckedAt = 0;
  let activeController = null;
  let queue = Promise.resolve();
  let generation = 0;

  async function getStatus(force = false) {
    if (!force && cachedStatus && Date.now() - statusCheckedAt < 30000) return cachedStatus;
    if (!healthUrl()) return { ready: false, reason: "Mithi Tiny health endpoint is not configured." };
    try {
      const response = await fetch(healthUrl(), { cache: "no-store", signal: AbortSignal.timeout(12000) });
      const data = await response.json().catch(() => ({}));
      cachedStatus = {
        ready: response.ok && data.ok === true,
        model: data.model || "Oomni/mithi-tiny",
        modelLoaded: data.model_loaded === true,
        reason: data.model_error || data.detail || data.error || (data.model_loaded ? "" : "Mithi Tiny server is reachable; model loads on first speech request.")
      };
    } catch (error) {
      cachedStatus = { ready: false, reason: error?.message || "Mithi Tiny health check failed." };
    }
    statusCheckedAt = Date.now();
    return cachedStatus;
  }

  async function synthesizeAndPlay(phrase, lang, volume, requestGeneration) {
    if (requestGeneration !== generation) return { spoken: false, reason: "ভয়েস অনুরোধ বন্ধ করা হয়েছে।" };
    const controller = new AbortController();
    activeController = controller;
    try {
      const response = await fetch(ttsUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: phrase, lang: lang === "syl" ? "bn" : lang, voice: "charvi" }),
        cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(165000)])
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        return { spoken: false, reason: String(failure.detail || failure.error || ("HTTP " + response.status)).slice(0, 220) };
      }
      const blob = await response.blob();
      if (!blob.size || !blob.type.includes("audio")) return { spoken: false, reason: "Valid WAV audio was not returned." };
      if (requestGeneration !== generation) return { spoken: false, reason: "ভয়েস অনুরোধ বন্ধ করা হয়েছে।" };
      if (!window.MyraAudioPlayer?.playBlob) return { spoken: false, reason: "MYRA audio player is unavailable." };
      window.MyraAudioPlayer.setVolume?.(Math.max(0, Math.min(1, Number(volume) || 0)));
      await window.MyraAudioPlayer.playBlob(blob);
      return { spoken: true, language: lang, voice: "Charvi", model: "Oomni/mithi-tiny" };
    } catch (error) {
      return { spoken: false, reason: error?.name === "AbortError" ? "ভয়েস অনুরোধ বাতিল হয়েছে।" : (error?.message || "Mithi Tiny synthesis failed.") };
    } finally {
      if (activeController === controller) activeController = null;
    }
  }

  function speak(text, lang = "bn", volume = 0.8) {
    const phrase = String(text || "").trim();
    if (!phrase) return Promise.resolve({ spoken: false, reason: "Text is empty." });
    if (phrase.length > 700) return Promise.resolve({ spoken: false, reason: "Mithi Tiny supports up to 700 characters per request." });
    if (!["bn", "en", "syl"].includes(lang)) return Promise.resolve({ spoken: false, reason: "Supported languages: Bengali, Sylheti, and English." });
    const requestGeneration = generation;
    const task = queue.catch(() => {}).then(() => synthesizeAndPlay(phrase, lang, volume, requestGeneration));
    queue = task.catch(() => {});
    return task;
  }

  function stop() {
    generation += 1;
    activeController?.abort();
    activeController = null;
    queue = Promise.resolve();
    window.MyraAudioPlayer?.stop?.();
  }

  window.MyraMithiTiny = Object.freeze({ getStatus, speak, stop });
})();
