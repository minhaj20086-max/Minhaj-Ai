/* =========================================================
   MINHAJ AI TEAM DASHBOARD
   Floating control panel for the task orchestrator.
   Requires myra-ai-task-orchestrator.js.
   Provider APIs must be registered separately by the backend.
========================================================= */
(() => {
  "use strict";
  if (window.MyraAITeamDashboard) return;

  const style = document.createElement("style");
  style.id = "myra-ai-team-dashboard-style";
  style.textContent = `
    #myra-team-launcher{position:fixed;right:22px;bottom:22px;z-index:9998;border:1px solid #4b8dff;background:linear-gradient(135deg,#102b59,#07152e);color:#eaf4ff;border-radius:999px;padding:13px 18px;font:600 14px Arial,sans-serif;box-shadow:0 8px 30px #001b4480;cursor:pointer}
    #myra-team-panel{position:fixed;right:20px;bottom:82px;width:min(440px,calc(100vw - 28px));max-height:min(78vh,720px);overflow:auto;z-index:9999;background:#07152af2;color:#eaf4ff;border:1px solid #3477d6;border-radius:18px;box-shadow:0 18px 60px #0009;padding:18px;font:14px/1.5 Arial,sans-serif;backdrop-filter:blur(16px)}
    #myra-team-panel[hidden]{display:none}
    #myra-team-panel *{box-sizing:border-box}
    #myra-team-panel .myra-team-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
    #myra-team-panel h2{font-size:18px;margin:0;color:#fff}
    #myra-team-panel button{cursor:pointer;border:1px solid #3978c7;border-radius:9px;padding:9px 12px;background:#12366a;color:#fff;font-weight:600}
    #myra-team-panel button:disabled{opacity:.45;cursor:not-allowed}
    #myra-team-panel .myra-team-close{padding:5px 10px;background:transparent}
    #myra-team-panel textarea{display:block;width:100%;min-height:90px;resize:vertical;background:#081d39;color:#fff;border:1px solid #315b91;border-radius:10px;padding:11px;font:14px/1.5 Arial,sans-serif}
    #myra-team-panel .myra-team-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    #myra-team-panel .myra-team-muted{color:#a9c1df;font-size:12px}
    #myra-team-panel .myra-team-status{padding:9px 11px;background:#10294a;border-radius:9px;margin:12px 0}
    #myra-team-panel .myra-team-card{border:1px solid #244b78;background:#0b2040;border-radius:12px;padding:12px;margin-top:10px}
    #myra-team-panel .myra-team-card h3{font-size:14px;margin:0 0 6px;color:#9dc9ff}
    #myra-team-panel pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 Arial,sans-serif;color:#e5efff;margin:6px 0}
    #myra-team-panel .myra-team-good{color:#83e6b2}#myra-team-panel .myra-team-warn{color:#ffd27d}
    @media(max-width:520px){#myra-team-launcher{right:12px;bottom:12px}#myra-team-panel{right:10px;bottom:68px}}
  `;
  document.head.appendChild(style);

  const launcher = document.createElement("button");
  launcher.id = "myra-team-launcher";
  launcher.type = "button";
  launcher.textContent = "✦ AI Team";
  launcher.setAttribute("aria-expanded", "false");

  const panel = document.createElement("section");
  panel.id = "myra-team-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "MINHAJ AI Team Dashboard");
  panel.innerHTML = `
    <div class="myra-team-head">
      <h2>✦ MINHAJ AI — AI Team</h2>
      <button type="button" class="myra-team-close" data-close aria-label="বন্ধ">✕</button>
    </div>
    <p class="myra-team-muted">কাজ লিখে দাও। Myra কাজের ধরন বুঝে উপযুক্ত AI নির্বাচন করবে, ফলাফল এনে তোমার অনুমতির জন্য দেখাবে।</p>
    <label for="myra-team-task">তোমার কাজ</label>
    <textarea id="myra-team-task" placeholder="যেমন: আমার সফটওয়্যারের জন্য একটি নিরাপদ লগইন সিস্টেম তৈরি করো..."></textarea>
    <div class="myra-team-actions">
      <button type="button" data-analyze>কাজ বিশ্লেষণ</button>
      <button type="button" data-delegate>AI-দের কাজ দাও</button>
    </div>
    <div class="myra-team-status" data-status role="status" aria-live="polite">Orchestrator খুঁজছি…</div>
    <div data-analysis></div>
    <div data-results></div>
    <p class="myra-team-muted">নোট: AI provider/API সংযুক্ত না থাকলে সংশ্লিষ্ট AI-কে unavailable দেখাবে। অনুমোদন বাটন শুধু প্রস্তাব অনুমোদন করে; নিজে থেকে কোড ইনস্টল বা ফাইল পরিবর্তন করে না।</p>
  `;
  document.body.append(launcher, panel);

  const $ = selector => panel.querySelector(selector);
  const status = message => { $("[data-status]").textContent = message; };
  const orchestrator = () => window.MinhajAITaskOrchestrator;

  function showAnalysis(result) {
    const area = $("[data-analysis]");
    area.replaceChildren();
    const card = document.createElement("div");
    card.className = "myra-team-card";
    const heading = document.createElement("h3");
    heading.textContent = "কাজের বিশ্লেষণ";
    const detail = document.createElement("p");
    detail.textContent = "প্রস্তাবিত AI: " + result.suggestedAgents.join(", ");
    const connected = document.createElement("p");
    connected.textContent = "সংযুক্ত: " + (result.connectedAgents.join(", ") || "এখনো কোনোটি নয়");
    connected.className = result.connectedAgents.length ? "myra-team-good" : "myra-team-warn";
    const missing = document.createElement("p");
    missing.textContent = "সংযোগ প্রয়োজন: " + (result.missingAgents.join(", ") || "নেই");
    card.append(heading, detail, connected, missing);
    area.append(card);
  }

  function renderSession(session) {
    const area = $("[data-results]");
    area.replaceChildren();
    session.results.forEach(result => {
      const card = document.createElement("article");
      card.className = "myra-team-card";
      const heading = document.createElement("h3");
      heading.textContent = result.agent + " — " + (result.status === "completed" ? "প্রস্তাব পেয়েছি" : "সংযুক্ত নয়");
      const body = document.createElement("pre");
      body.textContent = result.status === "completed"
        ? (typeof result.proposal === "string" ? result.proposal : JSON.stringify(result.proposal, null, 2))
        : (result.error || "এই AI provider এখনো যুক্ত হয়নি।");
      card.append(heading, body);
      area.append(card);
    });
    if (session.status === "ready_for_review") {
      const actions = document.createElement("div");
      actions.className = "myra-team-actions";
      const approve = document.createElement("button");
      approve.type = "button"; approve.textContent = "প্রস্তাব অনুমোদন";
      approve.addEventListener("click", () => {
        try {
          orchestrator().approve(session.id);
          status("প্রস্তাব অনুমোদিত। এখন আলাদা নিরাপদ action integration প্রয়োজন।");
          approve.disabled = true; reject.disabled = true;
        } catch (error) { status(error.message); }
      });
      const reject = document.createElement("button");
      reject.type = "button"; reject.textContent = "প্রত্যাখ্যান";
      reject.addEventListener("click", () => {
        orchestrator().reject(session.id, "ব্যবহারকারী প্রত্যাখ্যান করেছেন");
        status("প্রস্তাব প্রত্যাখ্যান করা হয়েছে।");
        approve.disabled = true; reject.disabled = true;
      });
      actions.append(approve, reject); area.append(actions);
    }
  }

  function analyze() {
    const manager = orchestrator();
    if (!manager) { status("myra-ai-task-orchestrator.js আগে লোড করতে হবে।"); return null; }
    try {
      const result = manager.analyze($("#myra-team-task").value);
      showAnalysis(result);
      status("কাজ বিশ্লেষণ সম্পন্ন। AI provider সংযুক্ত থাকলে কাজ পাঠাতে পারো।");
      return result;
    } catch (error) { status(error.message); return null; }
  }

  async function delegate() {
    const manager = orchestrator();
    if (!manager) { status("Task Orchestrator লোড হয়নি।"); return; }
    const task = $("#myra-team-task").value.trim();
    if (!task) { status("আগে কাজটি লিখো।"); return; }
    const button = $("[data-delegate]");
    button.disabled = true;
    status("নির্বাচিত AI-দের কাছে কাজ পাঠানো হচ্ছে…");
    try {
      const session = await manager.delegate(task);
      renderSession(session);
      status(session.status === "ready_for_review"
        ? "AI-দের প্রস্তাব এসেছে। দেখে অনুমোদন বা প্রত্যাখ্যান করো।"
        : "এখনো কোনো AI provider সংযুক্ত নেই। Backend/API যুক্ত করতে হবে।");
    } catch (error) { status("কাজ পাঠানো যায়নি: " + error.message); }
    finally { button.disabled = false; }
  }

  launcher.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    launcher.setAttribute("aria-expanded", String(!panel.hidden));
  });
  $("[data-close]").addEventListener("click", () => {
    panel.hidden = true; launcher.setAttribute("aria-expanded", "false");
  });
  $("[data-analyze]").addEventListener("click", analyze);
  $("[data-delegate]").addEventListener("click", delegate);
  window.addEventListener("minhaj-ai:task-proposals-ready", event => renderSession(event.detail));

  window.MyraAITeamDashboard = {
    open() { panel.hidden = false; launcher.setAttribute("aria-expanded", "true"); },
    close() { panel.hidden = true; launcher.setAttribute("aria-expanded", "false"); },
    analyze, delegate,
    refresh() {
      const manager = orchestrator();
      if (!manager) return status("Task Orchestrator লোড হয়নি।");
      const providers = manager.listProviders();
      status("Connected AI: " + (providers.map(p => p.name).join(", ") || "কোনো AI provider এখনো সংযুক্ত নয়"));
    }
  };
  window.MyraAITeamDashboard.refresh();
  console.info("Myra AI Team Dashboard ready.");
})();