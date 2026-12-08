/* Assistant mode: MYRA is active by default; MINHAJ mode pauses MYRA voice/listening. */
(() => {
  "use strict";
  const button = document.getElementById("assistantModeToggle");
  if (!button) return;
  const KEY = "minhaj-assistant-mode";
  const getMode = () => localStorage.getItem(KEY) === "minhaj" ? "minhaj" : "myra";
  function paint() {
    const myra = getMode() === "myra";
    button.textContent = myra ? "MYRA ACTIVE" : "MINHAJ ACTIVE";
    button.setAttribute("aria-pressed", String(!myra));
    button.dataset.mode = myra ? "myra" : "minhaj";
    document.body.classList.toggle("minhaj-owner-mode", !myra);
    document.body.classList.toggle("myra-active-mode", myra);
  }
  function setMode(mode) {
    localStorage.setItem(KEY, mode === "minhaj" ? "minhaj" : "myra");
    if (mode === "minhaj") {
      window.MyraPage?.powerOff?.();
      window.MyraPage?.close?.();
      window.MyraCommander?.stop?.();
      window.MinhajAIMain?.stopListening?.();
      window.MinhajElevenLabs?.stop?.();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      const status = document.getElementById("mainStatus");
      if (status) status.textContent = "MINHAJ MODE ACTIVE — MYRA VOICE OFF";
    } else {
      const status = document.getElementById("mainStatus");
      if (status) status.textContent = "MYRA ACTIVE — BOSS, আপনার কমান্ড দিন";
      const reply = document.getElementById("myraPageReply");
      if (reply) reply.textContent = "আমি MYRA। আবার আপনার সঙ্গে কথা বলার জন্য প্রস্তুত।";
    }
    paint();
  }
  button.addEventListener("click", () => setMode(getMode() === "myra" ? "minhaj" : "myra"));
  window.MinhajAssistantMode = Object.freeze({ getMode, setMode, isMyraActive: () => getMode() === "myra" });
  paint();
})();