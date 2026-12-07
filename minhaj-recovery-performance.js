/* MINHAJ AI — Crash Draft Recovery + Low Resource Mode
 * Keeps only a local unsent text draft. Never replays commands or tasks.
 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const DRAFT_KEY = "minhaj_crash_recovery_draft_v1";
  const LOW_KEY = "minhaj_low_resource_mode_v1";
  const MAX_AGE = 14 * 24 * 60 * 60 * 1000;
  const input = $("userInput");
  let saveTimer = null;
  function safeRead() {
    try {
      const data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data || typeof data !== "object" || typeof data.draft !== "string") return null;
      if (!Number.isFinite(data.savedAt) || Date.now() - data.savedAt > MAX_AGE) {
        localStorage.removeItem(DRAFT_KEY); return null;
      }
      return data;
    } catch (_) { return null; }
  }
  function saveDraft() {
    if (!input) return;
    const draft = input.value.slice(0, 5000);
    try {
      if (!draft.trim()) { localStorage.removeItem(DRAFT_KEY); return; }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ draft, savedAt: Date.now() }));
    } catch (_) { /* Recovery is best-effort and must never block typing. */ }
  }
  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 350);
  }
  function setLowResource(enabled) {
    document.documentElement.classList.toggle("minhaj-low-resource", enabled);
    try { localStorage.setItem(LOW_KEY, enabled ? "true" : "false"); } catch (_) {}
    const button = $("lowRamToggle");
    if (button) {
      button.textContent = enabled ? "ON" : "OFF";
      button.setAttribute("aria-pressed", String(enabled));
    }
    const status = $("crashRecoveryStatus");
    if (status) status.textContent = enabled
      ? "Low-Resource Mode চালু: ভারী animation ও visual effects কমানো হয়েছে।"
      : "Low-Resource Mode বন্ধ করা হয়েছে।";
    window.dispatchEvent(new CustomEvent("minhaj-low-resource-change", { detail: { enabled } }));
  }
  function renderRecovery() {
    const data = safeRead();
    const content = $("crashRecoveryContent");
    const restore = $("crashRecoveryRestore");
    if (!content) return;
    content.replaceChildren();
    if (!data || !data.draft.trim()) {
      const empty = document.createElement("p");
      empty.textContent = "কোনো সংরক্ষিত অসমাপ্ত draft পাওয়া যায়নি।";
      content.append(empty);
      if (restore) restore.disabled = true;
      return;
    }
    const preview = document.createElement("pre");
    preview.textContent = data.draft;
    const time = document.createElement("small");
    time.textContent = "শেষ সংরক্ষণ: " + new Date(data.savedAt).toLocaleString();
    content.append(preview, time);
    if (restore) restore.disabled = false;
  }
  function restoreDraft() {
    const data = safeRead();
    if (!data || !input) return;
    input.value = data.draft;
    input.focus();
    $("crashRecoveryDialog")?.close();
    const status = $("crashRecoveryStatus");
    if (status) status.textContent = "Draft ফিরিয়ে আনা হয়েছে। পাঠানোর আগে নিজে যাচাই করে নাও।";
  }
  function discardDraft() {
    if (!window.confirm("সংরক্ষিত অসমাপ্ত draft মুছে ফেলবে?")) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    renderRecovery();
    const status = $("crashRecoveryStatus");
    if (status) status.textContent = "Recovery draft মুছে ফেলা হয়েছে।";
  }
  function init() {
    input?.addEventListener("input", scheduleSave);
    // A submit means the draft is intentionally sent; clear only after submit event.
    $("minhajCommandForm")?.addEventListener("submit", () => {
      if (saveTimer) clearTimeout(saveTimer);
      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    });
    const enabled = (() => { try { return localStorage.getItem(LOW_KEY) === "true"; } catch (_) { return false; } })();
    setLowResource(enabled);
    $("lowRamToggle")?.addEventListener("click", () => {
      setLowResource(!document.documentElement.classList.contains("minhaj-low-resource"));
    });
    $("crashRecoveryOpen")?.addEventListener("click", () => {
      renderRecovery(); $("crashRecoveryDialog")?.showModal();
    });
    $("crashRecoveryClose")?.addEventListener("click", () => $("crashRecoveryDialog")?.close());
    $("crashRecoveryRestore")?.addEventListener("click", restoreDraft);
    $("crashRecoveryDiscard")?.addEventListener("click", discardDraft);
    const pending = safeRead();
    if (pending?.draft.trim()) {
      renderRecovery();
      // Non-blocking prompt: only show a dialog if the browser supports it.
      $("crashRecoveryDialog")?.showModal();
    }
  }
  window.MinhajRecoveryPerformance = Object.freeze({
    saveDraft,
    getDraft: () => safeRead()?.draft || "",
    setLowResource
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
