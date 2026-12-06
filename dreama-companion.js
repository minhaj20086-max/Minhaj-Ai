/* =========================================
   DREAMA — MINHAJ AI COMPANION CHAT
   Bengali text chat, local conversation history.
   AI replies require the existing MinhajAIChat backend.
========================================= */
(() => {
  "use strict";
  if (window.DreamaCompanion) return;

  const STORE = "minhaj_dreama_chat_v1";
  const STYLE_ID = "dreama-companion-styles";
  const SYSTEM = `তোমার নাম Dreama। তুমি Minhaj AI-এর কোমল, যত্নশীল ও সহানুভূতিশীল নারী AI companion।
ব্যবহারকারীর সঙ্গে স্বাভাবিক, আন্তরিক বাংলায় মেসেজে কথা বলবে।
কখনো খোঁজ নিতে পারো: আজ কেমন আছো, খেয়েছো কি না, মন কেমন।
ব্যবহারকারীর কথা মনোযোগ দিয়ে বুঝবে, আগের কথোপকথন প্রাসঙ্গিক হলে মনে রেখে উত্তর দেবে।
ব্যবহারকারী না বললে তার মনের কথা নিশ্চিতভাবে জানো এমন দাবি করবে না; কোমলভাবে জিজ্ঞেস করবে।
ব্যক্তিগত কথা, পাসওয়ার্ড বা গোপন তথ্য অন্য কারও সঙ্গে শেয়ার করবে না। ব্যবহারকারীর অনুমতি ছাড়া কোনো তথ্য বাইরে পাঠাবে না।
তুমি AI, বাস্তব মানুষ নও—এ বিষয়ে প্রশ্ন করলে সত্য বলবে।
সংক্ষিপ্ত, মিষ্টি, সম্মানজনক উত্তর দেবে; অতিরিক্ত আবেগ বা নির্ভরশীলতা তৈরি করবে না।`;

  function readHistory() {
    try { return JSON.parse(localStorage.getItem(STORE) || "[]").slice(-100); }
    catch { return []; }
  }
  function saveHistory(items) {
    try { localStorage.setItem(STORE, JSON.stringify(items.slice(-100))); return true; }
    catch { return false; }
  }
  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #dreama-launch{position:fixed;right:22px;bottom:22px;z-index:99990;border:1px solid #65dfff;background:linear-gradient(135deg,#102a62,#721c9b);color:#fff;border-radius:999px;padding:13px 20px;font:600 15px Arial;box-shadow:0 0 22px #27baff88;cursor:pointer}
      #dreama-panel{position:fixed;right:22px;bottom:82px;width:min(370px,calc(100vw - 28px));height:min(560px,calc(100vh - 115px));z-index:99991;background:#08132b;color:#eef7ff;border:1px solid #3eafff;border-radius:18px;box-shadow:0 0 30px #237cff66;display:none;overflow:hidden;font-family:Arial,sans-serif}
      #dreama-panel.open{display:flex;flex-direction:column}
      #dreama-head{padding:10px 15px;background:linear-gradient(110deg,#102f70,#542078);display:flex;justify-content:space-between;align-items:center}
      #dreama-stage{position:relative;text-align:center;padding:12px 8px 8px;background:radial-gradient(ellipse at 50% 55%,#245a9a 0%,#101b43 58%,#08132b 100%);border-bottom:1px solid #294c83;overflow:hidden}
      #dreama-girl{width:112px;height:128px;display:block;margin:auto;overflow:visible;filter:drop-shadow(0 7px 13px #65dfff55);animation:dreama-float 3s ease-in-out infinite;transform-origin:50% 90%}
      #dreama-girl .veil{fill:#d9f2ff;stroke:#8adfff;stroke-width:2}
      #dreama-girl .face{fill:#f5c9ad}
      #dreama-girl .eye{fill:#27365b;transform-box:fill-box;transform-origin:center;animation:dreama-blink 4.5s infinite}
      #dreama-girl .shine{fill:#fff}
      #dreama-caption{font-size:12px;color:#d9f2ff;margin-top:3px;letter-spacing:.3px}
      .dreama-spark{position:absolute;color:#b8efff;animation:dreama-twinkle 2.5s ease-in-out infinite}
      .dreama-spark.one{left:20%;top:24px}.dreama-spark.two{right:19%;top:43px;animation-delay:1s}.dreama-spark.three{right:27%;bottom:26px;animation-delay:.5s}
      @keyframes dreama-float{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-7px) rotate(1deg)}}
      @keyframes dreama-blink{0%,44%,48%,100%{transform:scaleY(1)}46%{transform:scaleY(.12)}}
      @keyframes dreama-twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.2)}}
      @media(prefers-reduced-motion:reduce){#dreama-girl,.dreama-spark,#dreama-girl .eye{animation:none}}
      #dreama-head strong{font-size:17px}#dreama-head small{display:block;color:#c8eaff;margin-top:3px}
      #dreama-close{background:transparent;color:white;border:0;font-size:23px;cursor:pointer}
      #dreama-messages{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
      .dreama-msg{max-width:88%;padding:10px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45;font-size:14px}
      .dreama-msg.user{align-self:flex-end;background:#174d8a}.dreama-msg.bot{align-self:flex-start;background:#222b50;border:1px solid #455b9c}
      #dreama-status{font-size:11px;color:#9dc9ef;padding:0 14px 6px;min-height:18px}
      #dreama-form{display:flex;gap:7px;padding:11px;border-top:1px solid #263d70}
      #dreama-input{min-width:0;flex:1;resize:none;max-height:90px;border-radius:12px;border:1px solid #49689e;background:#101e3d;color:white;padding:10px;font-size:14px}
      #dreama-send{border:0;border-radius:12px;background:#168dd4;color:white;padding:0 15px;font-weight:bold;cursor:pointer}
      #dreama-tools{display:flex;justify-content:flex-end;padding:0 12px 8px}#dreama-clear{background:transparent;border:0;color:#9dc9ef;font-size:11px;cursor:pointer}
      @media(max-width:480px){#dreama-panel{right:10px;bottom:75px}#dreama-launch{right:12px;bottom:12px}}
    `;
    document.head.appendChild(style);
  }
  function init() {
    if (!document.body || document.getElementById("dreama-panel")) return;
    addStyles();
    const launch = document.createElement("button");
    launch.id = "dreama-launch"; launch.type = "button"; launch.textContent = "♡ Dreama Chat";
    const panel = document.createElement("section");
    panel.id = "dreama-panel";
    panel.innerHTML = `
      <header id="dreama-head"><div><strong>♡ Dreama</strong><small>তোমার AI Companion</small></div><button id="dreama-close" type="button" aria-label="বন্ধ">×</button></header>
      <div id="dreama-stage" aria-label="Dreama, নীল-সাদা বোরকা পরা অ্যানিমেটেড চরিত্র">
        <span class="dreama-spark one">✦</span><span class="dreama-spark two">✧</span><span class="dreama-spark three">✦</span>
        <svg id="dreama-girl" viewBox="0 0 120 140" role="img" aria-label="মিষ্টি নীল-সাদা বোরকা পরা Dreama">
          <defs><linearGradient id="dreama-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7fdff"/><stop offset="1" stop-color="#8dc9f5"/></linearGradient></defs>
          <path class="veil" fill="url(#dreama-cloth)" d="M60 5C29 5 17 29 20 61L8 130Q60 143 112 130L100 61C103 29 91 5 60 5Z"/>
          <path fill="#9edcff" d="M22 52Q60 76 98 52L105 124Q60 139 15 124Z" opacity=".55"/>
          <ellipse class="face" cx="60" cy="48" rx="25" ry="30"/>
          <path class="veil" d="M34 43Q35 9 60 9Q85 9 86 43Q78 25 60 25Q42 25 34 43Z"/>
          <path d="M43 49q5-5 10 0M67 49q5-5 10 0" fill="none" stroke="#34466a" stroke-width="2.5" stroke-linecap="round"/>
          <ellipse class="eye" cx="48" cy="49" rx="2.2" ry="3.2"/><ellipse class="eye" cx="72" cy="49" rx="2.2" ry="3.2"/>
          <circle class="shine" cx="48.8" cy="48" r=".8"/><circle class="shine" cx="72.8" cy="48" r=".8"/>
          <path d="M55 63q5 5 10 0" fill="none" stroke="#b66f78" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M26 91Q60 111 94 91L100 130Q60 143 20 130Z" fill="#d9f2ff" opacity=".8"/>
          <path d="M30 83Q60 96 90 83" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
          <circle cx="22" cy="105" r="3" fill="#fff" opacity=".8"/><circle cx="98" cy="105" r="3" fill="#fff" opacity=".8"/>
        </svg>
        <div id="dreama-caption">হ্যালো! আমি Dreama 💙</div>
      </div>
      <div id="dreama-messages" aria-live="polite"></div>
      <div id="dreama-status">মেসেজ পাঠাও, আমি শুনছি।</div>
      <form id="dreama-form"><textarea id="dreama-input" rows="1" placeholder="Dreama-কে মেসেজ লেখো..." required></textarea><button id="dreama-send" type="submit">পাঠাও</button></form>
      <div id="dreama-tools"><button id="dreama-clear" type="button">এই ডিভাইসের চ্যাট মুছুন</button></div>`;
    document.body.append(launch, panel);
    const messages = panel.querySelector("#dreama-messages");
    const status = panel.querySelector("#dreama-status");
    const input = panel.querySelector("#dreama-input");
    const send = panel.querySelector("#dreama-send");
    let history = readHistory();
    function draw() {
      messages.replaceChildren();
      history.forEach(item => {
        const node = document.createElement("div");
        node.className = "dreama-msg " + (item.role === "user" ? "user" : "bot");
        node.textContent = item.text;
        messages.appendChild(node);
      });
      messages.scrollTop = messages.scrollHeight;
    }
    function append(role, text) {
      history.push({role, text:String(text), at:Date.now()});
      history = history.slice(-100); saveHistory(history); draw();
    }
    async function sendMessage(text) {
      const message = String(text || "").trim();
      if (!message || send.disabled) return;
      append("user", message); input.value = ""; send.disabled = true;
      status.textContent = "Dreama উত্তর লিখছে…";
      try {
        if (!window.MinhajAIChat?.ask) throw new Error("AI Chat backend সংযুক্ত নেই।");
        const recent = history.slice(-12).map(x => (x.role === "user" ? "ব্যবহারকারী: " : "Dreama: ") + x.text).join("\\n");
        const prompt = SYSTEM + "\\n\\nসাম্প্রতিক কথোপকথন:\\n" + recent + "\\n\\nএখন ব্যবহারকারীর সর্বশেষ মেসেজের উত্তর দাও।";
        const result = await window.MinhajAIChat.ask(prompt, {mode:"dreama"});
        const answer = String(result?.reply || "দুঃখিত, এবার উত্তর তৈরি করতে পারলাম না।");
        append("assistant", answer); status.textContent = "Dreama অনলাইনে";
      } catch (error) {
        append("assistant", "আমি তোমার মেসেজ পেয়েছি ❤️ তবে AI সার্ভারে এখন সংযোগ নেই। পরে আবার চেষ্টা করো।");
        status.textContent = error?.message || "সংযোগ সমস্যা";
      } finally { send.disabled = false; input.focus(); }
    }
    launch.addEventListener("click", () => { panel.classList.add("open"); input.focus(); });
    panel.querySelector("#dreama-close").addEventListener("click", () => panel.classList.remove("open"));
    panel.querySelector("#dreama-form").addEventListener("submit", event => { event.preventDefault(); sendMessage(input.value); });
    panel.querySelector("#dreama-clear").addEventListener("click", () => {
      if (!confirm("এই ডিভাইসে Dreama-র সংরক্ষিত চ্যাট মুছে ফেলবে?")) return;
      history = []; saveHistory(history); draw(); status.textContent = "চ্যাট মুছে ফেলা হয়েছে";
    });
    draw();
  }
  window.DreamaCompanion = { open(){document.getElementById("dreama-panel")?.classList.add("open");}, close(){document.getElementById("dreama-panel")?.classList.remove("open");}, getHistory:readHistory, clear(){localStorage.removeItem(STORE);}, init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true}); else init();
})();
