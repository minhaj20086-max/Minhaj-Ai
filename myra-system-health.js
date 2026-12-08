/* =========================================================
   MINHAJ AI SYSTEM HEALTH
   Runtime diagnostics for loaded modules and browser features.
   Reports status; does not modify files or send data externally.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajAISystemHealth) return;

  const checks = [
    { id: "chat", label: "AI Chat Bridge", test: () => !!window.MinhajAIChat?.ask, advice: "ai-chat-bridge.js লোড করো এবং backend endpoint কনফিগার করো।" },
    { id: "coding", label: "Coding Assistant", test: () => !!window.MinhajAICoding, advice: "coding-assistant.js লোড করো।" },
    { id: "memory", label: "Myra Memory", test: () => !!window.MyraMemory, advice: "myra-memory.js লোড করো।" },
    { id: "teacher", label: "AI Teacher", test: () => !!window.MyraTeacher, advice: "myra-ai-teacher.js লোড করো।" },
    { id: "emotion", label: "Emotional Companion", test: () => !!window.MyraEmotion, advice: "myra-emotional-companion.js লোড করো।" },
    { id: "multiAgent", label: "Multi-Agent Core", test: () => !!window.MyraMultiAgent, advice: "myra-multi-agent.js লোড করো।" },
    { id: "orchestrator", label: "AI Task Manager", test: () => !!window.MinhajAITaskOrchestrator, advice: "myra-ai-task-orchestrator.js লোড করো।" },
    { id: "teamDashboard", label: "AI Team Dashboard", test: () => !!window.MyraAITeamDashboard, advice: "myra-ai-team-dashboard.js লোড করো।" },
    { id: "featureIntegration", label: "Shared Feature Integration", test: () => !!window.MinhajFeatureIntegration, advice: "myra-feature-integration.js লোড করো।" },
    { id: "taskAutomation", label: "Task Automation", test: () => !!window.MyraAutomation, advice: "myra-task-automation.js লোড করো।" },
    { id: "productivity", label: "Productivity Kit", test: () => !!window.MyraProductivity, advice: "myra-productivity.js লোড করো।" },
    { id: "voiceStudio", label: "Voice Studio", test: () => !!window.MinhajVoiceStudio, advice: "myra-voice-studio.js লোড করো।" },
    { id: "musicProducer", label: "Music Producer", test: () => !!window.MinhajAIMusicProducer, advice: "myra-music-producer.js লোড করো।" },
    { id: "security", label: "Security Center", test: () => !!window.MinhajAISecurity, advice: "myra-ai-security-center.js লোড করো।" },
    { id: "workflow", label: "Workflow Builder", test: () => !!window.MinhajAIWorkflowBuilder, advice: "workflow-builder.js লোড করো।" },
    { id: "voiceRecognition", label: "Voice Recognition", test: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition), advice: "Chrome বা Edge ব্যবহার করো এবং মাইক্রোফোন অনুমতি দাও।" },
    { id: "voiceOutput", label: "Voice Output", test: () => "speechSynthesis" in window, advice: "এই পরিবেশে Speech Synthesis সমর্থিত নয়।" },
    { id: "notifications", label: "Browser Notifications", test: () => "Notification" in window, advice: "এই পরিবেশে Browser Notification সমর্থিত নয়।" },
    { id: "storage", label: "Local Storage", test: () => { try { const k = "__myra_health_test"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return true; } catch (_) { return false; } }, advice: "Browser storage permission বা private browsing setting পরীক্ষা করো।" }
  ];

  function run() {
    const results = checks.map(item => {
      let ok = false, error = "";
      try { ok = !!item.test(); } catch (e) { error = e.message || String(e); }
      return { id: item.id, label: item.label, status: ok ? "ready" : "needs_attention", advice: ok ? "" : item.advice, error };
    });
    const manager = window.MinhajAITaskOrchestrator;
    const providers = manager ? manager.listProviders() : [];
    const integration = window.MinhajFeatureIntegration;
    const registeredRoles = integration?.registeredProviders || [];
    results.push({
      id: "specialistProviders",
      label: "Specialist AI Providers",
      status: registeredRoles.length >= 6 ? "ready" : "needs_attention",
      detail: registeredRoles.length + "/6 roles registered",
      advice: registeredRoles.length >= 6 ? "" : "AI backend bridge এবং specialist integration লোডের ক্রম পরীক্ষা করো।"
    });
    const backendConfigured = !!window.MINHAJ_AI_CHAT_ENDPOINT;
    results.push({
      id: "aiProviders",
      label: "Connected AI Providers",
      status: providers.length ? "ready" : "needs_attention",
      detail: providers.length ? providers.map(p => p.name).join(", ") : "কোনো AI provider register করা হয়নি",
      advice: providers.length ? "" : "Backend-এ AI provider adapter যুক্ত করে registerProvider() কল করো।"
    });
    results.push({
      id: "backend",
      label: "AI Backend Endpoint",
      status: backendConfigured ? "configured" : "needs_attention",
      advice: backendConfigured ? "" : "নিরাপদ backend endpoint কনফিগার করো; API key frontend-এ রেখো না।"
    });
    const ready = results.filter(x => x.status === "ready" || x.status === "configured").length;
    return {
      app: "MINHAJ AI",
      checkedAt: new Date().toISOString(),
      ready,
      total: results.length,
      percentage: Math.round(ready / results.length * 100),
      overall: ready === results.length ? "healthy" : ready ? "partial" : "not_ready",
      results
    };
  }

  function render(container) {
    if (!(container instanceof Element)) throw new TypeError("একটি HTML container দিতে হবে");
    const report = run();
    const root = document.createElement("section");
    root.className = "minhaj-ai-health-report";
    root.style.cssText = "padding:16px;border:1px solid #3978c7;border-radius:14px;background:#071a33;color:#eaf4ff;font:14px/1.5 Arial,sans-serif";
    const title = document.createElement("h3");
    title.textContent = "MINHAJ AI — System Health";
    const summary = document.createElement("p");
    summary.textContent = "Ready: " + report.ready + "/" + report.total + " (" + report.percentage + "%)";
    const list = document.createElement("ul");
    list.style.cssText = "padding-left:20px";
    report.results.forEach(item => {
      const li = document.createElement("li");
      li.style.margin = "8px 0";
      const name = document.createElement("strong");
      name.textContent = item.label + ": " + (item.status === "ready" || item.status === "configured" ? "Ready" : "Needs attention");
      li.append(name);
      if (item.detail) li.append(document.createTextNode(" — " + item.detail));
      if (item.advice) {
        const advice = document.createElement("div");
        advice.style.cssText = "color:#ffd27d;font-size:12px";
        advice.textContent = item.advice;
        li.append(advice);
      }
      list.append(li);
    });
    const download = document.createElement("button");
    download.type = "button";
    download.textContent = "Download Diagnostic Report";
    download.style.cssText = "border:1px solid #3978c7;border-radius:8px;padding:9px 12px;background:#12366a;color:white;cursor:pointer";
    download.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "minhaj-ai-diagnostic-report.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    root.append(title, summary, list, download);
    container.replaceChildren(root);
    return report;
  }

  window.MinhajAISystemHealth = { run, render };
  console.info("MINHAJ AI System Health diagnostics ready.");
})();