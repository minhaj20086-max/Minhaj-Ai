/* MINHAJ AI — right-side feature and coding request panel.
   Current backend endpoint creates a plan only; it does not write or deploy code.
*/
(() => {
  "use strict";
  const form = document.getElementById("featureCommandForm");
  if (!form) return;
  const input = document.getElementById("featureCommandInput");
  const submit = document.getElementById("featureCommandSubmit");
  const status = document.getElementById("featureCommandStatus");
  const result = document.getElementById("featureCommandResult");
  const endpoint = window.MINHAJ_AI_UPGRADE_ENDPOINT;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const request = String(input.value || "").trim();
    if (!request) { status.textContent = "BOSS, আগে কাজের নির্দেশ লিখুন।"; return; }
    if (!endpoint) { status.textContent = "ERROR — Upgrade API সেট করা নেই।"; return; }
    submit.disabled = true;
    status.textContent = "ANALYSING — MINHAJ কাজটি বুঝে পরিকল্পনা তৈরি করছে…";
    result.textContent = "অনুরোধ পাঠানো হচ্ছে…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request }),
        signal: AbortSignal.timeout(60000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "পরিকল্পনা তৈরি করা যায়নি।");
      result.textContent = String(data.reply || "কোনো পরিকল্পনা পাওয়া যায়নি।");
      status.textContent = "PLAN READY — পরিকল্পনা তৈরি হয়েছে; কোড এখনো পরিবর্তন হয়নি।";
      window.MyraMemory?.record?.("MINHAJ FEATURE COMMAND", "BOSS", request, "feature-request");
      window.MyraMemory?.record?.("MINHAJ FEATURE COMMAND", "MINHAJ AI", "পরিকল্পনা তৈরি হয়েছে; বাস্তব কোড পরিবর্তন হয়নি।", "feature-plan");
    } catch (error) {
      status.textContent = "FAILED — কাজের পরিকল্পনা তৈরি হয়নি: " + (error.message || "সার্ভার সমস্যা");
      result.textContent = "কোডে কোনো পরিবর্তন করা হয়নি। সার্ভার সংযোগ ও AI API configuration পরীক্ষা করুন।";
    } finally {
      submit.disabled = false;
    }
  });
})();
