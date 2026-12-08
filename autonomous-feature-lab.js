/* MINHAJ AI — Autonomous Feature Lab
 * Local-first feature discovery, daily suggestions, and approval queue.
 * It never scrapes private apps, executes generated code, or edits app files.
 */
(() => {
  "use strict";
  if (window.MinhajFeatureLab) return;

  const KEY = "minhaj-feature-lab-v1";
  const $ = id => document.getElementById(id);
  const starterIdeas = [
    { title: "সাপ্তাহিক Self-Audit", category: "Self-improvement", detail: "কোন মডিউল কাজ করছে, কোথায় ত্রুটি বা অসম্পূর্ণতা আছে—তার সাপ্তাহিক রিপোর্ট।", benefit: "সমস্যা আগে ধরা পড়বে।" },
    { title: "Source & Fact Checker", category: "Research", detail: "উত্তরের গুরুত্বপূর্ণ দাবির পাশে উৎস, তারিখ ও নির্ভরযোগ্যতার নোট রাখা।", benefit: "ভুল তথ্য কমাতে সাহায্য করবে।" },
    { title: "Smart Task Planner", category: "Productivity", detail: "বড় কাজকে ছোট ধাপে ভাগ করে অগ্রগতি ও বাধা দেখানো।", benefit: "কাজ শেষ করা সহজ হবে।" },
    { title: "Safe File Preview", category: "Desktop", detail: "ফাইল সরানো, rename বা delete করার আগে কী পরিবর্তন হবে তা দেখানো।", benefit: "ভুল ফাইল পরিবর্তনের ঝুঁকি কমবে।" },
    { title: "Memory Review Center", category: "Memory", detail: "সংরক্ষিত তথ্য দেখা, সংশোধন, export ও মেয়াদ শেষ হলে মুছে ফেলা।", benefit: "মেমরির ওপর ব্যবহারকারীর নিয়ন্ত্রণ থাকবে।" },
    { title: "Low-RAM Mode", category: "Performance", detail: "অপ্রয়োজনীয় মডিউল পরে লোড করা এবং background কাজ সীমিত করা।", benefit: "কম ক্ষমতার PC-তে দ্রুত চলবে।" },
    { title: "Plugin Permission Center", category: "Security", detail: "প্রতিটি integration কোন ডেটা ও কাজ ব্যবহার করতে পারবে তা আলাদা করে নিয়ন্ত্রণ।", benefit: "অপ্রয়োজনীয় access বন্ধ থাকবে।" },
    { title: "Crash Recovery", category: "Reliability", detail: "অ্যাপ বন্ধ হয়ে গেলে শেষ নিরাপদ session ও অসমাপ্ত কাজ ফিরিয়ে আনার ব্যবস্থা।", benefit: "কাজ হারানোর ঝুঁকি কমবে।" },
    { title: "Bangla-English Proofreader", category: "Language", detail: "বাংলা, English ও Banglish লেখার বানান এবং বাক্য গঠন যাচাই।", benefit: "বার্তা আরও পরিষ্কার হবে।" },
    { title: "Feature Impact Estimator", category: "Development", detail: "নতুন ফিচারের আগে প্রয়োজনীয় ফাইল, সময়, RAM, dependency ও ঝুঁকি দেখানো।", benefit: "অকার্যকর ফিচার যোগ হওয়া কমবে।" }
  ];

  function freshState() {
    return { version: 1, lastDailyCheck: "", proposals: [], appNotes: [], audit: [] };
  }
  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
      return parsed && parsed.version === 1 ? { ...freshState(), ...parsed } : freshState();
    } catch (_) { return freshState(); }
  }
  let state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (_) { announce("Local storage পূর্ণ। পুরোনো proposal export বা delete করো।"); return false; }
  }
  function announce(message) {
    const status = $("featureLabStatus");
    if (status) status.textContent = message;
  }
  function makeId() {
    return window.crypto?.randomUUID?.() || "idea-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }
  function addProposal(item, source = "MINHAJ suggestion") {
    const title = String(item.title || "").trim();
    if (!title) return null;
    const duplicate = state.proposals.find(p => p.title.toLowerCase() === title.toLowerCase() && p.status !== "rejected");
    if (duplicate) return duplicate;
    const proposal = {
      id: makeId(), title, category: String(item.category || "General"),
      detail: String(item.detail || ""), benefit: String(item.benefit || ""),
      source, status: "proposed", createdAt: new Date().toISOString()
    };
    state.proposals.unshift(proposal);
    state.proposals = state.proposals.slice(0, 150);
    state.audit.unshift({ at: new Date().toISOString(), action: "proposal-created", title });
    save(); render();
    return proposal;
  }
  function runSystemAudit(source = "manual") {
    const checks = [
      { id: "commander-box", label: "Commander Box", ok: !!$("minhajCommandForm") && !!$("userInput") },
      { id: "ai-core", label: "MINHAJ AI engine", ok: !!window.MinhajAIMain },
      { id: "team-roster", label: "১৬ সদস্যের AI Team", ok: Array.isArray(window.MinhajAITeam?.agents) && window.MinhajAITeam.agents.length === 16 },
      { id: "youtube-studio", label: "YouTube Studio", ok: !!window.MinhajYouTubeStudio },
      { id: "youtube-music", label: "YouTube Music command", ok: !!window.MinhajYouTubeMusic },
      { id: "meeting-room", label: "Team Meeting Room", ok: !!window.MinhajMeetingRoom },
      { id: "upgrade-planner", label: "Self-improvement planner", ok: !!window.MinhajUpgrade }
    ];
    const report = { at: new Date().toISOString(), checks, failed: checks.filter(item => !item.ok).map(item => item.label) };
    state.lastSystemAudit = report;
    state.audit.unshift({ at: report.at, action: "system-audit", title: report.failed.length ? "Needs attention: " + report.failed.join(", ") : "All local modules ready" });
    state.audit = state.audit.slice(0, 300);
    if (report.failed.length) {
      addProposal({
        title: "System audit: " + report.failed.length + " module(s) need attention",
        category: "Reliability / Self-repair",
        detail: "স্বয়ংক্রিয় স্থানীয় পরীক্ষায় এই মডিউলগুলো পাওয়া যায়নি বা প্রস্তুত নয়: " + report.failed.join(", ") + "। আগে কারণ যাচাই করতে হবে; অনুমতি ছাড়া কোড পরিবর্তন হবে না।",
        benefit: "সমস্যা দ্রুত শনাক্ত হবে।"
      }, "Automatic local module audit");
    }
    save();
    window.dispatchEvent(new CustomEvent("minhaj-feature-audit-complete", { detail: { ...report, source } }));
    return report;
  }

  function runDailyReview(force = false) {
    const today = new Date().toISOString().slice(0, 10);
    if (!force && state.lastDailyCheck === today) return false;
    const pendingTitles = new Set(state.proposals.filter(p => p.status !== "rejected").map(p => p.title));
    const next = starterIdeas.find(item => !pendingTitles.has(item.title));
    if (next) addProposal(next, "Daily self-improvement review");
    const audit = runSystemAudit("daily");
    state.lastDailyCheck = today;
    state.audit.unshift({ at: new Date().toISOString(), action: "daily-review", title: next?.title || "No new starter idea" });
    state.audit = state.audit.slice(0, 300);
    save(); render();
    return !!next || audit.failed.length > 0;
  }
  function safeText(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = String(text || "");
    return node;
  }
  function setStatus(proposal, status) {
    proposal.status = status;
    proposal.updatedAt = new Date().toISOString();
    state.audit.unshift({ at: proposal.updatedAt, action: status, title: proposal.title });
    save(); render();
  }
  function render() {
    const list = $("featureProposalList");
    const count = $("featureProposalCount");
    if (!list) return;
    list.replaceChildren();
    if (count) count.textContent = String(state.proposals.length);
    if (!state.proposals.length) {
      list.append(safeText("p", "এখনো কোনো প্রস্তাব নেই। Daily review চালু করো অথবা নতুন অ্যাপের ফিচার লিখে যোগ করো।", "feature-empty"));
      return;
    }
    state.proposals.forEach(proposal => {
      const card = document.createElement("article");
      card.className = "feature-proposal-card";
      const head = document.createElement("div");
      head.className = "feature-proposal-head";
      head.append(safeText("strong", proposal.title), safeText("span", proposal.status.toUpperCase(), "feature-state"));
      card.append(head, safeText("small", proposal.category + " · " + proposal.source));
      if (proposal.detail) card.append(safeText("p", proposal.detail));
      if (proposal.benefit) card.append(safeText("p", "উপকার: " + proposal.benefit));
      const actions = document.createElement("div");
      actions.className = "feature-proposal-actions";
      if (proposal.status === "proposed") {
        const approve = safeText("button", "অনুমোদন");
        approve.type = "button"; approve.addEventListener("click", () => {
          setStatus(proposal, "approved");
          announce("প্রস্তাব অনুমোদিত। এটি এখন implementation queue-তে আছে; নিজে থেকে কোনো কোড চালানো হয়নি।");
        });
        const reject = safeText("button", "বাতিল");
        reject.type = "button"; reject.addEventListener("click", () => setStatus(proposal, "rejected"));
        actions.append(approve, reject);
      } else if (proposal.status === "approved") {
        const implemented = safeText("button", "বাস্তবায়ন সম্পন্ন চিহ্নিত");
        implemented.type = "button"; implemented.addEventListener("click", () => {
          setStatus(proposal, "implemented");
          announce("তুমি বাস্তবায়ন সম্পন্ন হিসেবে চিহ্নিত করেছ। কোড/পরীক্ষা আলাদাভাবে যাচাই করতে হবে।");
        });
        actions.append(implemented);
      }
      if (proposal.status !== "rejected") card.append(actions);
      list.append(card);
    });
  }
  function addAppNote(event) {
    event.preventDefault();
    const appName = $("featureAppName")?.value.trim();
    const feature = $("featureAppIdea")?.value.trim();
    if (!appName || !feature) return announce("অ্যাপের নাম ও ফিচারের বর্ণনা—দুটিই লিখো।");
    state.appNotes.unshift({ appName, feature, createdAt: new Date().toISOString() });
    state.appNotes = state.appNotes.slice(0, 100);
    addProposal({
      title: appName + " থেকে অনুপ্রাণিত: " + feature.slice(0, 70),
      category: "App-inspired idea",
      detail: "তোমার দেওয়া নোট: " + feature + "। MINHAJ-এর জন্য আলাদা implementation করতে হবে; অন্য অ্যাপের proprietary code কপি করা হবে না।",
      benefit: "ব্যবহারকারীর চাহিদা অনুযায়ী নতুন workflow যাচাই করা যাবে।"
    }, "User-provided app research");
    $("featureAppName").value = "";
    $("featureAppIdea").value = "";
    announce("অ্যাপের ফিচার নোট সংরক্ষণ ও proposal তৈরি হয়েছে।");
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "minhaj-feature-lab-backup.json";
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function init() {
    $("featureLabOpen")?.addEventListener("click", () => $("featureLabDialog")?.showModal());
    $("featureLabClose")?.addEventListener("click", () => $("featureLabDialog")?.close());
    $("featureAppForm")?.addEventListener("submit", addAppNote);
    $("featureDailyReview")?.addEventListener("click", () => {
      const added = runDailyReview(true);
      announce(added ? "আজকের উন্নতির প্রস্তাব যোগ করা হয়েছে।" : "সব প্রাথমিক প্রস্তাব আগে থেকেই তালিকায় আছে।");
    });
    $("featureExport")?.addEventListener("click", exportData);
    runDailyReview(false);
    render();
  }

  window.MinhajFeatureLab = Object.freeze({
    addProposal,
    runDailyReview,
    runSystemAudit,
    getLastAudit: () => state.lastSystemAudit ? JSON.parse(JSON.stringify(state.lastSystemAudit)) : null,
    getProposals: () => state.proposals.map(item => ({ ...item })),
    getApproved: () => state.proposals.filter(item => item.status === "approved").map(item => ({ ...item })),
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
