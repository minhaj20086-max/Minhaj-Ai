/* MINHAJ AI — safe Feature Upgrade Planner
   Creates proposals and approval records; it never executes generated code.
*/
(() => {
  "use strict";
  const endpoint = window.MINHAJ_AI_UPGRADE_ENDPOINT;
  const queueKey = "minhaj-feature-upgrade-queue";
  const triggers = ["নতুন ফিচার যোগ","নতুন ফিচার এড","নতুন ai যোগ","নতুন এআই যোগ","ফিচার তৈরি কর","আপগ্রেড কর","upgrade feature","add a feature","add new ai","build a feature","নতুন ফিউচার"];
  const isRequest = message => triggers.some(term => String(message || "").toLowerCase().includes(term));
  const readQueue = () => { try { return JSON.parse(localStorage.getItem(queueKey) || "[]"); } catch (_) { return []; } };
  const saveQueue = items => localStorage.setItem(queueKey, JSON.stringify(items.slice(-100)));

  async function createProposal(request, activity, status) {
    if (!endpoint) throw new Error("Upgrade Planner endpoint সেট করা নেই।");
    if (status) status.textContent = "FEATURE REQUEST ANALYSING";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request }),
      signal: AbortSignal.timeout(60000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "পরিকল্পনা তৈরি করা যায়নি।");
    const proposal = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), request, reply: String(data.reply || "পরিকল্পনা পাওয়া যায়নি।"), createdAt: new Date().toISOString(), state: "proposed" };
    renderProposal(proposal, activity, status);
  }

  function renderProposal(proposal, activity, status) {
    if (!activity) return;
    const card = document.createElement("article");
    card.className = "command-log upgrade-proposal";
    const heading = document.createElement("strong");
    heading.textContent = "MINHAJ UPGRADE PLAN";
    const body = document.createElement("pre");
    body.textContent = proposal.reply;
    body.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:8px 0";
    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px";
    const approve = document.createElement("button");
    approve.type = "button"; approve.textContent = "✓ APPROVE PLAN";
    const reject = document.createElement("button");
    reject.type = "button"; reject.textContent = "✕ REJECT";
    [approve,reject].forEach(button => { button.style.cssText = "cursor:pointer;padding:7px 10px;border:1px solid #b52b3a;background:#160b10;color:#fff;border-radius:5px"; });
    approve.addEventListener("click", () => {
      const queue = readQueue();
      proposal.state = "approved-queued";
      proposal.approvedAt = new Date().toISOString();
      queue.push(proposal); saveQueue(queue);
      body.textContent += "\n\nSTATUS: APPROVED — IMPLEMENTATION QUEUED. কোড এখনো পরিবর্তন হয়নি; বাস্তবায়নের জন্য ফাইল-পরিবর্তন ও পরীক্ষা প্রয়োজন।";
      approve.disabled = true; reject.disabled = true;
      if (status) status.textContent = "UPGRADE PLAN APPROVED — QUEUED";
    });
    reject.addEventListener("click", () => {
      proposal.state = "rejected"; approve.disabled = true; reject.disabled = true;
      body.textContent += "\n\nSTATUS: REJECTED — কোনো কোড পরিবর্তন করা হয়নি।";
      if (status) status.textContent = "UPGRADE PLAN REJECTED";
    });
    actions.append(approve,reject); card.append(heading,body,actions);
    activity.prepend(card);
    while (activity.children.length > 5) activity.lastElementChild.remove();
    if (status) status.textContent = "UPGRADE PLAN READY — BOSS REVIEW REQUIRED";
  }

  window.MinhajUpgrade = Object.freeze({
    isRequest,
    async handle(request, activity, status) {
      if (!isRequest(request)) return false;
      try { await createProposal(request, activity, status); }
      catch (error) {
        const row = document.createElement("div");
        row.className = "command-log error";
        row.textContent = "UPGRADE ERROR: " + (error.message || "পরিকল্পনা তৈরি হয়নি");
        activity?.prepend(row);
        if (status) status.textContent = "UPGRADE PLANNER ERROR";
      }
      return true;
    },
    getApprovedQueue: readQueue
  });
})();
