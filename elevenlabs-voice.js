/* MINHAJ AI — ElevenLabs TTS client.
   API keys remain on the server. AudioContext is unlocked from user gestures
   so delayed network responses can still be played on mobile browsers.
*/
(() => {
  "use strict";
  let audioContext = null;
  let currentSource = null;
  let unlockPromise = null;

  function getAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    return audioContext;
  }

  function unlock() {
    const context = getAudioContext();
    if (!context) return false;
    if (context.state === "running") return true;
    if (!unlockPromise) {
      unlockPromise = context.resume().then(() => context.state === "running")
        .catch(error => {
          console.warn("MYRA audio unlock failed:", error);
          return false;
        }).finally(() => { unlockPromise = null; });
    }
    return unlockPromise;
  }

  function stop() {
    if (currentSource) {
      try { currentSource.stop(); } catch (_) {}
      try { currentSource.disconnect(); } catch (_) {}
      currentSource = null;
    }
    document.getElementById("voiceAnimation")?.classList.remove("active");
  }

  async function speak(text, character = "myra") {
    const endpoint = String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
    if (!endpoint) throw new Error("MYRA voice endpoint is not configured");
    const phrase = String(text || "").trim();
    if (!phrase) return false;
    const context = getAudioContext();
    if (!context) throw new Error("এই ব্রাউজারে Audio playback সমর্থিত নয়");

    stop();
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
    if (!blob.size || (!blob.type.startsWith("audio/") && blob.type !== "application/octet-stream")) {
      throw new Error("MYRA voice server returned an invalid audio file");
    }
    const audioData = await blob.arrayBuffer();
    if (context.state !== "running") await context.resume();
    const audioBuffer = await context.decodeAudioData(audioData);
    if (context.state !== "running") throw new Error("ফোনের অডিও চালু করার অনুমতি পাওয়া যায়নি");

    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);
    currentSource = source;
    const animation = document.getElementById("voiceAnimation");
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      animation?.classList.remove("active");
    };
    source.start(0);
    animation?.classList.add("active");
    return true;
  }

  window.MinhajElevenLabs = { speak, stop, unlock };
})();