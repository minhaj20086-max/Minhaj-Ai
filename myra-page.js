/* MYRA AI — independent companion page and animated Slavic-inspired digital avatar. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const openBtn = $("myraPageBtn");
  const page = $("myraPage");
  const closeBtn = $("myraPageClose");
  const talkBtn = $("myraTalkBtn");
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
    page.hidden = false;
    document.body.classList.add("myra-page-open");
    status.textContent = "MYRA ONLINE — BOSS-এর অপেক্ষায়";
    closeBtn?.focus();
  }
  function close() {
    page.hidden = true;
    document.body.classList.remove("myra-page-open");
    window.MinhajElevenLabs?.stop?.();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  async function talk() {
    const greeting = "আসসালামু আলাইকুম BOSS। আমি MYRA। আপনাকে দেখে ভালো লাগছে। কীভাবে সাহায্য করতে পারি?";
    output.textContent = greeting;
    status.textContent = "MYRA কথা বলছে...";
    page.classList.add("myra-speaking");
    try {
      await window.MinhajAIMain?.speak?.(greeting);
    } finally {
      window.setTimeout(() => {
        page.classList.remove("myra-speaking");
        if (!page.hidden) status.textContent = "MYRA ONLINE";
      }, 500);
    }
  }
  openBtn.addEventListener("click", open);
  closeBtn?.addEventListener("click", close);
  talkBtn?.addEventListener("click", talk);
  page.addEventListener("click", event => { if (event.target === page) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !page.hidden) close(); });
  window.MyraPage = Object.freeze({ open, close, notifyIssue });
})();