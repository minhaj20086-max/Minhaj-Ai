/* MINHAJ AI — ElevenLabs TTS client.
   The API key stays on the server. Configure the server URL in voice-config.js.
*/
(() => {
  "use strict";
  let currentAudio = null;
  let currentObjectUrl = null;
  function releaseAudio() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio = null;
    }
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
    document.getElementById("voiceAnimation")?.classList.remove("active");
  }
  async function speak(text, character = "myra") {
    const endpoint = String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
    if (!endpoint) throw new Error("MYRA online female voice endpoint is not configured");
    const phrase = String(text || "").trim();
    if (!phrase) return false;
    releaseAudio();
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: phrase, character }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) {
      let failure = {};
      try { failure = await response.json(); } catch (_) {}
      const upstream = failure.upstreamStatus ? " (ElevenLabs " + failure.upstreamStatus + ")" : "";
      const reason = failure.error || failure.detail || response.statusText || "Unknown server error";
      throw new Error("MYRA voice server HTTP " + response.status + upstream + ": " + String(reason).slice(0, 180));
    }
    const blob = await response.blob();
    if (!blob.type.startsWith("audio/") || !blob.size) throw new Error("MYRA voice server returned invalid audio");
    currentObjectUrl = URL.createObjectURL(blob);
    currentAudio = new Audio(currentObjectUrl);
    currentAudio.preload = "auto";
    const animation = document.getElementById("voiceAnimation");
    currentAudio.onplay = () => animation?.classList.add("active");
    currentAudio.onended = releaseAudio;
    currentAudio.onerror = releaseAudio;
    await currentAudio.play();
    return true;
  }
  function stop() {
    releaseAudio();
  }
  window.MinhajElevenLabs = { speak, stop };
})();
