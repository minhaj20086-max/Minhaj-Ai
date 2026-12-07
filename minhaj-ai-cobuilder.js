/* MINHAJ AI — Invisible AI Co-Builder
 * Internal code-only workflow. No dashboard page, panel, button, or DOM UI.
 * Generates a reviewed project bundle through the configured AI backend.
 * Generated code is never executed or written into the app automatically.
 */
(function (global) {
  "use strict";
  if (global.MinhajAICoBuilder) return;

  const STORAGE_KEY = "minhaj_ai_cobuilder_last_project_v1";
  const MAX_FILES = 40;
  const MAX_FILE_CHARS = 120000;
  const ALLOWED_EXT = /\.(html|css|js|mjs|cjs|json|md|txt|py|ts|tsx|jsx|yml|yaml|toml|svg)$/i;

  function cleanPath(value) {
    const path = String(value || "").replace(/\\/g, "/").trim();
    if (!path || path.startsWith("/") || /^[a-z]:/i.test(path)) return "";
    const parts = path.split("/");
    if (parts.some(part => !part || part === "." || part === "..")) return "";
    if (!ALLOWED_EXT.test(path)) return "";
    return path;
  }

  function parseProject(reply) {
    let raw = String(reply || "").trim();
    raw = raw.replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/i, "");
    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first < 0 || last <= first) throw new Error("AI থেকে সঠিক project JSON পাওয়া যায়নি।");
    const data = JSON.parse(raw.slice(first, last + 1));
    if (!data || !Array.isArray(data.files)) throw new Error("Project bundle-এ files তালিকা নেই।");
    if (data.files.length < 1 || data.files.length > MAX_FILES) throw new Error("ফাইলের সংখ্যা নিরাপদ সীমার বাইরে।");
    const seen = new Set();
    const files = data.files.map(item => {
      const path = cleanPath(item && item.path);
      const content = String(item && item.content != null ? item.content : "");
      if (!path || seen.has(path)) throw new Error("অবৈধ বা duplicate ফাইল path পাওয়া গেছে।");
      if (content.length > MAX_FILE_CHARS) throw new Error("একটি ফাইল অনুমোদিত আকারের চেয়ে বড়।");
      seen.add(path);
      return { path, content };
    });
    return {
      version: 1,
      name: String(data.name || "MINHAJ AI generated project").slice(0, 100),
      summary: String(data.summary || "").slice(0, 2000),
      files,
      generatedAt: new Date().toISOString(),
      reviewRequired: true,
      executionAllowed: false
    };
  }

  async function build(request) {
    const userRequest = String(request || "").trim();
    if (!userRequest) throw new Error("কী ধরনের AI সহযোগী তৈরি করতে হবে তা লিখতে হবে।");
    if (!global.MinhajAIChat || typeof global.MinhajAIChat.ask !== "function") {
      throw new Error("AI Backend bridge পাওয়া যায়নি।");
    }
    const instruction = [
      "তুমি MINHAJ AI-এর internal AI Co-Builder। ব্যবহারকারীর চাহিদা অনুযায়ী একটি নতুন AI assistant software project-এর source files তৈরি করো।",
      "শুধু বৈধ JSON দেবে; Markdown fence বা অতিরিক্ত লেখা নয়। Schema: {",
      '"name":"project name","summary":"short summary","files":[{"path":"relative/path.ext","content":"complete source code"}]}',
      "নিয়ম: সর্বোচ্চ 40টি ফাইল; path অবশ্যই relative এবং .., absolute path, drive letter ছাড়া; HTML/CSS/JS/TS/Python/JSON/Markdown/TXT/YAML/TOML/SVG ফাইল ব্যবহার করো।",
      "কোনো secret/API key hardcode করবে না। বিপজ্জনক shell command, credential theft, spyware, persistence, destructive action বা গোপন data collection তৈরি করবে না।",
      "কোনো generated code execute বা মূল MINHAJ AI source-এ নিজে থেকে install করবে না। README-তে setup, dependencies, নিরাপত্তা ও test steps দেবে।",
      "প্রজেক্টটি যতটা সম্ভব local-first ও free dependency-তে তৈরি করো। প্রয়োজনীয় backend/API না থাকলে স্পষ্ট placeholder ও setup নির্দেশনা দাও।",
      "ব্যবহারকারীর অনুরোধ: " + userRequest
    ].join("\n");
    const result = await global.MinhajAIChat.ask(instruction);
    if (!result || !result.ok) throw new Error((result && result.reply) || "AI Backend থেকে project তৈরি করা যায়নি।");
    const project = parseProject(result.reply);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(project)); }
    catch (_) { throw new Error("Project তৈরি হয়েছে, কিন্তু local storage-এ রাখা যায়নি। Export পুনরায় চেষ্টা করো।"); }
    return project;
  }

  function exportLastProject() {
    let project;
    try { project = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch (_) { project = null; }
    if (!project || !Array.isArray(project.files)) throw new Error("Export করার মতো কোনো project নেই।");
    const payload = JSON.stringify(project, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (String(project.name || "minhaj-ai-project").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 60) || "minhaj-ai-project") + ".project.json";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { name: project.name, files: project.files.length };
  }

  function getLastProject() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch (_) { return null; }
  }

  global.MinhajAICoBuilder = Object.freeze({
    build,
    exportLastProject,
    getLastProject,
    validateProject: parseProject
  });

  // Natural-language build requests are routed internally; no visible UI is added.
  const originalAsk = global.MinhajAIChat && global.MinhajAIChat.ask;
  if (typeof originalAsk === "function") {
    const buildPattern = /(নতুন\s+(ai|এআই)?\s*(সহযোগী|assistant|অ্যাসিস্ট্যান্ট|সফটওয়্যার|software)\s*(তৈরি|বানাও)|\b(build|create|generate)\s+(a\s+)?(new\s+)?(ai\s+)?(assistant|software|app)\b)/i;
    global.MinhajAIChat.ask = async function (message, options) {
      const text = String(message || "").trim();
      if (!buildPattern.test(text)) return originalAsk.call(this, message, options);
      try {
        const project = await build(text);
        let exportNote = "";
        try {
          const exported = exportLastProject();
          exportNote = "\nProject bundle download শুরু হয়েছে: " + exported.name + " (" + exported.files + "টি ফাইল)।";
        } catch (_) {
          exportNote = "\nProject local storage-এ রাখা হয়েছে; পরে MinhajAICoBuilder.exportLastProject() দিয়ে export করা যাবে।";
        }
        return {
          ok: true,
          isCoding: true,
          reply: "AI Co-Builder project তৈরি করেছে: " + project.name +
            "\nমোট source file: " + project.files.length +
            "\nসারাংশ: " + project.summary +
            exportNote +
            "\nনিরাপত্তা: কোড execute বা মূল MINHAJ AI-তে install করা হয়নি। ব্যবহার ও install করার আগে review ও test করতে হবে।"
        };
      } catch (error) {
        return { ok: false, isCoding: true, reply: "AI Co-Builder কাজটি সম্পন্ন করতে পারেনি: " + error.message };
      }
    };
  }
})(window);
