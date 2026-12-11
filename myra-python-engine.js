/* MYRA Python Engine — local Pyodide runtime controller. */
(() => {
  "use strict";
  if (window.MyraPython) return;
  let worker = null;
  let sequence = 0;
  const pending = new Map();
  const timeoutMs = 12000;
  const workerUrl = new URL("myra-python-worker.js", document.baseURI);
  function stopWorker(reason) {
    if (worker) worker.terminate();
    worker = null;
    for (const [id, job] of pending) {
      clearTimeout(job.timer);
      job.reject(new Error(reason || "Python runtime reset"));
      pending.delete(id);
    }
  }
  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker(workerUrl);
    worker.onmessage = event => {
      const message = event.data || {};
      const job = pending.get(message.id);
      if (!job) return;
      clearTimeout(job.timer);
      pending.delete(message.id);
      job.resolve(message);
    };
    worker.onerror = event => {
      const message = event.message || "Python worker failed";
      stopWorker(message);
    };
    return worker;
  }
  function request(payload) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        stopWorker("Python কোড ১২ সেকেন্ডের বেশি চলেছে; নিরাপত্তার জন্য থামানো হয়েছে।");
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      try { ensureWorker().postMessage({ ...payload, id }); }
      catch (error) { clearTimeout(timer); pending.delete(id); reject(error); }
    });
  }
  const api = Object.freeze({
    run(code) {
      if (typeof code !== "string" || !code.trim()) return Promise.reject(new Error("Python কোড লিখুন।"));
      if (code.length > 20000) return Promise.reject(new Error("একবারে সর্বোচ্চ ২০,০০০ অক্ষরের কোড চালানো যাবে।"));
      return request({ action: "run", code });
    },
    install(packageName) {
      const name = String(packageName || "").trim();
      if (!/^(numpy|pandas|matplotlib|scipy|sympy|scikit-learn)$/.test(name)) {
        return Promise.reject(new Error("লাইব্রেরিটি অনুমোদিত তালিকায় নেই।"));
      }
      return request({ action: "install", packageName: name });
    },
    stop() { stopWorker("Python execution বন্ধ করা হয়েছে।"); },
    get status() { return worker ? "ready" : "not-started"; }
  });
  window.MyraPython = api;
})();
