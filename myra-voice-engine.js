/* MYRA Mithi Tiny — experimental female voice bridge.
 * Uses only Charvi (female); API credentials remain on Railway.
 * It does not change or delete any other voice engine.
 */
(() => {
  "use strict";
  if (window.MyraVoiceEngine) return;
  const voice = Object.freeze({
    id: "mithi-charvi",
    name: "Mithi Tiny — Charvi (নারী)",
    modelId: "Oomni/mithi-tiny",
    gender: "female",
    languages: ["bn", "en"],
    style: "natural"
  });
  let lastError = "";
  let lastHealth = null;
  const healthEndpoint = () => String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim();
  const ttsEndpoint = () => String(window.MINHAJ_AI_MITHI_TTS_ENDPOINT || "").trim();
  const detectLanguage = text => /[\u0980-\u09FF]/.test(String(text || "")) ? "bn" : "en";

  async function getStatus() {
    const endpoint = healthEndpoint();
    if (!endpoint) return { engine: "Mithi Tiny", ready: false, reason: "Mithi Tiny health endpoint is not configured.", voice };
    try {
      const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      const data = await response.json().catch(() => ({}));
      lastHealth = data;
      const ready = response.ok && data.ok === true && data.model_loaded === true;
      lastError = ready ? "" : String(data.model_error || data.detail || data.error || "Mithi Tiny model is not loaded.");
      return {
        engine: "Mithi Tiny / Charvi",
        ready,
        loading: !ready && response.ok,
        voice,
        voices: [{ ...voice, installed: ready }],
        model: data.model || voice.modelId,
        modelLoaded: data.model_loaded === true,
        productionCutover: false,
        reason: lastError
      };
    } catch (error) {
      lastError = error?.message || "Mithi Tiny health check failed.";
      return { engine: "Mithi Tiny / Charvi", ready: false, voice, reason: lastError };
    }
  }

  async function speak(text, volume = 0.85) {
    const phrase = String(text || "").trim();
    if (!phrase) return { spoken: false, reason: "কথার টেক্সট খালি।" };
    if (phrase.length > 700) return { spoken: false, reason: "Mithi Tiny একবারে সর্বোচ্চ ৭০০ অক্ষর সমর্থন করে।" };
    const status = await getStatus();
    if (!status.ready) return { spoken: false, reason: status.reason || "Mithi Tiny প্রস্তুত নয়।" };
    const endpoint = ttsEndpoint();
    if (!endpoint) return { spoken: false, reason: "Mithi Tiny TTS endpoint পাওয়া যায়নি।" };
    try {
      window.MyraAudioPlayer?.stop?.();
      window.speechSynthesis?.cancel?.();
      const lang = detectLanguage(phrase);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: phrase, lang, voice: "charvi" }),
        cache: "no-store",
        signal: AbortSignal.timeout(95000)
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        throw new Error(String(failure.detail || failure.error || ("Mithi Tiny HTTP " + response.status)).slice(0, 220));
      }
      const blob = await response.blob();
      if (!blob.size || !blob.type.includes("audio")) throw new Error("Mithi Tiny থেকে সঠিক WAV অডিও পাওয়া যায়নি।");
      const player = window.MyraAudioPlayer;
      if (!player?.playBlob) throw new Error("MYRA audio player পাওয়া যায়নি।");
      player.setVolume?.(Math.max(0, Math.min(1, Number(volume) || 0)));
      await player.playBlob(blob);
      return { spoken: true, voice, language: lang, model: voice.modelId };
    } catch (error) {
      lastError = error?.message || "Mithi Tiny synthesis failed.";
      return { spoken: false, voice, reason: lastError };
    }
  }

  async function stop() {
    window.MyraAudioPlayer?.stop?.();
    window.speechSynthesis?.cancel?.();
  }

  window.MyraVoiceEngine = Object.freeze({
    getStatus,
    speak,
    stop,
    selectVoice: id => id === voice.id ? voice : null,
    getVoices: () => [voice]
  });
  window.dispatchEvent(new CustomEvent("myra-voice-engine-ready"));
})();
