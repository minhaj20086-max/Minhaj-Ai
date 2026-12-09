/* MINHAJ AI — Safe Auto Code Repair bridge
 * Browser-side coordinator only. GitHub credentials and repository writes
 * must remain on the authenticated backend; never put tokens in this file.
 */
(function (global) {
  "use strict";
  if (global.MinhajAutoCodeRepair) return;

  const config = () => ({
    endpoint: String(global.MINHAJ_AI_CODE_REPAIR_ENDPOINT || "").replace(/\/$/, "")
  });

  async function request(path, payload, signal) {
    const { endpoint } = config();
    if (!endpoint) {
      throw new Error("Code Repair backend is not configured. Set MINHAJ_AI_CODE_REPAIR_ENDPOINT on the app.");
    }
    const response = await fetch(endpoint + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify(payload || {}),
      signal
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok || data.ok === false) {
      throw new Error(String(data.error || ("Code Repair API failed: HTTP " + response.status)));
    }
    return data;
  }

  async function inspect(input, options) {
    const source = String(input?.source || "");
    if (!source.trim()) throw new Error("যে কোড পরীক্ষা করতে হবে সেটি দিন।");
    return request("/inspect", {
      repository: String(input.repository || ""),
      branch: String(input.branch || "main"),
      path: String(input.path || ""),
      source,
      error: String(input.error || "")
    }, options?.signal);
  }

  async function test(input, options) {
    if (!input?.reviewId) throw new Error("প্রথমে কোড পরীক্ষা করে reviewId নিন।");
    return request("/test", { reviewId: input.reviewId }, options?.signal);
  }

  async function apply(input, options) {
    if (!input?.reviewId) throw new Error("প্রথমে একটি verified review তৈরি করুন।");
    if (input.approved !== true) {
      throw new Error("পরিবর্তন করার আগে BOSS-এর স্পষ্ট অনুমতি প্রয়োজন।");
    }
    if (input.testsPassed !== true) {
      throw new Error("সব পরীক্ষা সফল না হওয়া পর্যন্ত পরিবর্তন প্রয়োগ করা যাবে না।");
    }
    return request("/apply", {
      reviewId: input.reviewId,
      approved: true,
      createBackup: true
    }, options?.signal);
  }

  async function rollback(input, options) {
    if (!input?.operationId) throw new Error("Rollback operationId পাওয়া যায়নি।");
    if (input.approved !== true) {
      throw new Error("Rollback করার আগে BOSS-এর অনুমতি প্রয়োজন।");
    }
    return request("/rollback", {
      operationId: input.operationId,
      approved: true
    }, options?.signal);
  }

  function getStatus() {
    return {
      configured: !!config().endpoint,
      safeMode: true,
      writesRequireApproval: true,
      testsRequiredBeforeApply: true,
      credentialsInBrowser: false
    };
  }

  global.MinhajAutoCodeRepair = Object.freeze({
    version: "1.0.0",
    inspect,
    test,
    apply,
    rollback,
    getStatus
  });
})(window);
