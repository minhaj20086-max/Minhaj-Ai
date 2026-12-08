/* Command-box only authenticated feature coding flow. */
(() => {
  "use strict";
  const base = String(window.MINHAJ_AI_UPGRADE_ENDPOINT || "").replace(/\/plan\/?$/, "");
  let currentKey = "";
  let proposalId = null;
  const headers = () => ({ "Content-Type": "application/json", "X-Minhaj-Admin-Key": currentKey });
  async function request(path, body, timeout = 120000) {
    if (!base) throw new Error("Feature coder API endpoint configured নয়।");
    const response = await fetch(base + path, { method: "POST", headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Feature coding request ব্যর্থ হয়েছে।");
    return data;
  }
  window.MinhajFeatureCoder = Object.freeze({
    getKey: () => currentKey,
    async propose(command, key) {
      currentKey = String(key || "");
      if (!currentKey) throw new Error("BOSS ACCESS KEY প্রয়োজন।");
      const data = await request("/propose", { request: String(command || "") });
      const p = data.proposal;
      if (!p?.id) throw new Error("সার্ভার proposal ID দেয়নি।");
      proposalId = p.id;
      return { id: p.id, summary: String(p.title || "Feature proposal") + ": " + String(p.summary || ""), files: Array.isArray(p.files) ? p.files : [] };
    },
    async approve() {
      if (!proposalId || !currentKey) throw new Error("Pending proposal বা access key পাওয়া যায়নি।");
      const data = await request("/apply", { proposalId, approve: true }, 60000);
      proposalId = null;
      return { number: data.number, url: data.url, branch: data.branch };
    }
  });
})();
