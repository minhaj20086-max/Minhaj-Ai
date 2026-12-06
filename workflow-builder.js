/* =====================================
   MINHAJ AI WORKFLOW BUILDER
   Created by Minhaj Ahmed
===================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "minhaj-ai-workflows";

  const MinhajAIWorkflowBuilder = {
    workflows: [],
    actions: {},
    running: false,

    init() {
      this.load();
      return this;
    },

    load() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        this.workflows = Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        console.warn("MINHAJ AI: Could not load workflows.", error);
        this.workflows = [];
      }
      return this.workflows;
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.workflows));
        return true;
      } catch (error) {
        console.error("MINHAJ AI: Could not save workflows.", error);
        return false;
      }
    },

    create(name, description = "") {
      const cleanName = String(name || "").trim();
      if (!cleanName) throw new Error("Workflow name is required.");

      const workflow = {
        id: "workflow_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
        name: cleanName,
        description: String(description || ""),
        status: "draft",
        steps: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      this.workflows.unshift(workflow);
      this.save();
      this.emit("minhaj-ai:workflow-created", workflow);
      return workflow;
    },

    get(workflowId) {
      return this.workflows.find(item => item.id === workflowId) || null;
    },

    addStep(workflowId, action, input = {}, title = "") {
      const workflow = this.get(workflowId);
      if (!workflow) throw new Error("Workflow not found.");
      if (this.running) throw new Error("Cannot edit while a workflow is running.");

      const step = {
        id: "step_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
        action: String(action || "").trim(),
        title: String(title || action || "নতুন ধাপ"),
        input,
        status: "pending",
        result: null,
        error: null
      };

      if (!step.action) throw new Error("Step action is required.");
      workflow.steps.push(step);
      workflow.updatedAt = new Date().toISOString();
      this.save();
      this.emit("minhaj-ai:workflow-updated", workflow);
      return step;
    },

    removeStep(workflowId, stepId) {
      const workflow = this.get(workflowId);
      if (!workflow || this.running) return false;

      const index = workflow.steps.findIndex(step => step.id === stepId);
      if (index === -1) return false;

      workflow.steps.splice(index, 1);
      workflow.updatedAt = new Date().toISOString();
      this.save();
      this.emit("minhaj-ai:workflow-updated", workflow);
      return true;
    },

    moveStep(workflowId, stepId, direction) {
      const workflow = this.get(workflowId);
      if (!workflow || this.running) return false;

      const index = workflow.steps.findIndex(step => step.id === stepId);
      if (index === -1) return false;

      const newIndex = direction === "up" ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= workflow.steps.length) return false;

      const [step] = workflow.steps.splice(index, 1);
      workflow.steps.splice(newIndex, 0, step);

      workflow.updatedAt = new Date().toISOString();
      this.save();
      this.emit("minhaj-ai:workflow-updated", workflow);
      return true;
    },

    // Register an executable action
    registerAction(name, handler) {
      if (typeof handler !== "function") {
        throw new Error("Action must be a function.");
      }
      this.actions[name] = handler;
    },

    // Execute workflow steps sequentially
    async run(workflowId) {
      if (this.running) throw new Error("Another workflow is running.");

      const workflow = this.get(workflowId);
      if (!workflow || workflow.steps.length === 0) {
        throw new Error("Workflow is empty or unavailable.");
      }

      this.running = true;
      workflow.status = "running";
      this.save();

      try {
        for (const step of workflow.steps) {
          const handler = this.actions[step.action];

          if (!handler) {
            step.status = "unavailable";
            step.error = "Action not registered.";
            workflow.status = "needs_integration";
            break;
          }

          step.status = "running";
          this.save();

          this.emit("minhaj-ai:workflow-step", { workflow, step });

          try {
            step.result = await handler(step.input);
            step.status = "completed";
            step.error = null;
          } catch (error) {
            step.status = "failed";
            step.error = error && error.message ? error.message : "Action failed.";
            workflow.status = "failed";
            break;
          }

          this.save();
        }

        if (workflow.steps.every(step => step.status === "completed")) {
          workflow.status = "completed";
        }

        workflow.updatedAt = new Date().toISOString();
        this.save();
        this.emit("minhaj-ai:workflow-updated", workflow);
        return workflow;
      } finally {
        this.running = false;
      }
    },

    progress(workflowId) {
      const workflow = this.get(workflowId);
      if (!workflow || !workflow.steps.length) return 0;

      const completed = workflow.steps.filter(
        step => step.status === "completed"
      ).length;

      return Math.round(completed / workflow.steps.length * 100);
    },

    exportJSON(workflowId) {
      const workflow = this.get(workflowId);
      return workflow ? JSON.stringify(workflow, null, 2) : null;
    },

    importJSON(json) {
      const workflow = JSON.parse(json);
      if (!workflow || !Array.isArray(workflow.steps) ||
          typeof workflow.name !== "string") {
        throw new Error("Invalid workflow file.");
      }

      workflow.id = "workflow_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      workflow.status = "draft";
      workflow.steps = workflow.steps.map(step => ({
        id: "step_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
        action: String(step.action || ""),
        title: String(step.title || step.action || "ধাপ"),
        input: step.input ?? {},
        status: "pending",
        result: null,
        error: null
      }));

      this.workflows.unshift(workflow);
      this.save();
      this.emit("minhaj-ai:workflow-created", workflow);
      return workflow;
    },

    list() {
      return this.workflows;
    },

    delete(id) {
      if (this.running) return false;
      const before = this.workflows.length;
      this.workflows = this.workflows.filter(workflow => workflow.id !== id);
      if (this.workflows.length === before) return false;
      this.save();
      this.emit("minhaj-ai:workflow-deleted", { id });
      return true;
    },

    emit(eventName, detail) {
      window.dispatchEvent(new CustomEvent(eventName, { detail }));
    }
  };

  window.MinhajAIWorkflowBuilder = MinhajAIWorkflowBuilder.init();
  console.log("MINHAJ AI Workflow Builder Ready!");
})();
