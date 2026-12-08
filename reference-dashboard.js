/* Reference dashboard state bridge: persistent voice mode and speaking glow. */
(() => {
  "use strict";
  const core = document.getElementById("aiCore");
  const stage = document.querySelector(".core-stage");
  const waveform = document.getElementById("voiceAnimation");
  if (!core || !stage) return;
  const sync = () => {
    const on = core.getAttribute("aria-pressed") === "true" || stage.classList.contains("command-on");
    const speaking = stage.classList.contains("speaking") || waveform?.classList.contains("active");
    document.body.classList.toggle("voice-mode", on);
    document.body.classList.toggle("voice-speaking", !!speaking);
  };
  new MutationObserver(sync).observe(core, { attributes: true, attributeFilter: ["aria-pressed"] });
  new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ["class"] });
  if (waveform) new MutationObserver(sync).observe(waveform, { attributes: true, attributeFilter: ["class"] });
  sync();
})();
