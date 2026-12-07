/* MINHAJ AI — Safe In-App Feature Runtime
 * Lets MINHAJ AI create small, declarative features that genuinely run in-app.
 * Generated JavaScript is NEVER evaluated. Only the allowlisted actions below run.
 * Every feature requires an explicit BOSS approval before installation.
 */
(() => {
  "use strict";
  if (window.MinhajFeatureRuntime) return;

  const KEY = "minhaj-ai-installed-safe-features-v1";
  const PENDING_KEY = "minhaj-ai-pending-safe-feature-v1";
  const MAX_FEATURES = 40;
  const MAX_TRIGGERS = 8;
  const $ = id => document.getElementById(id);
  const read = key => {
    try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value; }
    catch (_) { return null; }
  };
  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const installed = () => {
    const value = read(KEY);
    return Array.isArray(value) ? value : [];
  };
  const pending = () => read(PENDING_KEY);

  function cleanText(value, max) {
    return String(value == null ? "" : value).trim().slice(0, max);
  }

  function validateManifest(raw) {
    let source = String(raw || "").trim();
    source = source.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    const start = source.indexOf("{");
    const end = source.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("AI সঠিক feature manifest দেয়নি।");
    const data = JSON.parse(source.slice(start, end + 1));
    const name = cleanText(data.name, 70);
    const description = cleanText(data.description, 240);
    const triggers = Array.isArray(data.triggers)
      ? [...new Set(data.triggers.map(item => cleanText(item, 80).toLowerCase()).filter(item => item.length >= 2))]
      : [];
    if (!name || !description || !triggers.length || triggers.length > MAX_TRIGGERS) {
      throw new Error("Feature-এর নাম, বর্ণনা ও ১–৮টি trigger প্রয়োজন।");
    }
    const action = data.action || {};
    let safeAction;
    if (action.type === "show-message") {
      const message = cleanText(action.message, 1000);
      if (!message) throw new Error("show-message action-এ message নেই।");
      safeAction = { type: "show-message", message };
    } else if (action.type === "save-note") {
      const title = cleanText(action.title, 100);
      const content = cleanText(action.content, 2000);
      if (!title || !content) throw new Error("save-note action-এ title ও content প্রয়োজন।");
      safeAction = { type: "save-note", title, content };
    } else if (action.type === "set-theme" && ["dark", "light"].includes(action.theme)) {
      safeAction = { type: "set-theme", theme: action.theme };
    } else if (action.type === "show-time") {
      safeAction = { type: "show-time" };
    } else {
      throw new Error("এই action নিরাপদ allowlist-এ নেই। অনুমোদিত: show-message, save-note, set-theme, show-time।");
    }
    return {
      version: 1,
      id: "feature-" + (window.crypto?.randomUUID?.() || Date.now()),
      name, description, triggers, action: safeAction,
      createdAt: new Date().toISOString(),
      status: "pending-approval"
    };
  }

  function extractManifest(reply) {
    const text = String(reply || "");
    const marker = text.match(/\{[\s\S]*\}/);
    if (!marker) throw new Error("AI উত্তর থেকে feature JSON পাওয়া যায়নি।");
    return validateManifest(marker[0]);
  }

  function runFeature(feature) {
    const action = feature.action;
    if (action.type === "show-message") return action.message;
    if (action.type === "show-time") {
      return "এখন সময়: " + new Intl.DateTimeFormat("bn-BD", { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(new Date());
    }
    if (action.type === "save-note") {
      const key = "minhaj-ai-feature-notes-v1";
      const notes = read(key);
      const list = Array.isArray(notes) ? notes : [];
      list.unshift({ title: action.title, content: action.content, feature: feature.name, savedAt: new Date().toISOString() });
      save(key, list.slice(0, 100));
      return "ফিচারটি কাজ করেছে: “" + feature.name + "” — নোটটি MINHAJ AI-এর local storage-এ সেভ হয়েছে।";
    }
    if (action.type === "set-theme") {
      document.documentElement.dataset.theme = action.theme;
      localStorage.setItem("minhaj-theme", action.theme);
      return "ফিচারটি কাজ করেছে: " + (action.theme === "dark" ? "Dark" : "Light") + " theme চালু হয়েছে।";
    }
    throw new Error("অজানা action বন্ধ করা হয়েছে।");
  }

  function matchFeature(message) {
    const text = String(message || "").toLowerCase();
    return installed().find(feature =>
      feature.triggers.some(trigger => text === trigger || text.includes(trigger))
    ) || null;
  }

  async function createFeature(request, originalAsk) {
    if (pending()) throw new Error("আগের একটি feature এখনো অনুমোদনের অপেক্ষায় আছে। আগে সেটি অনুমোদন বা বাতিল করো।");
    const instruction = [
      "You are MINHAJ AI's safe in-app feature designer.",
      "Create ONE small, useful feature that can genuinely run inside the existing MINHAJ AI browser app.",
      "Return ONLY one valid JSON object. No markdown fences and no extra prose.",
      'Schema: {"name":"...","description":"...","triggers":["..."],"action":{"type":"show-message","message":"..."}}',
      "Allowed action types ONLY: show-message (message string), save-note (title and content strings), set-theme (theme dark or light), show-time (no extra fields).",
      "Do not return JavaScript, HTML, CSS, URLs, network calls, eval, imports, file operations, OS commands, or arbitrary code.",
      "Use 1 to 8 short Bengali or English trigger phrases that BOSS can type later to run this feature.",
      "Keep the feature directly relevant to this request. The app will validate it and ask BOSS for explicit approval before installation.",
      "User feature request: " + cleanText(request, 1200)
    ].join("\n");
    const result = await originalAsk(instruction);
    if (!result || !result.ok) throw new Error(result?.reply || "AI backend থেকে feature তৈরি হয়নি।");
    const feature = extractManifest(result.reply);
    save(PENDING_KEY, feature);
    return feature;
  }

  function approvePending() {
    const feature = pending();
    if (!feature) return { ok: false, message: "অনুমোদনের অপেক্ষায় কোনো feature নেই।" };
    const list = installed();
    if (list.length >= MAX_FEATURES) return { ok: false, message: "সর্বোচ্চ ৪০টি feature রাখা যাবে।" };
    if (list.some(item => item.name.toLowerCase() === feature.name.toLowerCase())) {
      localStorage.removeItem(PENDING_KEY);
      return { ok: false, message: "একই নামের feature আগে থেকেই ইনস্টল আছে।" };
    }
    feature.status = "installed";
    feature.installedAt = new Date().toISOString();
    list.unshift(feature);
    save(KEY, list);
    localStorage.removeItem(PENDING_KEY);
    return { ok: true, feature, message: "Feature MINHAJ AI-তে ইনস্টল হয়েছে। Trigger: " + feature.triggers.join(" / ") };
  }

  function rejectPending() {
    if (!pending()) return false;
    localStorage.removeItem(PENDING_KEY);
    return true;
  }

  const featureRequest = /(নিজের\s*(মধ্যে|মাঝে|জন্য)\s*(নতুন\s*)?ফিচার|নিজে\s*ফিচার\s*(তৈরি|যোগ|এড)|মিনহাজ\s*ai.?তে\s*ফিচার|add\s+(a\s+)?feature\s+to\s+(yourself|yourself)|create\s+(a\s+)?(new\s+)?feature\s+for\s+yourself|self.?upgrade)/i;
  const approval = /^(অনুমোদন|ইনস্টল করো|যুক্ত করো|এড করো|approve|install|yes,? install|confirm)$/i;
  const rejection = /^(বাতিল|না|reject|cancel)$/i;

  const api = {
    getInstalled: () => installed().map(item => ({ ...item })),
    getPending: () => pending(),
    approvePending,
    rejectPending,
    run: message => {
      const feature = matchFeature(message);
      return feature ? { handled: true, feature, message: runFeature(feature) } : null;
    }
  };
  window.MinhajFeatureRuntime = Object.freeze(api);

  // Intercept chat requests without adding any dashboard page or button.
  const originalAsk = window.MinhajAIChat?.ask;
  if (typeof originalAsk === "function") {
    window.MinhajAIChat.ask = async function (message, options) {
      const text = String(message || "").trim();
      const hasApproval = text.split(/\\r?\\n/).some(line => approval.test(line.trim()));
      const hasRejection = text.split(/\\r?\\n/).some(line => rejection.test(line.trim()));
      if (hasApproval) {
        const result = approvePending();
        return { ok: true, isCoding: false, reply: result.message };
      }
      if (hasRejection) {
        return { ok: true, isCoding: false, reply: rejectPending() ? "Pending feature বাতিল করা হয়েছে; কিছু ইনস্টল হয়নি।" : "বাতিল করার মতো pending feature নেই।" };
      }
      const matched = matchFeature(text);
      if (matched) return { ok: true, isCoding: false, reply: runFeature(matched) };
      if (!featureRequest.test(text)) return originalAsk.call(this, message, options);
      try {
        const feature = await createFeature(text, originalAsk.bind(this));
        return {
          ok: true, isCoding: false,
          reply: "MINHAJ AI একটি নতুন feature তৈরি করেছে।\nনাম: " + feature.name +
            "\nকাজ: " + feature.description +
            "\nTrigger: " + feature.triggers.join(" / ") +
            "\n\nইনস্টল করতে পরের মেসেজে শুধু “অনুমোদন” লিখো। বাতিল করতে “বাতিল” লিখো।"
        };
      } catch (error) {
        return { ok: false, isCoding: false, reply: "Feature তৈরি করা যায়নি: " + (error.message || "অজানা সমস্যা") };
      }
    };
  }
  console.log("MINHAJ AI Safe Feature Runtime loaded.");
})();
