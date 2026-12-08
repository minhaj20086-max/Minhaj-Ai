/* Command-box only authenticated feature coding flow. */
(() => {
  "use strict";
  const base = String(window.MINHAJ_AI_UPGRADE_ENDPOINT || "").replace(/\/plan\/?$/, "");

  let proposalId = null;
  let bossKey = "";

  function getBossKey() {
    if (bossKey) return bossKey;
    const entered = window.prompt("BOSS authentication key লিখুন। এটি Render-এর MINHAJ_ADMIN_TOKEN-এর সঙ্গে মিলতে হবে। Key শুধু এই অ্যাপের বর্তমান session-এর memory-তে থাকবে; কোথাও save হবে না।");
    if (!entered || !entered.trim()) throw new Error("BOSS authentication key ছাড়া GitHub-এ প্রস্তাব বা PR তৈরি করা যাবে না।");
    bossKey = entered.trim();
    return bossKey;
  }

  const headers = () => ({
    "Content-Type": "application/json",
    "X-Minhaj-Admin-Key": getBossKey()
  });
  async function request(path, body, timeout = 120000) {
    if (!base) throw new Error("Feature coder API endpoint configured নয়।");
    const response = await fetch(base + path, { method: "POST", headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { bossKey = ""; throw new Error("BOSS key সঠিক নয়। আবার চেষ্টা করুন।"); }
    if (response.status === 503 && /MINHAJ_ADMIN_TOKEN/.test(data.error || "")) throw new Error("Render Environment-এ MINHAJ_ADMIN_TOKEN সেট করা নেই। Server owner-কে এটি নিরাপদে সেট করতে হবে।");
    if (!response.ok) throw new Error(data.error || "Feature coding request ব্যর্থ হয়েছে।");
    return data;
  }
  window.MinhajFeatureCoder = Object.freeze({
    async propose(command) {
      if (!String(command || "").trim()) throw new Error("ফিচারের নির্দেশ লিখুন।");
      const data = await request("/propose", { request: String(command || "") });
      const p = data.proposal;
      if (!p?.id) throw new Error("সার্ভার proposal ID দেয়নি।");
      proposalId = p.id;
      return { id: p.id, summary: String(p.title || "Feature proposal") + ": " + String(p.summary || ""), files: Array.isArray(p.files) ? p.files : [] };
    },
    async approve() {
      if (!proposalId) throw new Error("Pending proposal পাওয়া যায়নি।");
      const data = await request("/apply", { proposalId, approve: true }, 60000);
      proposalId = null;
      return { number: data.number, url: data.url, branch: data.branch };
    }
  });
})();
