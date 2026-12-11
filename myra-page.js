/* MYRA AI — independent companion page and animated Slavic-inspired digital avatar. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const openBtn = $("myraPageBtn");
  const page = $("myraPage");
  const closeBtn = $("myraPageClose");
  const voiceBtn = $("myraVoiceBtn");
  const powerBtn = $("myraPowerBtn");
  const status = $("myraPageStatus");
  const output = $("myraPageReply");
  if (!openBtn || !page) return;

  function notifyIssue(issue) {
    const message = "BOSS, GHOST CARTOON STUDIO-এর " + issue.memberName + " একটি সমস্যা জানিয়েছে: " + issue.details;
    open();
    if (output) output.textContent = message;
    if (status) status.textContent = "টিমের সমস্যা MYRA-কে জানানো হয়েছে";
    try { window.MinhajAIMain?.speak?.(message, "myra"); } catch (_) {}
    return message;
  }

  function open() {
    document.getElementById("cartoonTeamPage")?.setAttribute("hidden", "");
    document.getElementById("youtubeStudioPage")?.setAttribute("hidden", "");
    document.getElementById("bossPrivateRoomPage")?.setAttribute("hidden", "");
    const meetingDialog = document.getElementById("meetingDialog");
    if (meetingDialog?.open) meetingDialog.close();
    page.hidden = false;
    document.body.classList.add("myra-page-open");
    status.textContent = "MYRA ONLINE — BOSS-এর অপেক্ষায়";
    closeBtn?.focus();
    window.MyraCommander?.startClapWake?.();
  }
  function close() {
    window.MyraCommander?.stopClapWake?.();
    powerOff();
    page.hidden = true;
    document.body.classList.remove("myra-page-open");
  }
  function powerOff() {
    window.MyraCommander?.stop?.();
    window.MinhajAIMain?.stopListening?.();
    window.MinhajElevenLabs?.stop?.();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    page.classList.remove("myra-speaking");
    if (status) status.textContent = "MYRA POWER OFF";
    if (output) output.textContent = "MYRA বন্ধ আছে। আবার কমান্ড দিতে VOICE চাপুন।";
  }
  openBtn.addEventListener("click", open);
  closeBtn?.addEventListener("click", close);
  powerBtn?.addEventListener("click", powerOff);
  page.addEventListener("click", event => { if (event.target === page) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !page.hidden) close(); });
  window.MyraPage = Object.freeze({ open, close, notifyIssue, powerOff });
})();