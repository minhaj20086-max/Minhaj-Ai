/* MYRA Mithi Tiny — sole primary online voice adapter (Charvi female).
 * Bengali and English speech are routed through the protected Railway proxy.
 * No TinySwara, BF, browser TTS, or offline voice fallback is used here.
 */
(() => {
  "use strict";
  if (window.MyraMithiTiny) return;
  const healthUrl = () => String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim();
  const ttsUrl = () => String(window.MINHAJ_AI_MITHI_TTS_ENDPOINT || "").trim();
  let cachedStatus = null;
  let statusCheckedAt = 0;
  async function getStatus(force = false) {
    if (!force && cachedStatus && Date.now() - statusCheckedAt < 30000) return cachedStatus;
    if (!healthUrl()) return { ready: false, reason: "Mithi Tiny health endpoint is not configured." };
    try {
      const response = await fetch(healthUrl(), { cache: "no-store", signal: AbortSignal.timeout(15000) });
      const data = await response.json().catch(() => ({}));
      cachedStatus = {
        // The Mithi server loads its model lazily on the first synthesis request.
        // Requiring model_loaded here prevents that first request from ever running.
        ready: response.ok && data.ok === true,
        model: data.model || "Oomni/mithi-tiny",
        modelLoaded: data.model_loaded === true,
        reason: data.model_error || data.detail || data.error || (data.model_loaded ? "" : "Mithi Tiny server is reachable; the model will load on the first speech request.")
      };
      statusCheckedAt = Date.now();
      return cachedStatus;
    } catch (error) {
      cachedStatus = { ready: false, reason: error?.message || "Mithi Tiny health check failed." };
      statusCheckedAt = Date.now();
      return cachedStatus;
    }
  }
  let activeController = null;
  async function speak(text, lang = "bn", volume = 0.8) {
    const phrase = String(text || "").trim();
    if (!phrase) return { spoken: false, reason: "Text is empty." };
    if (phrase.length > 700) return { spoken: false, reason: "Mithi Tiny supports up to 700 characters per request." };
    if (!["bn", "en"].includes(lang)) return { spoken: false, reason: "Only Bengali and English tests are enabled." };
    let requestController = null;
    try {
      // Keep ownership of this request's controller. An older request's finally
      // block must never clear a newer request's controller.
      activeController?.abort();
      requestController = new AbortController();
      activeController = requestController;
      const response = await fetch(ttsUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: phrase, lang, voice: "charvi" }),
        cache: "no-store",
        signal: AbortSignal.any([requestController.signal, AbortSignal.timeout(180000)])
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        return { spoken: false, reason: String(failure.detail || failure.error || ("HTTP " + response.status)).slice(0, 220) };
      }
      const blob = await response.blob();
      if (!blob.size || !blob.type.includes("audio")) return { spoken: false, reason: "Valid WAV audio was not returned." };
      if (!window.MyraAudioPlayer?.playBlob) return { spoken: false, reason: "MYRA audio player is unavailable." };
      window.MyraAudioPlayer.setVolume?.(Math.max(0, Math.min(1, Number(volume) || 0)));
      await window.MyraAudioPlayer.playBlob(blob);
      return { spoken: true, language: lang, voice: "Charvi", model: "Oomni/mithi-tiny" };
    } catch (error) {
      return { spoken: false, reason: error?.name === "AbortError" ? "আগের ভয়েস অনুরোধ বাতিল হয়েছে।" : (error?.message || "Mithi Tiny synthesis failed.") };
    } finally {
      if (activeController === requestController) activeController = null;
    }
  }
  function stop() {
    activeController?.abort();
    activeController = null;
    window.MyraAudioPlayer?.stop?.();
  }
  window.MyraMithiTiny = Object.freeze({ getStatus, speak, stop });
})();
