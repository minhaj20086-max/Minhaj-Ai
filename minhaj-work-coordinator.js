/* MINHAJ AI — BOSS-approved work coordinator.
 * Plans work across the configured 16 roles. Real provider calls require the
 * existing AI backend. Saving is routed through Electron's native Save dialog.
 * YouTube publishing is intentionally not exposed until OAuth is configured.
 */
(() => {
  "use strict";
  if (window.MinhajWorkCoordinator) return;
  const $ = id => document.getElementById(id);
  const roster = [
    ["সম্পাদক","ভিডিও কাটিং, সাবটাইটেল ও থাম্বনেইল"],
    ["ট্রেন্ড","ট্রেন্ড ও ভিডিও আইডিয়া গবেষণা"],
    ["লেখক","স্ক্রিপ্ট, টাইটেল ও বিবরণ"],
    ["পরিচালক","YouTube পরিকল্পনা ও প্রকাশনা প্রস্তুতি"],
    ["সুরকার","ব্যাকগ্রাউন্ড মিউজিকের পরিকল্পনা"],
    ["শব্দশিল্পী","ভয়েস ও অডিও মিক্সিং"],
    ["গীতিকার","গানের কথা ও সৃজনশীল ধারণা"],
    ["GitHub","প্রজেক্ট ফাইল ও ভার্সন সমন্বয়"],
    ["Copilot","কোডিং সহায়তা"],
    ["ভূতুড়ে গল্পকার","গল্প ও সংলাপ"],
    ["কার্টুন ডিজাইনার","চরিত্র ও দৃশ্য নকশা"],
    ["অ্যানিমেশন ও সাউন্ড","অ্যানিমেশন ও সাউন্ড পরিকল্পনা"],
    ["YouTube পরিচালক","থাম্বনেইল ও আপলোড পরিকল্পনা"],
    ["জেমিনি","গবেষণা ও তথ্য যাচাই উপদেষ্টা"],
    ["চ্যাটজিপিটি","পরিকল্পনা ও সমস্যা সমাধান উপদেষ্টা"],
    ["MYRA","কাজের সমন্বয় ও BOSS-কে রিপোর্ট"]
  ];
  function mount() {
    const overlay = $("minhajWorkspaceOverlay");
    const nav = overlay?.querySelector(".minhaj-ws-nav");
    const main = overlay?.querySelector(".minhaj-ws-main");
    if (!nav || !main || $("minhajWsTaskPage")) return;
    const tab = document.createElement("button");
    tab.type = "button"; tab.dataset.view = "tasks"; tab.textContent = "AI TASK CENTER";
    tab.addEventListener("click", () => window.MinhajWorkView?.showView("tasks"));
    nav.append(tab);
    const page = document.createElement("section");
    page.id = "minhajWsTaskPage"; page.className = "minhaj-ws-page";
    page.dataset.page = "tasks"; page.hidden = true;
    page.innerHTML = [
      "<h2>AI TASK CENTER / ১৬ সদস্যের কাজের সমন্বয়</h2>",
      "<p class='minhaj-ws-hint'>BOSS-এর নির্দেশ থেকে MYRA কাজের পরিকল্পনা ও দায়িত্ব বণ্টনের খসড়া তৈরি করবে। AI backend সংযুক্ত থাকতে হবে। কোনো ফাইল শেয়ার বা YouTube-এ প্রকাশের আগে আলাদা অনুমতি বাধ্যতামূলক।</p>",
      "<div id='minhajWsRoster' class='minhaj-ws-roster'></div>",
      "<label class='minhaj-ws-label' for='minhajWsTaskInput'>BOSS-এর কাজের নির্দেশ</label>",
      "<textarea id='minhajWsTaskInput' rows='4' placeholder='যেমন: এই ভিডিওটি সম্পাদনার পরিকল্পনা করো, টাইটেল ও বিবরণ তৈরি করো...'></textarea>",
      "<div class='minhaj-ws-editor-tools'><button id='minhajWsPlanTask' type='button'>MYRA, কাজ পরিকল্পনা করো</button><button id='minhajWsAutoRun' type='button'>নিজে নিজে বাকি কাজ শেষ করো</button><button id='minhajWsYoutubeDraft' type='button'>YouTube Title + Description</button></div>",
      "<h3>WhatsApp যোগাযোগ</h3>",
      "<label class='minhaj-ws-label' for='minhajWsWaPhone'>তোমার WhatsApp নম্বর (দেশের কোডসহ)</label>",
      "<input id='minhajWsWaPhone' type='tel' inputmode='tel' placeholder='8801XXXXXXXXX' autocomplete='tel'>",
      "<label class='minhaj-ws-label' for='minhajWsWaMessage'>WhatsApp মেসেজ</label>",
      "<textarea id='minhajWsWaMessage' rows='3' placeholder='BOSS, আপনার কাজের আপডেট...'></textarea>",
      "<div class='minhaj-ws-editor-tools'><button id='minhajWsWaMessageBtn' type='button'>WhatsApp-এ মেসেজ খুলুন</button><button id='minhajWsWaCallBtn' type='button'>WhatsApp কল খুলুন</button></div>",
      "<p class='minhaj-ws-hint'>মেসেজটি আগে থেকে লেখা অবস্থায় WhatsApp খুলবে; Send তোমাকেই চাপতে হবে। কলের জন্য চ্যাট খুলবে, তারপর WhatsApp-এর Call বাটন চাপতে হবে।</p>",
      "<p id='minhajWsTaskStatus' class='minhaj-ws-hint' aria-live='polite'>কোনো কাজ শুরু হয়নি।</p>",
      "<p id='minhajWsAutoState' class='minhaj-ws-hint' aria-live='polite'>স্বয়ংক্রিয় কাজ বন্ধ। BOSS-এর নির্দেশ দিলে অনুমোদিত কাজ একটানা চলবে।</p>",
      "<label class='minhaj-ws-label' for='minhajWsTaskResult'>AI পরিকল্পনা / YouTube খসড়া</label>",
      "<textarea id='minhajWsTaskResult' rows='12' placeholder='AI-এর তৈরি ফলাফল এখানে দেখা যাবে...'></textarea>",
      "<div class='minhaj-ws-editor-tools'><button id='minhajWsSaveApproved' type='button'>অনুমতি দিয়ে কম্পিউটারে Save</button><button id='minhajWsCopyResult' type='button'>COPY</button></div>",
      "<p class='minhaj-ws-hint'>Save চাপলে Windows-এর Save dialog খুলবে—ফোল্ডার ও ফাইলের নাম তুমি বেছে নেবে। এই সংস্করণে YouTube-এ সরাসরি Publish বা অন্য সদস্যকে বাস্তব ফাইল পাঠানো সক্রিয় নয়; OAuth/ফাইল-প্রসেসিং সংযোগ পরে যোগ করতে হবে।</p>"
    ].join("");
    main.append(page);
    const rosterBox = $("minhajWsRoster");
    roster.forEach(([name, role]) => {
      const item = document.createElement("div");
      item.className = "minhaj-ws-roster-item";
      const b = document.createElement("b"); b.textContent = name;
      const span = document.createElement("span"); span.textContent = role;
      item.append(b, span); rosterBox.append(item);
    });
    function showStatus(message) { $("minhajWsTaskStatus").textContent = message; }
    async function ask(prompt) {
      const api = window.MinhajAIChat;
      if (!api?.ask) throw new Error("MINHAJ AI Chat bridge পাওয়া যায়নি।");
      const result = await api.ask(prompt);
      if (!result?.ok || !result.reply) throw new Error(result?.reply || "AI backend সংযুক্ত নয়।");
      $("minhajWsTaskResult").value = result.reply;
      window.MinhajWorkView?.log("AI Task Center ফলাফল তৈরি করেছে।", "TASK DRAFT");
      return result.reply;
    }
    $("minhajWsPlanTask").addEventListener("click", async () => {
      const task = $("minhajWsTaskInput").value.trim();
      if (!task) { showStatus("BOSS, আগে কাজের নির্দেশ লিখুন।"); return; }
      const assignments = roster.map(([name, role]) => name + ": " + role).join("\n");
      showStatus("MYRA ১৬টি দায়িত্ব বিবেচনা করে কাজের পরিকল্পনা করছে...");
      $("minhajWsPlanTask").disabled = true;
      try {
        await ask("তুমি MINHAJ AI-এর কাজ সমন্বয়কারী। BOSS-এর নির্দেশ: " + task +
          "\nনিচের ১৬টি দায়িত্বের মধ্যে প্রাসঙ্গিক সদস্যদের কাজ ভাগ করো; অপ্রাসঙ্গিকদের বাদ দাও। প্রত্যেক কাজের ইনপুট, আউটপুট, ক্রম, নির্ভরতা, ঝুঁকি এবং BOSS-এর অনুমতি কোথায় লাগবে তা উল্লেখ করো। বাস্তবে কোনো সদস্যকে ফাইল পাঠানো বা কাজ সম্পন্ন হয়েছে বলে দাবি করবে না; এটি পরিকল্পনার খসড়া।\n" + assignments);
        showStatus("পরিকল্পনার খসড়া তৈরি হয়েছে। বাস্তব কাজ শুরুর আগে অনুমতি ও প্রয়োজনীয় সংযোগ লাগবে।");
      } catch (error) { showStatus("পরিকল্পনা তৈরি হয়নি: " + error.message); }
      finally { $("minhajWsPlanTask").disabled = false; }
    });
    const waPhone = $("minhajWsWaPhone");
    const waMessage = $("minhajWsWaMessage");
    try { waPhone.value = localStorage.getItem("minhaj-wa-contact-v1") || ""; } catch (_) {}
    function getWaPhone() {
      const phone = waPhone.value.trim();
      if (!/^\+?[\d\s().-]{8,20}$/.test(phone)) throw new Error("দেশের কোডসহ সঠিক WhatsApp নম্বর লিখুন।");
      const normalized = phone.replace(/[^\d]/g, "");
      try { localStorage.setItem("minhaj-wa-contact-v1", normalized); } catch (_) {}
      return normalized;
    }
    async function openWa(message) {
      const phone = getWaPhone();
      if (!window.MyraDesktop?.openWhatsAppChat) throw new Error("নতুন Desktop App build প্রয়োজন।");
      await window.MyraDesktop.openWhatsAppChat({ phone, message });
    }
    $("minhajWsWaMessageBtn").addEventListener("click", async () => {
      try {
        const message = waMessage.value.trim() || "BOSS, MINHAJ AI থেকে আপনার জন্য একটি আপডেট আছে।";
        await openWa(message);
        showStatus("WhatsApp chat খোলা হয়েছে। মেসেজ পাঠাতে WhatsApp-এ Send চাপুন।");
      } catch (error) { showStatus("WhatsApp খোলা যায়নি: " + error.message); }
    });
    $("minhajWsWaCallBtn").addEventListener("click", async () => {
      try {
        await openWa("BOSS, MINHAJ AI আপনার সঙ্গে WhatsApp-এ কথা বলতে চায়।");
        showStatus("WhatsApp chat খোলা হয়েছে। কল করতে WhatsApp-এর Call বাটন চাপুন।");
      } catch (error) { showStatus("WhatsApp খোলা যায়নি: " + error.message); }
    });
    // Autonomous mode completes low-risk, text-based work in one uninterrupted
    // backend run. It never performs external side effects or claims OS control.
    const autoState = $("minhajWsAutoState");
    const autoButton = $("minhajWsAutoRun");
    const AUTO_KEY = "minhaj-autonomous-job-v1";
    try {
      const saved = JSON.parse(localStorage.getItem(AUTO_KEY) || "null");
      if (saved && saved.status) autoState.textContent = "শেষ স্বয়ংক্রিয় কাজ: " + saved.status + (saved.updatedAt ? " • " + saved.updatedAt : "");
    } catch (_) {}
    autoButton.addEventListener("click", async () => {
      const task = $("minhajWsTaskInput").value.trim();
      if (!task) { showStatus("BOSS, আগে অসমাপ্ত কাজের নির্দেশ লিখুন।"); return; }
      const job = { task, status: "চলছে", updatedAt: new Date().toLocaleString(), checkpoint: "কাজ গ্রহণ করা হয়েছে" };
      try { localStorage.setItem(AUTO_KEY, JSON.stringify(job)); } catch (_) {}
      autoState.textContent = "MYRA নিজে পরিকল্পনা করে অনুমোদিত কাজগুলো একটানা করছে… এই ট্যাব খোলা রাখুন।";
      showStatus("স্বয়ংক্রিয় কাজ চলছে। মাঝপথে তোমাকে বারবার ডাকবে না।");
      autoButton.disabled = true;
      const prompt = [
        "তুমি MINHAJ AI-এর Autonomous Work Mode সমন্বয়কারী। BOSS অসুস্থ/অনুপস্থিত; তাঁকে মাঝপথে প্রশ্ন বা অনুমতির জন্য ডাকবে না।",
        "মূল নির্দেশ: " + task,
        "নিজে যুক্তি দিয়ে কাজকে ধাপে ভাগ করো, সঠিক ক্রম ঠিক করো, প্রতিটি নিরাপদ ও সম্ভব ধাপ সম্পন্ন করে ফলাফল দাও। কেবল পরিকল্পনা লিখে থেমে যেও না—এই উত্তরের মধ্যেই যতটা সম্ভব বাস্তব টেক্সট/কোড/খসড়া তৈরি করো।",
        "অনুমোদিত: বিশ্লেষণ, গবেষণার সারাংশ (যদি উপলব্ধ তথ্য থাকে), পরিকল্পনা, লেখা, কোড/কনফিগ খসড়া, যাচাই-চেকলিস্ট, পরবর্তী ধাপ, অসমাপ্ত অংশের checkpoint।",
        "নিষিদ্ধ—আলাদা অনুমতি ছাড়া: টাকা খরচ/পেমেন্ট, অ্যাকাউন্টে লগইন বা credential ব্যবহার, ফাইল/ডেটা স্থায়ীভাবে মুছে ফেলা বা overwrite, কাউকে মেসেজ/ইমেইল পাঠানো, অনলাইনে Publish/Upload, Public deploy, বাইরের সিস্টেমে পরিবর্তন, নিরাপত্তা/গোপনীয়তা ঝুঁকির কাজ। এসবের প্রয়োজন হলে কাজ থামিয়ে শুধু 'BOSS অনুমতি প্রয়োজন' লিখে রাখবে; পুরো কাজের বাকি নিরাপদ অংশ চালিয়ে যাবে।",
        "বাস্তব সক্ষমতার বাইরে কিছু করেছ বলে দাবি করবে না। কোনো tool/backend/ফাইল access না থাকলে স্পষ্টভাবে BLOCKED লিখবে।",
        "শেষে দাও: সম্পন্ন কাজ, তৈরি করা ফলাফল, যাচাইয়ের অবস্থা, অনুমতি-প্রয়োজনীয় কাজ, অসমাপ্ত কাজ ও নির্দিষ্ট resume checkpoint। BOSS-কে কোনো প্রশ্ন করবে না।"
      ].join("\\n\\n");
      try {
        const result = await window.MinhajAIChat.ask(prompt);
        if (!result?.ok || !result.reply) throw new Error(result?.reply || "AI backend সংযুক্ত নয়।");
        $("minhajWsTaskResult").value = result.reply;
        job.status = "শেষ"; job.checkpoint = "AI ফলাফল তৈরি; বাহ্যিক কাজগুলো অনুমতি/সংযোগের অপেক্ষায়";
        job.updatedAt = new Date().toLocaleString();
        try { localStorage.setItem(AUTO_KEY, JSON.stringify(job)); } catch (_) {}
        autoState.textContent = "স্বয়ংক্রিয় রান শেষ। ফলাফল সংরক্ষিত; বাহ্যিক/ঝুঁকিপূর্ণ কাজ অনুমতির অপেক্ষায়।";
        showStatus("MYRA একটানা AI কাজ শেষ করেছে। ফলাফল উপরে দেখো; বাস্তব ফাইল/অ্যাপ পরিবর্তন আলাদা অনুমতি ও সংযোগ ছাড়া হয়নি।");
        window.MinhajWorkView?.log("Autonomous Mode-এর AI রান সম্পন্ন হয়েছে।", "AUTO MODE");
      } catch (error) {
        job.status = "থেমেছে: " + error.message; job.checkpoint = "ত্রুটির পর এখান থেকে পুনরায় শুরু করতে হবে";
        job.updatedAt = new Date().toLocaleString();
        try { localStorage.setItem(AUTO_KEY, JSON.stringify(job)); } catch (_) {}
        autoState.textContent = "স্বয়ংক্রিয় কাজ থেমেছে: " + error.message + " • নির্দেশ ও checkpoint রাখা হয়েছে।";
        showStatus("স্বয়ংক্রিয় কাজ সম্পন্ন হয়নি: " + error.message);
      } finally { autoButton.disabled = false; }
    });
    $("minhajWsYoutubeDraft").addEventListener("click", async () => {
      const task = $("minhajWsTaskInput").value.trim();
      if (!task) { showStatus("BOSS, ভিডিওর বিষয় বা বিবরণ লিখুন।"); return; }
      showStatus("YouTube metadata তৈরি হচ্ছে...");
      $("minhajWsYoutubeDraft").disabled = true;
      try {
        await ask("BOSS-এর ভিডিওর জন্য YouTube metadata খসড়া তৈরি করো। ভিডিওর তথ্য: " + task +
          "\nবাংলায় ৫টি আকর্ষণীয় কিন্তু সত্যনিষ্ঠ title option, একটি description, প্রাসঙ্গিক tags এবং thumbnail text দাও। ভিডিও না দেখে কোনো ঘটনা বা দাবি বানাবে না। এটি শুধু draft, আপলোড বা Publish করবে না।");
        showStatus("YouTube title, description ও tags-এর খসড়া তৈরি হয়েছে; Publish করা হয়নি।");
      } catch (error) { showStatus("খসড়া তৈরি হয়নি: " + error.message); }
      finally { $("minhajWsYoutubeDraft").disabled = false; }
    });
    $("minhajWsSaveApproved").addEventListener("click", async () => {
      const content = $("minhajWsTaskResult").value;
      if (!content.trim()) { showStatus("Save করার মতো কোনো ফলাফল নেই।"); return; }
      if (!window.MyraDesktop?.saveApprovedFile) {
        showStatus("কম্পিউটারে Save করার জন্য নতুন Desktop App build প্রয়োজন।"); return;
      }
      showStatus("Save dialog খোলা হচ্ছে—এটি তোমার অনুমতির ধাপ।");
      try {
        const result = await window.MyraDesktop.saveApprovedFile({
          suggestedName: "minhaj-ai-work.txt",
          content
        });
        showStatus(result?.canceled ? "Save বাতিল করা হয়েছে।" : "ফাইল সংরক্ষিত: " + result.filePath);
      } catch (error) { showStatus("ফাইল Save হয়নি: " + error.message); }
    });
    $("minhajWsCopyResult").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($("minhajWsTaskResult").value); showStatus("ফলাফল কপি হয়েছে।"); }
      catch (_) { showStatus("Clipboard অনুমতি পাওয়া যায়নি।"); }
    });
    window.MinhajWorkCoordinator = Object.freeze({ roster: roster.map(([name, role]) => ({name, role})) });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once:true});
  else mount();
  window.addEventListener("load", mount, {once:true});
})();