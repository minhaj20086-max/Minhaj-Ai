/* MYRA procedural processing sound — no external audio/API required. */
(() => {
  "use strict";
  if (window.MyraProcessingSound) return;
  let context = null, master = null, carrier = null, shimmer = null, lfo = null, lfoGain = null;
  let volume = 0.28, running = false;
  try {
    const saved = JSON.parse(localStorage.getItem("myra_settings_v1") || "{}");
    if (Number.isFinite(Number(saved.processingVolume))) volume = Math.max(0, Math.min(1, Number(saved.processingVolume)));
  } catch (_) {}
  function setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (master && context) master.gain.setTargetAtTime(running ? volume * 0.055 : 0, context.currentTime, 0.08);
  }
  async function start() {
    if (running || volume <= 0) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      context = context || new AudioCtx();
      if (context.state === "suspended") await context.resume();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      carrier = context.createOscillator();
      carrier.type = "sine";
      carrier.frequency.value = 196;
      shimmer = context.createOscillator();
      shimmer.type = "sine";
      shimmer.frequency.value = 293.66;
      const shimmerGain = context.createGain();
      shimmerGain.gain.value = 0.22;
      carrier.connect(master);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(master);
      lfo = context.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 1.7;
      lfoGain = context.createGain();
      lfoGain.gain.value = volume * 0.018;
      lfo.connect(lfoGain);
      lfoGain.connect(master.gain);
      carrier.start();
      shimmer.start();
      lfo.start();
      master.gain.setTargetAtTime(volume * 0.055, context.currentTime, 0.18);
      running = true;
    } catch (_) { running = false; }
  }
  function stop() {
    if (!running || !context || !master) return;
    running = false;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, 0.09);
    const oldCarrier = carrier, oldShimmer = shimmer, oldLfo = lfo;
    carrier = shimmer = lfo = null;
    setTimeout(() => {
      try { oldCarrier?.stop(); oldShimmer?.stop(); oldLfo?.stop(); } catch (_) {}
    }, 450);
  }
  function status(message) {
    const value = String(message || "").toLowerCase();
    if (/processing|working|thinking|সংযোগ হচ্ছে|প্রসেসিং|ভাবছি|কাজ করছি|তৈরি করছে/.test(value)) start();
    else if (/ready|standby|প্রস্তুত|সম্পন্ন|শেষ|ব্যর্থ|সমস্যা|error|বলছে|speaking|কণ্ঠে/.test(value)) stop();
  }
  window.addEventListener("minhaj-assistant-status", event => status(event.detail?.message));
  window.addEventListener("myra-processing-start", start);
  window.addEventListener("myra-processing-stop", stop);
  window.addEventListener("minhaj-chat-message", event => {
    if (event.detail?.role === "assistant") stop();
  });
  window.MyraProcessingSound = Object.freeze({ start, stop, setVolume, getVolume: () => volume, isPlaying: () => running });
  console.info("MYRA processing sound ready");
})();