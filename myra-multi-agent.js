/* MYRA MULTI-AGENT — lightweight parallel task coordinator */
(() => {
  "use strict";
  if (window.MyraMultiAgent) return;
  const agents = new Map(), jobs = new Map(), history = [];
  let sequence = 0;
  const api = {
    registerAgent(name, handler) {
      if (!name || typeof handler !== "function") throw new TypeError("Agent name and handler required");
      agents.set(name, handler); return true;
    },
    getSelectedAgents(names) { return (names || [...agents.keys()]).filter(name => agents.has(name)); },
    createJob(input, selectedNames) {
      const names = this.getSelectedAgents(selectedNames);
      const id = "job-" + (++sequence);
      const job = { id, input, agents: names, status: "queued", createdAt: Date.now(), results: [] };
      jobs.set(id, job); history.push({ id, input, agents: names, at: Date.now() }); return this.getJob(id);
    },
    async runJob(id, context = {}) {
      const job = jobs.get(id);
      if (!job) throw new Error("Job not found: " + id);
      if (!job.agents.length) throw new Error("No registered agents selected");
      job.status = "running";
      const settled = await Promise.allSettled(job.agents.map(async name => ({
        agent: name, result: await agents.get(name)(job.input, context)
      })));
      job.results = settled.map((item, i) => item.status === "fulfilled"
        ? { agent: item.value.agent, status: "fulfilled", result: item.value.result }
        : { agent: job.agents[i], status: "rejected", error: String(item.reason?.message || item.reason) });
      job.status = job.results.every(r => r.status === "fulfilled") ? "completed" :
        job.results.some(r => r.status === "fulfilled") ? "partial" : "failed";
      job.finishedAt = Date.now(); return this.getJob(id);
    },
    getJob(id) { const j = jobs.get(id); return j ? JSON.parse(JSON.stringify(j)) : null; },
    getHistory() { return history.slice(); },
    clearHistory() { history.length = 0; },
    emit(name, detail) { window.dispatchEvent(new CustomEvent("myra:agent:" + name, { detail })); }
  };
  window.MyraMultiAgent = api;
  console.info("MyraMultiAgent ready. Register agents before creating jobs.");
})();