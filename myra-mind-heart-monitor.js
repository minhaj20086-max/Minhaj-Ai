/* MYRA MIND & HEART MONITOR — transparent runtime visualization, not a claim of human consciousness. */
(() => {
  "use strict";
  if (window.MyraMindHeartMonitor) return;
  const screen = document.getElementById("myraMonitorScreen");
  if (!screen) return;

  const css = document.createElement("style");
  css.id = "myra-mind-heart-style";
  css.textContent = `
    .myra-mh{width:100%;height:100%;min-height:300px;overflow:auto;box-sizing:border-box;padding:14px;color:#d9f8ff;background:radial-gradient(ellipse at 50% 38%,#102d42 0%,#07131f 55%,#03080e 100%);font:12px system-ui,sans-serif}
    .myra-mh-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;color:#a8f5ff;font-weight:800;letter-spacing:1.4px}
    .myra-mh-head small{color:#79aab8;font-weight:500;letter-spacing:0}
    .myra-mh-visual{display:grid;grid-template-columns:minmax(0,1fr) minmax(100px,.7fr);gap:10px;align-items:center;margin:12px 0}
    .myra-mh-brain{width:100%;max-height:220px;filter:drop-shadow(0 0 12px #36c9ff66);animation:myraPulse 3s ease-in-out infinite}
    .myra-mh-heart{font-size:72px;text-align:center;color:#ff607b;text-shadow:0 0 18px #ff315c,0 0 38px #ff315c88;animation:myraBeat 1.5s ease-in-out infinite}
    .myra-mh-heart-label{text-align:center;color:#ff9cad;font-weight:800;letter-spacing:2px}
    .myra-mh-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    .myra-mh-card{border:1px solid #214b5c;border-radius:9px;background:#081b28d9;padding:9px;min-width:0}
    .myra-mh-card b{display:block;color:#8ceeff;font-size:11px;margin-bottom:4px}
    .myra-mh-card span{color:#c6dce5;overflow-wrap:anywhere}
    .myra-mh-log{margin-top:9px;border:1px solid #244353;border-radius:9px;padding:9px;background:#06131d}
    .myra-mh-log strong{color:#8ceeff}
    .myra-mh-events{display:grid;gap:5px;margin-top:7px;max-height:120px;overflow:auto}
    .myra-mh-event{border-left:2px solid #48cde7;padding:4px 7px;background:#0a202b;color:#bed8e2;overflow-wrap:anywhere}
    .myra-mh-close{border:1px solid #376477;border-radius:7px;background:#102b39;color:#d8faff;padding:6px 9px}
    @keyframes myraPulse{50%{transform:scale(1.025);filter:drop-shadow(0 0 20px #36c9ff99)}}
    @keyframes myraBeat{0%,100%{transform:scale(1)}12%{transform:scale(1.1)}24%{transform:scale(1)}38%{transform:scale(1.06)}}
    @media(max-width:420px){.myra-mh-visual{grid-template-columns:1fr .65fr}.myra-mh{padding:9px}.myra-mh-heart{font-size:56px}}
  `;
  document.head.append(css);

  const state = { emotion: "নিরপেক্ষ", thought: "অপেক্ষায়", lastInput: "এখনো কোনো নতুন নির্দেশ নেই", lastReply: "এখনো কোনো উত্তর নেই", runtimeStatus: "প্রস্তুত", events: [] };
  const safe = value => String(value ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).slice(0, 220);
  const available = obj => obj ? "সংযুক্ত" : "এখনো সংযুক্ত নয়";
  function snapshot() {
    const memory = window.MyraMemory;
    const cognitive = window.MyraCognitiveEngine;
    const emotion = window.MyraEmotion;
    const voice = window.MyraMithiTiny || window.MyraVoiceEngine || window.MyraAudioPlayer;
    const net = navigator.onLine ? "অনলাইন" : "অফলাইন";
    const chat = window.MinhajAIChat, agents = window.MyraAgentHub, hybrid = window.MyraHybridMemory || window.MyraHybridMemorySystem, settings = window.MyraSettings;
    return { memory: available(memory) + (memory?.isEnabled?.() === false ? " · বন্ধ" : " · চালু"), memoryCount: memory?.getActivity?.()?.length ?? 0, hybridMemory: available(hybrid), cognitive: available(cognitive), emotion: available(emotion), voice: available(voice), aiServer: available(chat), agents: available(agents), settings: available(settings), network: net };
  }
  function render() {
    const s = snapshot();
    screen.classList.remove("monitor-powered-off");
    screen.innerHTML = `
      <section class="myra-mh" aria-label="MYRA mind and heart live monitor">
        <div class="myra-mh-head"><span>MYRA MIND & HEART</span><button class="myra-mh-close" type="button" id="myraMhClose">বন্ধ</button><small>লাইভ সিস্টেম ভিউ · AI runtime</small></div>
        <div class="myra-mh-visual">
          <svg class="myra-mh-brain" viewBox="0 0 320 220" role="img" aria-label="Abstract animated neural network">
            <defs><radialGradient id="mhGlow"><stop stop-color="#4eeaff" stop-opacity=".45"/><stop offset="1" stop-color="#174d79" stop-opacity="0"/></radialGradient></defs>
            <ellipse cx="160" cy="112" rx="145" ry="100" fill="url(#mhGlow)"/>
            <g fill="none" stroke="#4ddfff" stroke-width="2" opacity=".82">
              <path d="M157 35 C110 10 60 45 69 89 C29 112 62 177 111 174 C125 205 158 185 160 160 C166 190 199 202 214 173 C265 176 290 117 250 88 C260 40 207 12 163 36Z"/>
              <path d="M160 36V183M82 70L151 103L95 145L160 160L225 143L170 104L240 70M69 89L151 103L214 173M250 88L170 104L111 174"/>
              <path d="M112 47L151 103L160 36L206 48L170 104L214 173M95 145L160 160L225 143"/>
            </g>
            <g fill="#c4fbff">
              <circle cx="157" cy="35" r="5"/><circle cx="69" cy="89" r="5"/><circle cx="250" cy="88" r="5"/><circle cx="111" cy="174" r="5"/><circle cx="214" cy="173" r="5"/><circle cx="160" cy="160" r="6"/><circle cx="151" cy="103" r="5"/><circle cx="170" cy="104" r="5"/><circle cx="95" cy="145" r="4"/><circle cx="225" cy="143" r="4"/>
            </g>
            <g fill="#54eaff"><circle cx="125" cy="73" r="3"><animate attributeName="opacity" values=".25;1;.25" dur="1.8s" repeatCount="indefinite"/></circle><circle cx="199" cy="78" r="3"><animate attributeName="opacity" values="1;.2;1" dur="2.2s" repeatCount="indefinite"/></circle><circle cx="135" cy="143" r="3"><animate attributeName="opacity" values=".2;1;.2" dur="1.4s" repeatCount="indefinite"/></circle></g>
          </svg>
          <div><div class="myra-mh-heart">♥</div><div class="myra-mh-heart-label">HEART</div><div class="myra-mh-card" style="margin-top:10px"><b>বর্তমান আবেগ</b><span id="myraMhEmotion">${safe(state.emotion)}</span></div></div>
        </div>
        <div class="myra-mh-grid">
          <div class="myra-mh-card"><b>🧠 COGNITIVE ENGINE</b><span>${s.cognitive}</span></div>
          <div class="myra-mh-card"><b>💾 LONG-TERM MEMORY</b><span>${s.memory} · ${s.memoryCount} records</span></div>
          <div class="myra-mh-card"><b>☁ HYBRID MEMORY</b><span>${s.hybridMemory}</span></div>
          <div class="myra-mh-card"><b>💗 EMOTION MODEL</b><span>${s.emotion}</span></div>
          <div class="myra-mh-card"><b>🔊 VOICE OUTPUT</b><span>${s.voice}</span></div>
          <div class="myra-mh-card"><b>🤖 AI CHAT / SERVER BRIDGE</b><span>${s.aiServer}</span></div>
          <div class="myra-mh-card"><b>🧩 AGENT HUB</b><span>${s.agents}</span></div>
          <div class="myra-mh-card"><b>⚙ SETTINGS</b><span>${s.settings}</span></div>
          <div class="myra-mh-card"><b>🌐 NETWORK</b><span>${s.network}</span></div>
          <div class="myra-mh-card"><b>⚡ CURRENT PROCESS</b><span id="myraMhThought">${safe(state.thought)}</span></div>
        </div>
        <div class="myra-mh-log"><strong>MYRA SYSTEM STATUS</strong><div id="myraMhStatus">${safe(state.runtimeStatus)}</div><strong style="display:block;margin-top:8px">সর্বশেষ MYRA উত্তর</strong><div id="myraMhReply">${safe(state.lastReply)}</div></div>
        <div class="myra-mh-log"><strong>সর্বশেষ ইনপুট</strong><div id="myraMhInput">${safe(state.lastInput)}</div><div class="myra-mh-events" id="myraMhEvents">${state.events.slice(-8).reverse().map(x=>'<div class="myra-mh-event">'+safe(x)+'</div>').join("") || '<div class="myra-mh-event">এখনো কোনো লাইভ activity event আসেনি।</div>'}</div></div>
        <small style="display:block;color:#7195a5;margin-top:8px">এটি MYRA-র সংযুক্ত সফটওয়্যার মডিউল ও পাওয়া activity event দেখায়; মানুষের মস্তিষ্ক বা ব্যক্তিগত সচেতন চিন্তার সরাসরি দৃশ্য নয়।</small>
      </section>`;
    document.getElementById("myraMhClose")?.addEventListener("click", () => { screen.innerHTML = ""; });
  }
  function event(message) {
    state.thought = String(message || "প্রক্রিয়া চলছে");
    state.events.push(state.thought);
    if (state.events.length > 30) state.events.shift();
    if (screen.querySelector(".myra-mh")) render();
  }
  function show(input) {
    if (input) state.lastInput = String(input);
    render();
    const output = document.getElementById("monitorOutput");
    const task = document.getElementById("monitorTaskState");
    if (output) output.textContent = "MYRA-র Mind & Heart live view মনিটরে দেখানো হচ্ছে।";
    if (task) task.textContent = "MIND & HEART";
    window.dispatchEvent(new CustomEvent("myra:brain-activity", {detail:{module:"MIND & HEART",message:"মস্তিষ্ক ও হৃদয়ের live monitor খোলা হয়েছে।"}}));
    return true;
  }
  function observeInput(message) {
    state.lastInput = String(message || "").slice(0, 220);
    const emotion = window.MyraEmotion?.detectEmotion?.(message);
    if (emotion) state.emotion = emotion;
    state.thought = "নতুন নির্দেশ গ্রহণ ও বিশ্লেষণ";
    event("ইনপুট গ্রহণ: " + state.lastInput);
    if (screen.querySelector(".myra-mh")) render();
  }
  window.addEventListener("myra:chat-message", e => { const d=e.detail||{}; if(d.role==="assistant") state.lastReply=String(d.message||"").slice(0,220); if(d.role==="user") state.lastInput=String(d.message||"").slice(0,220); event((d.role==="user"?"BOSS: ":"MYRA: ")+String(d.message||"")); });
  window.addEventListener("myra:runtime-status", e => { state.runtimeStatus=String(e.detail?.message||"প্রস্তুত"); event("SYSTEM STATUS: "+state.runtimeStatus); });
  window.addEventListener("online",()=>{state.runtimeStatus="ইন্টারনেট সংযুক্ত";event(state.runtimeStatus);}); window.addEventListener("offline",()=>{state.runtimeStatus="ইন্টারনেট সংযোগ বিচ্ছিন্ন";event(state.runtimeStatus);});
  ["myra:brain-activity","myra:task-started","myra:task-progress","myra:task-failed","myra-task-completed","myra-memory-ready"].forEach(name => {
    window.addEventListener(name, e => event(e.detail?.message || e.detail?.task || e.detail?.status || name));
  });
  window.addEventListener("myra:emotion-changed", e => {
    state.emotion = String(e.detail?.emotion || e.detail || "নিরপেক্ষ");
    event("আবেগের অবস্থা: " + state.emotion);
  });
  window.MyraMindHeartMonitor = Object.freeze({ show, observeInput, event, getState: () => ({...state, modules:snapshot()}) });
  setInterval(() => { if (screen.querySelector(".myra-mh")) render(); }, 5000);
  console.info("MYRA Mind & Heart monitor ready.");
})();