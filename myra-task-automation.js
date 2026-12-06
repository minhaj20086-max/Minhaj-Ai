/* MYRA TASK AUTOMATION — runs only explicitly registered actions */
(() => {
  "use strict";
  if (window.MyraAutomation) return;
  const actions = new Map(), tasks = new Map(), history = [];
  let sequence = 0;
  const api = {
    registerAction(name, handler) {
      if (!name || typeof handler !== "function") throw new TypeError("A named function is required");
      actions.set(name, handler); return true;
    },
    createTask(name, steps = []) {
      const id = "task-" + (++sequence);
      tasks.set(id, { id, name: name || id, steps: Array.isArray(steps) ? steps : [], status: "ready", progress: 0, createdAt: Date.now() });
      return this.getTask(id);
    },
    async runTask(taskId, context = {}) {
      const task = tasks.get(taskId);
      if (!task) throw new Error("Task not found: " + taskId);
      if (task.status === "running") return this.getTask(taskId);
      task.status = "running"; task.error = null;
      try {
        for (let i = task.progress; i < task.steps.length; i++) {
          if (task.status === "paused") return this.getTask(taskId);
          const step = task.steps[i], handler = actions.get(step.action);
          if (!handler) throw new Error("Action not registered: " + step.action);
          await handler(step.args || {}, context);
          task.progress = i + 1;
          history.push({ taskId, step: i + 1, at: Date.now(), status: "done" });
        }
        task.status = "completed";
      } catch (error) { task.status = "failed"; task.error = error.message; throw error; }
      return this.getTask(taskId);
    },
    pauseTask(id) { const t = tasks.get(id); if (!t || t.status !== "running") return false; t.status = "paused"; return true; },
    resumeTask(id, context) { const t = tasks.get(id); if (!t || t.status !== "paused") return Promise.reject(new Error("Task is not paused")); t.status = "ready"; return this.runTask(id, context); },
    getProgress(id) { const t = tasks.get(id); return t ? { completed: t.progress, total: t.steps.length, percent: t.steps.length ? Math.round(t.progress / t.steps.length * 100) : 100 } : null; },
    getTask(id) { const t = tasks.get(id); return t ? JSON.parse(JSON.stringify(t)) : null; },
    getAllTasks() { return [...tasks.values()].map(t => this.getTask(t.id)); },
    getHistory() { return history.slice(); },
    deleteTask(id) { return tasks.delete(id); },
    clearHistory() { history.length = 0; }
  };
  window.MyraAutomation = api;
  console.info("MyraAutomation ready. Register safe actions before running tasks.");
})();