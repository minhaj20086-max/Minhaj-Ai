/* ==================================================
   MINHAJ AI TASK ORCHESTRATOR
   Routes requests to specialist AI providers, collects
   their proposals, and waits for Minhaj's approval.
   Provider adapters must be connected by the app/backend.
================================================== */
(() => {
  "use strict";
  if (window.MinhajAITaskOrchestrator) return;

  const providers = new Map();
  const sessions = new Map();
  let nextId = 0;

  const specialties = [
    { id: "coding", title: "Coding AI", keywords: ["code", "কোড", "program", "প্রোগ্রাম", "bug", "বাগ", "website", "ওয়েবসাইট", "app", "অ্যাপ", "software", "সফটওয়্যার", "html", "css", "javascript", "python"] },
    { id: "research", title: "Research AI", keywords: ["research", "তথ্য খুঁজ", "গবেষণা", "তুলনা", "compare", "খোঁজ", "latest", "সর্বশেষ"] },
    { id: "writing", title: "Writing AI", keywords: ["write", "লিখ", "চিঠি", "ইমেইল", "email", "গল্প", "অনুবাদ", "translate", "পোস্ট"] },
    { id: "design", title: "Design AI", keywords: ["design", "ডিজাইন", "ছবি", "image", "logo", "লোগো", "ui", "ইন্টারফেস", "dashboard", "ড্যাশবোর্ড"] },
    { id: "planning", title: "Planning AI", keywords: ["plan", "পরিকল্পনা", "schedule", "রুটিন", "ব্যবস্থা", "ধাপ", "organize"] },
    { id: "general", title: "General AI", keywords: [] }
  ];

  function classify(task) {
    const text = String(task || "").toLocaleLowerCase();
    const matches = specialties
      .filter(s => s.id !== "general" && s.keywords.some(k => text.includes(k)))
      .map(s => s.id);
    return matches.length ? [...new Set(matches)] : ["general"];
  }

  const api = {
    registerProvider(id, handler, info = {}) {
      if (!id || typeof handler !== "function") throw new TypeError("Provider id and async handler are required");
      providers.set(id, { handler, info: { name: info.name || id, model: info.model || "not specified" } });
      return true;
    },
    unregisterProvider(id) { return providers.delete(id); },
    listProviders() {
      return [...providers.entries()].map(([id, p]) => ({ id, ...p.info }));
    },
    analyze(task) {
      const text = String(task || "").trim();
      if (!text) throw new Error("আগে কাজটি লিখতে হবে।");
      const suggested = classify(text);
      return {
        task: text,
        suggestedAgents: suggested,
        connectedAgents: suggested.filter(id => providers.has(id)),
        missingAgents: suggested.filter(id => !providers.has(id)),
        needsClarification: text.length < 12,
        approvalRequired: true
      };
    },
    async delegate(task, selectedAgents) {
      const analysis = this.analyze(task);
      const chosen = Array.isArray(selectedAgents) && selectedAgents.length
        ? [...new Set(selectedAgents)]
        : analysis.suggestedAgents;
      const id = "proposal-" + (++nextId);
      const session = {
        id, task: analysis.task, selectedAgents: chosen,
        status: "working", createdAt: new Date().toISOString(),
        results: [], approval: "pending"
      };
      sessions.set(id, session);

      const outcomes = await Promise.allSettled(chosen.map(async agentId => {
        const provider = providers.get(agentId);
        if (!provider) throw new Error("এই AI এখনো সংযুক্ত নয়: " + agentId);
        return { agent: agentId, ...provider.info, proposal: await provider.handler(analysis.task, { sessionId: id, analysis }) };
      }));
      session.results = outcomes.map((outcome, index) => outcome.status === "fulfilled"
        ? { agent: chosen[index], status: "completed", proposal: outcome.value.proposal }
        : { agent: chosen[index], status: "unavailable", error: String(outcome.reason?.message || outcome.reason) });
      session.status = session.results.some(r => r.status === "completed") ? "ready_for_review" : "no_ai_connected";
      session.analysis = analysis;
      window.dispatchEvent(new CustomEvent("minhaj-ai:task-proposals-ready", { detail: this.getSession(id) }));
      return this.getSession(id);
    },
    getSession(id) {
      const value = sessions.get(id);
      return value ? JSON.parse(JSON.stringify(value)) : null;
    },
    listSessions() { return [...sessions.keys()].map(id => this.getSession(id)); },
    approve(id) {
      const session = sessions.get(id);
      if (!session) throw new Error("Proposal not found");
      if (session.status !== "ready_for_review") throw new Error("কোনো প্রস্তুত প্রস্তাব নেই");
      session.approval = "approved";
      session.approvedAt = new Date().toISOString();
      window.dispatchEvent(new CustomEvent("minhaj-ai:task-approved", { detail: this.getSession(id) }));
      return this.getSession(id);
    },
    reject(id, reason = "") {
      const session = sessions.get(id);
      if (!session) return false;
      session.approval = "rejected";
      session.rejectionReason = String(reason);
      window.dispatchEvent(new CustomEvent("minhaj-ai:task-rejected", { detail: this.getSession(id) }));
      return this.getSession(id);
    },
    // Intentionally no automatic file editing, command execution or installation.
    // The app must implement a separate, permission-checked action after approval.
    getStatus() {
      return {
        registeredProviders: this.listProviders(),
        pendingReviews: [...sessions.values()].filter(s => s.approval === "pending" && s.status === "ready_for_review").length,
        totalSessions: sessions.size
      };
    }
  };

  window.MinhajAITaskOrchestrator = api;
  console.info("MINHAJ AI Task Orchestrator ready; connect provider adapters to delegate real AI work.");
})();