/* MYRA Hybrid Memory Controller
 * Reads safe OS memory statistics on each device and budgets local workloads.
 * It never reserves all RAM or transfers raw memory between devices.
 */
(() => {
  "use strict";
  if (window.MyraHybridMemory) return;
  const MiB = 1024 * 1024;
  const LIMITS = Object.freeze({ android: 0.60, windows: 0.70, browser: 0.45 });
  const round = n => Math.round(Number(n) * 10) / 10;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  async function snapshot() {
    const desktop = window.MyraDesktop;
    if (desktop?.getMemoryInfo) {
      const data = await desktop.getMemoryInfo();
      if (data?.ok && Number.isFinite(data.totalBytes) && Number.isFinite(data.availableBytes))
        return normalize(data, "windows", "Windows PC");
    }
    const android = window.Capacitor?.Plugins?.MyraCommander;
    if (android?.getMemoryInfo) {
      const data = await android.getMemoryInfo();
      if (data?.ok && Number.isFinite(data.totalBytes) && Number.isFinite(data.availableBytes))
        return normalize(data, "android", "Android phone");
    }
    const totalGB = Number(navigator.deviceMemory) || 0;
    const jsHeap = performance?.memory;
    if (totalGB > 0) {
      const totalBytes = totalGB * 1024 * MiB;
      const usedHeapBytes = Number(jsHeap?.usedJSHeapSize) || 0;
      const heapLimitBytes = Number(jsHeap?.jsHeapSizeLimit) || totalBytes * 0.35;
      const availableBytes = Math.max(0, Math.min(totalBytes, totalBytes * 0.55, heapLimitBytes - usedHeapBytes));
      return normalize({ totalBytes, availableBytes, source: "browser-estimate" }, "browser", "Browser estimate");
    }
    return { ok: false, device: "Unknown device", reason: "এই ব্রাউজার প্রকৃত RAM তথ্য প্রকাশ করে না। Android APK বা Windows desktop app ব্যবহার করুন।" };
  }

  function normalize(raw, platform, device) {
    const totalBytes = Math.max(0, Number(raw.totalBytes) || 0);
    const availableBytes = clamp(Number(raw.availableBytes) || 0, 0, totalBytes);
    const usedBytes = Math.max(0, totalBytes - availableBytes);
    const ratio = LIMITS[platform] || LIMITS.browser;
    const safeBudgetBytes = Math.floor(totalBytes * ratio);
    const safeAvailableBytes = Math.min(availableBytes, safeBudgetBytes);
    return {
      ok: totalBytes > 0, device, platform,
      totalMB: round(totalBytes / MiB), availableMB: round(availableBytes / MiB),
      usedMB: round(usedBytes / MiB), usedPercent: round(usedBytes / totalBytes * 100),
      safeBudgetMB: round(safeBudgetBytes / MiB), safeAvailableMB: round(safeAvailableBytes / MiB),
      safeLimitPercent: Math.round(ratio * 100), lowMemory: raw.lowMemory === true,
      source: raw.source || "native-os", capturedAt: new Date().toISOString()
    };
  }

  async function getStatus() {
    const local = await snapshot();
    let peer = { ok:false, paired:false, reason:"এই ডিভাইসে কোনো PC pair করা নেই।" };
    const android = window.Capacitor?.Plugins?.MyraCommander;
    if (android?.getPairedPcMemoryInfo) {
      try {
        const result = await android.getPairedPcMemoryInfo();
        if (result?.ok && result.memory) peer = { ok:true, paired:true, ollamaEnabled:result.ollamaEnabled === true, ...normalize(result.memory, "windows", result.pcName || "Paired Windows PC") };
        else peer = { ok:false, paired:false };
      } catch (error) { peer = { ok:false, paired:true, reason:error.message || "Paired PC offline" }; }
    }
    const combinedSafeAvailableMB = (local.ok ? local.safeAvailableMB : 0) + (peer.ok ? peer.safeAvailableMB : 0);
    return {
      ok:local.ok, mode:"paired-device-resource-pool", local, peer, combinedSafeAvailableMB, peerComputeReady:peer.ok && peer.ollamaEnabled === true,
      note:peer.ok ? "ফোন ও paired PC-এর নিরাপদ RAM headroom একত্রে হিসাব করা হয়েছে। সমর্থিত কাজ PC worker-এ পাঠানো যায়; RAM physically merge হয় না।" : "PC pair করা নেই বা PC offline। ফোনের local RAM ব্যবহার হবে। দুই ডিভাইস একই Wi-Fi/LAN-এ থাকতে হবে।"
    };
  }

  async function runTextStats(input) {
    const android = window.Capacitor?.Plugins?.MyraCommander;
    if (!android?.runPcTextStats) throw new Error("Android companion bridge প্রয়োজন।");
    return android.runPcTextStats({ input:String(input || "") });
  }

  async function getPcOllamaModels() {
    const android = window.Capacitor?.Plugins?.MyraCommander;
    if (!android?.getPcOllamaModels) throw new Error("Android companion bridge প্রয়োজন।");
    const result = await android.getPcOllamaModels();
    return result.models || [];
  }

  async function runOllamaChat(model, prompt) {
    const android = window.Capacitor?.Plugins?.MyraCommander;
    if (!android?.runPcOllamaChat) throw new Error("Android companion bridge প্রয়োজন।");
    return android.runPcOllamaChat({ model:String(model || ""), prompt:String(prompt || "") });
  }
  async function planTask(estimatedMB = 128, taskType = "general") {
    const requested = clamp(Number(estimatedMB) || 128, 1, 8192);
    const status = await getStatus();
    const local = status.local;
    if (!local.ok) return { route: "cloud", reason: local.reason || "RAM তথ্য পাওয়া যায়নি।", requestedMB: requested };
    if (taskType === "ollama-chat" && status.peer?.ok && status.peer.ollamaEnabled && status.peer.safeAvailableMB >= requested)
      return { route: "peer", device: status.peer.device, requestedMB: requested, budgetMB: status.peer.safeAvailableMB };
    if (!local.lowMemory && local.safeAvailableMB >= requested)
      return { route: "local", device: local.device, requestedMB: requested, budgetMB: local.safeAvailableMB };
    if (taskType === "text-stats" && status.peer?.ok && status.peer.safeAvailableMB >= requested)
      return { route: "peer", device: status.peer.device, requestedMB: requested, budgetMB: status.peer.safeAvailableMB };
    return { route: "cloud", requestedMB: requested, reason: taskType === "text-stats" ? "নিরাপদ local বা paired PC RAM বাজেট যথেষ্ট নয়।" : "এই ধরনের কাজের PC offload adapter এখনো যুক্ত হয়নি।" };
  }

  window.MyraHybridMemory = Object.freeze({ getStatus, planTask, runTextStats, getPcOllamaModels, runOllamaChat, snapshot });
  console.info("[MYRA] Hybrid memory controller ready (safe local budgeting).");
})();
