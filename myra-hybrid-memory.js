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
    return {
      ok: local.ok, mode: "device-local-resource-manager", local,
      pairedDevices: [], peerComputeReady: false,
      note: "ফোন ও PC-র RAM আলাদা OS-এ থাকে। দুই ডিভাইসের RAM একত্রে ব্যবহার করতে উভয় পাশে companion worker ও নিরাপদ network pairing লাগবে।"
    };
  }

  async function planTask(estimatedMB = 128) {
    const requested = clamp(Number(estimatedMB) || 128, 1, 8192);
    const status = await getStatus();
    const local = status.local;
    if (!local.ok) return { route: "cloud", reason: local.reason || "RAM তথ্য পাওয়া যায়নি।", requestedMB: requested };
    if (!local.lowMemory && local.safeAvailableMB >= requested)
      return { route: "local", device: local.device, requestedMB: requested, budgetMB: local.safeAvailableMB };
    return { route: "cloud", requestedMB: requested, reason: "নিরাপদ local RAM বাজেট যথেষ্ট নয়।" };
  }

  window.MyraHybridMemory = Object.freeze({ getStatus, planTask, snapshot });
  console.info("[MYRA] Hybrid memory controller ready (safe local budgeting).");
})();
