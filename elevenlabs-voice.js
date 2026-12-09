/* MINHAJ AI — ElevenLabs TTS client.
   API keys remain on the server. Prefer native media playback on Android/WebView;
   retain WebAudio as a fallback for browsers that block media-element playback.
*/
(() => {
  "use strict";
  let audioContext = null;
  let currentSource = null;
  let currentAudio = null;
  let currentObjectUrl = null;
  let unlockPromise = null;
  let outputVolume = 0.8;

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

  function cleanupAudio() {
    if (currentAudio) {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      try { currentAudio.pause(); } catch (_) {}
      currentAudio.removeAttribute("src");
      currentAudio.load?.();
      currentAudio = null;
    }
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  function stop() {
    cleanupAudio();
    if (currentSource) {
      try { currentSource.stop(); } catch (_) {}
      try { currentSource.disconnect(); } catch (_) {}
      currentSource = null;
    }
    document.getElementById("voiceAnimation")?.classList.remove("active");
  }

  async function playWithWebAudio(blob) {
    const context = getAudioContext();
    if (!context) throw new Error("এই ব্রাউজারে Audio playback সমর্থিত নয়");
    if (context.state !== "running") await context.resume();
    const audioBuffer = await context.decodeAudioData(await blob.arrayBuffer());
    if (context.state !== "running") await context.resume();
    if (context.state !== "running") throw new Error("ফোনের অডিও চালু করার অনুমতি পাওয়া যায়নি");

    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = outputVolume;
    source.buffer = audioBuffer;
    source.connect(gain);
    gain.connect(context.destination);
    currentSource = source;
    const animation = document.getElementById("voiceAnimation");
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      animation?.classList.remove("active");
    };
    source.start(0);
  }

  async function speak(text, character = "myra") {
    const endpoint = String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
    if (!endpoint) throw new Error("MYRA voice endpoint is not configured");
    const phrase = String(text || "").trim();
    if (!phrase) return false;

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

    const animation = document.getElementById("voiceAnimation");
    // Android WebView and mobile Chrome generally route MP3 more reliably
    // through HTMLMediaElement than through a decoded AudioBuffer.
    try {
      const audio = new Audio();
      const objectUrl = URL.createObjectURL(blob);
      currentAudio = audio;
      currentObjectUrl = objectUrl;
      audio.preload = "auto";
      audio.playsInline = true;
      audio.volume = outputVolume;
      audio.muted = false;
      audio.src = objectUrl;
      audio.onplay = () => animation?.classList.add("active");
      audio.onended = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
      };
      audio.onerror = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
      };
      await audio.play();
      if (audio.paused) throw new Error("Media playback did not start");
      return true;
    } catch (mediaError) {
      cleanupAudio();
      console.warn("MYRA HTML audio playback failed; trying WebAudio:", mediaError);
      try {
        await playWithWebAudio(blob);
        animation?.classList.add("active");
        return true;
      } catch (webAudioError) {
        throw new Error("অডিও তৈরি হয়েছে, কিন্তু ফোনে চালানো যায়নি: " + String(webAudioError?.message || mediaError?.message || "playback failed"));
      }
    }
  }

  async function playBlob(blob) {
    if (!blob || !blob.size) throw new Error("অডিও ফাইল খালি");
    stop();
    const animation = document.getElementById("voiceAnimation");
    try {
      const audio = new Audio();
      const objectUrl = URL.createObjectURL(blob);
      currentAudio = audio;
      currentObjectUrl = objectUrl;
      audio.preload = "auto";
      audio.playsInline = true;
      audio.volume = outputVolume;
      audio.muted = false;
      audio.src = objectUrl;
      audio.onplay = () => animation?.classList.add("active");
      audio.onended = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
      };
      audio.onerror = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
      };
      await audio.play();
      if (audio.paused) throw new Error("Media playback did not start");
      return true;
    } catch (mediaError) {
      cleanupAudio();
      console.warn("Gemini audio media playback failed; trying WebAudio:", mediaError);
      await playWithWebAudio(blob);
      animation?.classList.add("active");
      return true;
    }
  }

  function setVolume(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return outputVolume;
    outputVolume = Math.max(0, Math.min(1, parsed));
    if (currentAudio) currentAudio.volume = outputVolume;
    return outputVolume;
  }

  window.MinhajElevenLabs = { speak, stop, unlock, setVolume, playBlob };
})();