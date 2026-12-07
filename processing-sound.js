/* Original MINHAJ AI futuristic processing sound. Generated with Web Audio; no external audio asset. */
(() => {
  "use strict";
  if (window.MinhajProcessingSound) return;

  let context = null;
  let timer = null;
  let active = false;

  function getContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!context) context = new AudioContextClass();
    if (context.state === "suspended") context.resume().catch(() => {});
    return context;
  }

  function pulse() {
    if (!active) return;
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1500, now);
    filter.Q.setValueAtTime(0.7, now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.035, now + 0.045);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    filter.connect(master);
    master.connect(ctx.destination);

    const notes = [392, 523.25, 659.25];
    notes.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = index === 1 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(frequency, now + index * 0.075);
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.72, now + 0.42 + index * 0.075);
      gain.gain.setValueAtTime(index === 0 ? 0.55 : 0.25, now);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + index * 0.075);
      osc.stop(now + 0.52 + index * 0.075);
    });
  }

  function start() {
    if (active) return;
    active = true;
    pulse();
    timer = window.setInterval(pulse, 1850);
  }

  function stop() {
    active = false;
    if (timer !== null) window.clearInterval(timer);
    timer = null;
  }

  function success() {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [784, 1046.5].forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025 + index * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34 + index * 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + index * 0.055);
      osc.stop(now + 0.38 + index * 0.055);
    });
  }

  window.MinhajProcessingSound = { start, stop, success };
})();
