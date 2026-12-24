/* MYRA shared audio playback helper. No TTS provider or voice generation. */
(() => {
  "use strict";
  let audioContext = null;
  let currentSource = null;
  let finishCurrentSource = null;
  let currentAudio = null;
  let currentObjectUrl = null;
  let outputVolume = 0.8;
  let unlockPromise = null;

  function getAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    return audioContext;
  }

  // Browsers/WebViews often block audio started after a network request unless
  // audio was unlocked during the original user gesture.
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
    if (!currentAudio) return;
    const audio = currentAudio;
    currentAudio = null;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); } catch (_) {}
    audio.removeAttribute("src");
    audio.load?.();
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  function stop() {
    cleanupAudio();
    if (currentSource) {
      const source = currentSource;
      currentSource = null;
      source.onended = null;
      try { source.stop(); } catch (_) {}
      try { source.disconnect(); } catch (_) {}
      const finish = finishCurrentSource;
      finishCurrentSource = null;
      finish?.();
    }
    document.getElementById("voiceAnimation")?.classList.remove("active");
    document.getElementById("myraAvatar")?.classList.remove("speaking");
  }

  async function playWithWebAudio(blob) {
    const context = getAudioContext();
    if (!context) throw new Error("এই ব্রাউজারে Audio playback সমর্থিত নয়");
    if (context.state !== "running") await context.resume();
    if (context.state !== "running") throw new Error("ফোনের অডিও চালু করার অনুমতি পাওয়া যায়নি");

    const audioBuffer = await context.decodeAudioData(await blob.arrayBuffer());
    if (context.state !== "running") await context.resume();
    if (context.state !== "running") throw new Error("ফোনের অডিও চালু করা যায়নি");

    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = outputVolume;
    source.buffer = audioBuffer;
    source.connect(gain);
    gain.connect(context.destination);
    currentSource = source;
    const animation = document.getElementById("voiceAnimation");
    animation?.classList.add("active");
    document.getElementById("myraAvatar")?.classList.add("speaking");

    await new Promise((resolve, reject) => {
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        if (currentSource === source) currentSource = null;
        if (finishCurrentSource === finish) finishCurrentSource = null;
        animation?.classList.remove("active");
        document.getElementById("myraAvatar")?.classList.remove("speaking");
        if (error) reject(error); else resolve();
      };
      finishCurrentSource = () => finish();
      source.onended = () => finish();
      try { source.start(0); }
      catch (error) { finish(error); }
    });
  }

  async function playBlob(blob) {
    if (!blob || !blob.size) throw new Error("অডিও ফাইল খালি");
    stop();
    // Prefer the already-unlocked WebAudio context. Android WebView may reject
    // HTMLAudio.play() after a network request because the user gesture expired.
    try {
      await playWithWebAudio(blob);
      return true;
    } catch (webAudioError) {
      console.warn("MYRA WebAudio playback unavailable; trying media element:", webAudioError);
    }
    const animation = document.getElementById("voiceAnimation");
    let audio = null;
    try {
      audio = new Audio();
      const objectUrl = URL.createObjectURL(blob);
      currentAudio = audio;
      currentObjectUrl = objectUrl;
      audio.preload = "auto";
      audio.playsInline = true;
      audio.volume = outputVolume;
      audio.muted = false;
      audio.src = objectUrl;
      audio.onplay = () => {
        animation?.classList.add("active");
        document.getElementById("myraAvatar")?.classList.add("speaking");
      };
      await new Promise((resolve, reject) => {
        audio.onended = resolve;
        audio.onerror = () => reject(new Error("অডিও ফাইল চালানো যায়নি"));
        audio.play().then(() => {
          if (audio.paused) reject(new Error("Media playback did not start"));
        }).catch(reject);
      });
      if (currentAudio === audio) cleanupAudio();
      animation?.classList.remove("active");
      document.getElementById("myraAvatar")?.classList.remove("speaking");
      return true;
    } catch (error) {
      if (currentAudio === audio) cleanupAudio();
      animation?.classList.remove("active");
      document.getElementById("myraAvatar")?.classList.remove("speaking");
      throw error;
    }
  }

  function setVolume(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return outputVolume;
    outputVolume = Math.max(0, Math.min(1, parsed));
    if (currentAudio) currentAudio.volume = outputVolume;
    return outputVolume;
  }

  // Unlock during a real tap/keypress, before AI/TTS network work begins.
  // This is playback permission only; it does not start the microphone.
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("touchend", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true });

  window.MyraAudioPlayer = { stop, unlock, setVolume, playBlob };
})();