/* MINHAJ AI — authenticated coding agent UI.
   The server generates a constrained patch; BOSS explicitly approves a GitHub PR.
*/
(() => {
  "use strict";
  const form = document.getElementById("featureCommandForm");
  if (!form) return;
  const keyInput = document.getElementById("featureAdminKey");
  const input = document.getElementById("featureCommandInput");
  const submit = document.getElementById("featureCommandSubmit");
  const approve = document.getElementById("featureCommandApprove");
  const status = document.getElementById("featureCommandStatus");
  const result = document.getElementById("featureCommandResult");
  const base = String(window.MINHAJ_AI_UPGRADE_ENDPOINT || "").replace(/\/plan\/?$/, "");
  let currentProposalId = null;
  let currentKey = "";
  const authHeaders = () => ({ "Content-Type": "application/json", "X-Minhaj-Admin-Key": currentKey });
  const showError = error => {
    status.textContent = "FAILED — " + (error.message || "সার্ভার সমস্যা");
    result.textContent = "কোনো কোড জমা হয়নি। Access key, GitHub token ও AI API configuration পরীক্ষা করুন।";
  };
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const request = String(input.value || "").trim();
    currentKey = String(keyInput.value || "");
    if (!request || !currentKey) { status.textContent = "BOSS, নির্দেশ ও access key দিন।"; return; }
    if (!base) { status.textContent = "ERROR — Upgrade API সেট করা নেই।"; return; }
    submit.disabled = true;
    approve.hidden = true;
    currentProposalId = null;
    status.textContent = "CODING AGENT ACTIVE — কোডের প্রস্তাব তৈরি হচ্ছে…";
    result.textContent = "MINHAJ অনুরোধ বিশ্লেষণ করছে…";
    try {
      const response = await fetch(base + "/propose", {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ request }),
        signal: AbortSignal.timeout(120000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Code proposal তৈরি হয়নি");
      const p = data.proposal;
      currentProposalId = p.id;
      const lines = ["প্রস্তাব: " + p.title, "", p.summary, "", "পরিবর্তনের ফাইল:",
        ...p.files.map(file => "• " + file.path + " (" + file.characters + " characters)\n" + file.preview),
        "", "পরীক্ষার পরিকল্পনা:", ...(p.tests || []).map(test => "• " + test),
        "", "এই পরিবর্তন এখনো GitHub-এ জমা হয়নি।"];
      result.textContent = lines.join("\n");
      status.textContent = "CODE PROPOSAL READY — BOSS review & approval required.";
      approve.hidden = false;
    } catch (error) { showError(error); }
    finally { submit.disabled = false; }
  });
  approve.addEventListener("click", async () => {
    if (!currentProposalId || !currentKey) return;
    approve.disabled = true;
    status.textContent = "BOSS APPROVAL RECEIVED — GitHub Pull Request তৈরি হচ্ছে…";
    try {
      const response = await fetch(base + "/apply", {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ proposalId: currentProposalId, approve: true }),
        signal: AbortSignal.timeout(60000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "GitHub PR তৈরি হয়নি");
      result.textContent += "\n\nSUCCESS — GitHub Pull Request #" + data.number +
        "\nBranch: " + data.branch + "\nFiles: " + data.files.join(", ") +
        "\nReview: " + data.url;
      status.textContent = "BOSS, কাজ হয়ে গেছে — কোড Pull Request-এ জমা হয়েছে। CI ও আপনার review বাকি; main-এ merge/deploy হয়নি।";
      const link = document.createElement("a");
      link.href = data.url; link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = "OPEN GITHUB PULL REQUEST";
      link.style.cssText = "display:block;margin-top:10px;color:#ffb9c1;overflow-wrap:anywhere";
      result.appendChild(link);
      currentProposalId = null;
    } catch (error) { showError(error); }
    finally { approve.disabled = false; }
  });
})();
