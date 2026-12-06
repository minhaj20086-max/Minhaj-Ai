/* =========================================================
   MINHAJ AI SECURITY CENTER
   Permission gates, approval queue and audit trail.
   This module does not execute commands or edit files itself.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajAISecurity) return;

  const STORAGE_KEY = "minhaj-ai-security-v1";
  const allowedRisk = new Set(["low", "medium", "high", "critical"]);
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        permissions: value.permissions && typeof value.permissions === "object" ? value.permissions : {},
        requests: Array.isArray(value.requests) ? value.requests : [],
        audit: Array.isArray(value.audit) ? value.audit : []
      };
    } catch (_) {
      return { permissions: {}, requests: [], audit: [] };
    }
  };
  const save = state => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("minhaj-ai:security-updated", { detail: api.getStatus() }));
  };
  const id = () => window.crypto?.randomUUID?.() || (Date.now() + "-" + Math.random().toString(16).slice(2));
  const record = (state, event, detail) => {
    state.audit.unshift({ id: id(), event, detail: String(detail || ""), at: new Date().toISOString() });
    state.audit = state.audit.slice(0, 500);
  };

  const api = {
    // Permissions default to denied. The host app must still enforce them.
    setPermission(capability, enabled) {
      const key = String(capability || "").trim();
      if (!key) throw new Error("Capability name is required");
      const state = read();
      state.permissions[key] = !!enabled;
      record(state, "permission_changed", key + " = " + !!enabled);
      save(state);
      return !!enabled;
    },
    hasPermission(capability) {
      return read().permissions[String(capability || "")] === true;
    },
    listPermissions() { return { ...read().permissions }; },

    requestApproval({ agent = "unknown", action = "", description = "", risk = "medium", payload = null } = {}) {
      if (!action || !description) throw new Error("Action and description are required");
      if (!allowedRisk.has(risk)) throw new Error("Invalid risk level");
      const state = read();
      const request = {
        id: id(), agent: String(agent), action: String(action),
        description: String(description), risk, payload,
        status: "pending", createdAt: new Date().toISOString()
      };
      state.requests.unshift(request);
      record(state, "approval_requested", request.agent + ": " + request.action + " (" + risk + ")");
      save(state);
      window.dispatchEvent(new CustomEvent("minhaj-ai:approval-requested", { detail: request }));
      return request;
    },
    reviewApproval(requestId, decision, reason = "") {
      if (!["approved", "rejected"].includes(decision)) throw new Error("Decision must be approved or rejected");
      const state = read();
      const request = state.requests.find(item => item.id === requestId);
      if (!request) throw new Error("Approval request not found");
      if (request.status !== "pending") throw new Error("This request has already been reviewed");
      // High/critical actions always remain blocked by this generic client-side gate.
      // A trusted native host must implement any separate, audited execution path.
      if (decision === "approved" && ["high", "critical"].includes(request.risk)) {
        throw new Error("High/critical action: native host verification is required; this browser module cannot approve execution.");
      }
      request.status = decision;
      request.reviewedAt = new Date().toISOString();
      request.reason = String(reason);
      record(state, "approval_" + decision, request.agent + ": " + request.action);
      save(state);
      window.dispatchEvent(new CustomEvent("minhaj-ai:approval-reviewed", { detail: request }));
      return { ...request };
    },
    getRequests(status) {
      const requests = read().requests;
      return requests.filter(item => !status || item.status === status).map(item => ({ ...item }));
    },
    getAuditLog(limit = 100) {
      return read().audit.slice(0, Math.max(1, Math.min(500, Number(limit) || 100))).map(item => ({ ...item }));
    },
    getStatus() {
      const state = read();
      return {
        enabledPermissions: Object.keys(state.permissions).filter(key => state.permissions[key]),
        pendingApprovals: state.requests.filter(item => item.status === "pending").length,
        totalRequests: state.requests.length,
        auditEntries: state.audit.length,
        defaultPolicy: "deny"
      };
    },
    clearAuditLog() {
      const state = read();
      record(state, "audit_log_cleared", "User cleared the audit history");
      state.audit = state.audit.slice(0, 1);
      save(state);
    }
  };

  window.MinhajAISecurity = api;
  console.info("MINHAJ AI Security Center ready. All capabilities default to denied.");
})();