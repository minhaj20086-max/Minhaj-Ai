/* MINHAJ AI — Startup Self-Check & Health Dashboard
 * Read-only diagnostics. No files, settings, or network data are changed.
 */
(() => {
  "use strict";
  if (window.MinhajHealthDashboard) return;

  const dialog = () => document.getElementById("minhajHealthDialog");
  const reportNode = () => document.getElementById("minhajHealthReport");
  const statusNode = () => document.getElementById("minhajHealthStatus");

  function runStartupCheck() {
    const health = window.MinhajAISystemHealth;
    if (!health || typeof health.run !== "function") {
      return { overall: "not_ready", ready: 0, total: 1, percentage: 0,
        results: [{ label: "System Health module", status: "needs_attention",
          advice: "myra-system-health.js লোড হয়নি।" }] };
    }
    try { return health.run(); }
    catch (error) {
      return { overall: "not_ready", ready: 0, total: 1, percentage: 0,
        results: [{ label: "Startup self-check", status: "needs_attention",
          advice: String(error && error.message || error) }] };
    }
  }

  function render() {
    const report = runStartupCheck();
    const root = reportNode();
    if (!root) return report;
    root.replaceChildren();
    const summary = document.createElement("p");
    summary.className = "minhaj-health-summary";
    summary.textContent = "প্রস্তুত: " + report.ready + "/" + report.total +
      " (" + report.percentage + "%) — " +
      (report.overall === "healthy" ? "সব পরীক্ষা ঠিক আছে" : "কিছু বিষয় পরীক্ষা করা দরকার");
    root.append(summary);

    (report.results || []).forEach(item => {
      const row = document.createElement("article");
      row.className = "minhaj-health-item";
      const heading = document.createElement("strong");
      const ok = item.status === "ready" || item.status === "configured";
      heading.textContent = (ok ? "✓ " : "⚠ ") + item.label;
      const detail = document.createElement("p");
      detail.textContent = item.detail || item.advice || (ok ? "চালু আছে" : "আরও পরীক্ষা প্রয়োজন");
      row.append(heading, detail);
      root.append(row);
    });
    if (statusNode()) statusNode().textContent = "শেষ পরীক্ষা: " + new Date(report.checkedAt || Date.now()).toLocaleString();
    return report;
  }

  function open() {
    render();
    const target = dialog();
    if (target && !target.open) target.showModal();
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Startup self-check is informational only; it never blocks app startup.
    const report = runStartupCheck();
    document.documentElement.dataset.minhajHealth = report.overall;
    const openButton = document.getElementById("minhajHealthOpen");
    const closeButton = document.getElementById("minhajHealthClose");
    const refreshButton = document.getElementById("minhajHealthRefresh");
    if (openButton) openButton.addEventListener("click", open);
    if (closeButton) closeButton.addEventListener("click", () => dialog()?.close());
    if (refreshButton) refreshButton.addEventListener("click", render);
  });

  window.MinhajHealthDashboard = { run: runStartupCheck, render, open };
})();
