/* MYRA shared audio playback helper. No TTS provider or voice generation. */
(() => {
  "use strict";
  let audioContext = null;
  let currentSource = null;
  let currentAudio = null;
  let currentObjectUrl = null;
  let currentPlaybackResolve = null;

  function finishPlayback() {
    const resolve = currentPlaybackResolve;
    currentPlaybackResolve = null;
    if (resolve) resolve();
  }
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
    finishPlayback();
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
    const ended = new Promise(resolve => { currentPlaybackResolve = resolve; });
    source.onended = () => {
      if (currentSource === source) currentSource = null;
      animation?.classList.remove("active");
      finishPlayback();
    };
    source.start(0);
    await ended;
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
      const ended = new Promise(resolve => { currentPlaybackResolve = resolve; });
      audio.onended = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
        finishPlayback();
      };
      audio.onerror = () => {
        if (currentAudio === audio) cleanupAudio();
        animation?.classList.remove("active");
        finishPlayback();
      };
      await audio.play();
      if (audio.paused) throw new Error("Media playback did not start");
      await ended;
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

  window.MyraAudioPlayer = { stop, unlock, setVolume, playBlob };
})();