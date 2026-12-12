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

  // One unified MYRA conversation/command box. Replies and typed commands share this box.
  function installUnifiedBox() {
    if (page.querySelector("#myraUnifiedBox")) return;
    const box = document.createElement("textarea");
    box.id = "myraUnifiedBox";
    box.setAttribute("aria-label", "MYRA-কে কমান্ড দিন অথবা MYRA-র উত্তর দেখুন");
    box.setAttribute("placeholder", "এখানে MYRA-কে লিখুন…");
    box.rows = 5;
    box.autocomplete = "off";
    box.spellcheck = true;
    box.style.cssText = "display:block;width:100%;min-height:150px;box-sizing:border-box;resize:vertical;padding:14px;border:1px solid rgba(0,220,255,.55);border-radius:14px;background:rgba(2,14,32,.94);color:#e8fbff;font:inherit;line-height:1.55;outline:none;white-space:pre-wrap;";
    const send = document.createElement("button");
    send.type = "button";
    send.id = "myraUnifiedSend";
    send.textContent = "পাঠান";
    send.style.cssText = "display:block;margin-top:8px;padding:10px 22px;border:1px solid #00d9ff;border-radius:10px;background:#06314a;color:#e8fbff;font:inherit;";
    const wrap = document.createElement("section");
    wrap.id = "myraUnifiedComposer";
    wrap.style.cssText = "width:100%;margin-top:14px;";
    wrap.append(box, send);
    (output?.parentElement || page).append(wrap);
    // Keep legacy reply node for existing voice/team integrations, but remove its separate visual panel.
    if (output) {
      output.style.display = "none";
      const observer = new MutationObserver(() => {
        const reply = output.textContent.trim();
        if (!reply) return;
        const prior = box.value;
        if (!prior.endsWith(reply)) {
          box.value = (prior ? prior.replace(/\\n\\n> [^\\n]*$/, "") + "\\n\\n" : "") + reply + "\\n\\n> ";
          box.scrollTop = box.scrollHeight;
        }
      });
      observer.observe(output, {childList:true,subtree:true,characterData:true});
    }
    // Hide any additional text-entry surfaces inside MYRA; retain voice, power and close controls.
    page.querySelectorAll("input:not([type=hidden]), textarea, [contenteditable=true]").forEach(el => {
      if (el !== box) el.style.display = "none";
    });
    let busy = false;
    async function submit() {
      if (busy) return;
      const raw = box.value;
      const marker = raw.lastIndexOf("\\n\\n> ");
      const command = (marker >= 0 ? raw.slice(marker + 4) : raw).trim();
      if (!command) return;
      busy = true;
      box.value = raw.slice(0, marker >= 0 ? marker : 0) + (marker >= 0 ? "" : "") + "\\n> " + command + "\\n\\nMYRA: ভাবছি…\\n\\n> ";
      box.scrollTop = box.scrollHeight;
      if (status) status.textContent = "MYRA নির্দেশটি প্রক্রিয়া করছে…";
      try {
        const handled = await window.MyraCommander?.execute?.(command);
        if (!handled) {
          const answer = await window.MinhajAIMain?.answerUser?.(command);
          const reply = answer || "BOSS, নির্দেশটি পেয়েছি।";
          if (output) output.textContent = reply;
          else box.value = box.value.replace("MYRA: ভাবছি…", "MYRA: " + reply);
          try { window.MinhajAIMain?.speak?.(reply, "myra"); } catch (_) {}
        }
      } catch (error) {
        const reply = "BOSS, দুঃখিত—" + (error?.message || "কমান্ডটি সম্পন্ন করা যায়নি।");
        if (output) output.textContent = reply;
        else box.value = box.value.replace("MYRA: ভাবছি…", "MYRA: " + reply);
      } finally {
        busy = false;
        if (!box.value.endsWith("> ")) box.value += "\\n\\n> ";
        box.focus();
        box.scrollTop = box.scrollHeight;
      }
    }
    send.addEventListener("click", submit);
    box.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); }
    });
    box.value = "MYRA: BOSS, আমি প্রস্তুত। এখানেই কথা বলুন বা কমান্ড দিন।\\n\\n> ";
  }
  installUnifiedBox();
\n  window.MyraPage = Object.freeze({ open, close, notifyIssue, powerOff });
})();