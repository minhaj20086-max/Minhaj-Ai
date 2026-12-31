/* MYRA MONITOR HUB — twelve integrated workspaces.
   Uses real browser/server signals where available; never fabricates device metrics. */
(() => {
  "use strict";
  const SCREEN_ID = "myraMonitorScreen";
  const HEALTH_URL = "https://minhaj-ai.minhaj20086.workers.dev/health";
  const REPO_URL = "https://github.com/minhaj20086-max/Minhaj-Ai";
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const styles = `
    .myra-hub{box-sizing:border-box;width:100%;height:100%;min-height:0;position:relative;overflow:hidden;background:linear-gradient(135deg,#0b2540 0%,#164c70 42%,#09233c 100%);color:#f4f8ff;font:12px/1.4 "Segoe UI",system-ui,sans-serif}
    .myra-desktop-wallpaper{position:absolute;inset:0;background:radial-gradient(ellipse at 78% 18%,#78d9ee55,transparent 25%),radial-gradient(ellipse at 18% 72%,#367fc455,transparent 34%),linear-gradient(135deg,#0a2039,#145477 55%,#081c36)}
    .myra-desktop-top{position:absolute;top:9px;left:13px;right:13px;display:flex;justify-content:space-between;align-items:center;text-shadow:0 1px 4px #000}
    .myra-os-brand{font-weight:700;letter-spacing:.6px}.myra-os-status{font-size:10px;color:#d4f7ff}
    .myra-desktop-icons{position:absolute;top:45px;left:10px;bottom:48px;width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(65px,auto);align-content:start;gap:5px;padding:3px 8px;overflow:auto}
    .myra-hub-btn{min-width:0;min-height:62px;padding:6px 3px;border:1px solid transparent;border-radius:5px;background:transparent;color:#fff;text-align:center;font:11px "Segoe UI",system-ui;cursor:pointer;text-shadow:0 1px 3px #000}
    .myra-hub-btn:hover,.myra-hub-btn[aria-pressed=true]{background:#ffffff24;border-color:#ffffff55}
    .myra-hub-btn .ico{display:block;font-size:24px;margin-bottom:4px;filter:drop-shadow(0 2px 2px #0008)}
    .myra-window{position:absolute;left:7%;right:7%;top:19%;bottom:56px;display:flex;flex-direction:column;min-height:90px;border:1px solid #d5e3f1;border-radius:7px;background:#f3f6fa;color:#1b2734;box-shadow:0 12px 35px #0008;overflow:hidden}
    .myra-window.is-hidden{display:none}
    .myra-window-titlebar{height:31px;flex:0 0 31px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;background:linear-gradient(90deg,#eaf2fb,#d8e6f5);border-bottom:1px solid #c2d1e0;font-weight:650}
    .myra-window-actions{display:flex;gap:5px}.myra-window-actions button{border:0;border-radius:3px;padding:3px 8px;background:#d8e4f0;color:#26394c;cursor:pointer}
    .myra-hub-content{padding:12px;overflow:auto;min-height:0;flex:1;background:#f8fafc;color:#233244;font-size:12px}
    .myra-hub-content h3{margin:0 0 7px;color:#143c5b;font-size:15px}.myra-hub-content p{margin:5px 0;color:#354b5e}
    .myra-hub-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:8px}
    .myra-hub-stat{padding:8px;border:1px solid #d7e2ec;border-radius:5px;background:#fff}.myra-hub-stat b{display:block;color:#12618a;font-size:14px}.myra-hub-muted{color:#718395!important;font-size:10px}
    .myra-hub-link{color:#0876b9;text-decoration:underline}
    .myra-taskbar{position:absolute;left:0;right:0;bottom:0;height:39px;display:flex;align-items:center;gap:9px;padding:0 10px;background:#101d2bdc;border-top:1px solid #ffffff30;backdrop-filter:blur(14px)}
    .myra-start-button{height:28px;width:34px;border:1px solid #ffffff35;border-radius:5px;background:#ffffff16;color:white;font-size:17px;cursor:pointer}
    .myra-task-label{font-size:10px;color:#e3f5ff}.myra-task-clock{margin-left:auto;text-align:right;color:#fff;font-size:10px}
    @media(max-width:520px){.myra-desktop-icons{grid-template-columns:repeat(3,minmax(0,1fr));top:39px}.myra-window{left:3%;right:3%;top:22%;bottom:49px}.myra-hub-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.myra-taskbar{height:35px}}
  `;
  const modules = [
    ["brain","🧠","Brain","MYRA-র AI সংযোগ, উত্তর তৈরির অবস্থা ও উপলব্ধ মডিউল।"],
    ["heart","💗","Heart","কথা বলা, শোনা ও আবেগ প্রকাশের UI অবস্থা।"],
    ["system","📊","System","এই ব্রাউজারের পাওয়া যায় এমন runtime তথ্য; পূর্ণ CPU/RAM telemetry নয়।"],
    ["video","▶️","Video","ভিডিও সার্চ ও প্লে করার বিদ্যমান মনিটর কন্ট্রোল ব্যবহার করো।"],
    ["code","💻","Coding Lab","GitHub repository, source code ও পরিবর্তনের কাজের জায়গা।"],
    ["server","☁️","Server Room","Cloudflare AI server-এর live health check।"],
    ["voice","🎙️","Voice Studio","MYRA voice service ও browser audio permission-এর অবস্থা।"],
    ["tasks","☑️","Task Center","এই সেশনের কাজের তালিকা ও কাজের ফলাফল।"],
    ["world","🌍","Live World","সময়, আবহাওয়া ও বাইরের তথ্যের দ্রুত লিংক।"],
    ["memory","🧠","Memory","এই ডিভাইসে সংরক্ষিত MYRA monitor activity history।"],
    ["avatar","✨","Avatar","MYRA-র visual state ও animation display।"],
    ["activity","📜","Activity","মনিটর ও সার্ভার চেকের সাম্প্রতিক activity log।"],
    ["selfcare","🛠️","Self Care","MYRA-র নিজস্ব health check, নিরাপদ recovery ও উন্নতির অবস্থা।"]
  ];
  let logs = [];
  let active = "brain";
  const log = (message) => { logs.unshift({time:new Date().toLocaleTimeString(),message}); logs=logs.slice(0,30); try{sessionStorage.setItem("myraMonitorActivity",JSON.stringify(logs));}catch(_){} };
  try { const saved=JSON.parse(sessionStorage.getItem("myraMonitorActivity")||"[]"); if(Array.isArray(saved)) logs=saved.slice(0,30); } catch(_){}
  function shell() {
    const screen=$(SCREEN_ID); if(!screen || screen.classList.contains("monitor-powered-off")) return;
    screen.innerHTML = `<style>${styles}</style><main class="myra-hub"><div class="myra-desktop-wallpaper"></div><nav class="myra-desktop-icons" aria-label="Desktop apps">${modules.map(([id,ico,name])=>`<button class="myra-hub-btn" type="button" data-myra-hub="${id}" aria-pressed="${id===active}"><span class="ico">${ico}</span>${name}</button>`).join("")}</nav><section class="myra-window"><div class="myra-window-titlebar"><span id="myraWindowTitle"></span><div class="myra-window-actions"><button type="button" aria-label="Minimize" data-myra-desktop>—</button></div></div><section class="myra-hub-content" id="myraHubContent" aria-live="polite"></section></section><footer class="myra-taskbar"><button class="myra-start-button" type="button" data-myra-desktop title="Desktop">⊞</button><span class="myra-task-label">MYRA CONTROL CENTER</span><span class="myra-task-clock" id="myraDesktopClock"></span></footer></main>`;
    screen.querySelectorAll("[data-myra-hub]").forEach(btn=>btn.addEventListener("click",()=>open(btn.dataset.myraHub)));
    const windowPanel=screen.querySelector(".myra-window");
    windowPanel?.classList.add("is-hidden");
    screen.querySelectorAll("[data-myra-desktop]").forEach(btn=>btn.addEventListener("click",()=>windowPanel?.classList.add("is-hidden")));
    const clock=screen.querySelector("#myraDesktopClock");if(clock)clock.textContent=new Date().toLocaleString("en-BD",{hour:"2-digit",minute:"2-digit",weekday:"short",day:"2-digit",month:"short"});
  }
  function panel(title,body){const host=$("myraHubContent");if(host)host.innerHTML=`<h3>${title}</h3>${body}`;}
  function stat(label,value,sub=""){return `<div class="myra-hub-stat"><span>${label}</span><b>${value}</b><span class="myra-hub-muted">${sub}</span></div>`;}
  async function health(){
    panel("☁️ Server Control Room",'<p>Cloudflare Worker health পরীক্ষা চলছে…</p>');
    try{const r=await fetch(HEALTH_URL,{method:"GET",cache:"no-store"});const d=await r.json();log("Server health: "+(r.ok?"OK":"HTTP "+r.status));panel("☁️ Server Control Room",`<div class="myra-hub-stats">${stat("Connection",r.ok?"ONLINE":"ERROR")}${stat("Provider",escapeHtml(d.provider||"Unknown"))}${stat("Chat",d.chatConfigured?"Configured":"Not confirmed")}</div><p class="myra-hub-muted">Health endpoint: ${escapeHtml(HEALTH_URL)}</p><p>${r.ok?"সার্ভার health endpoint সাড়া দিয়েছে।":"সার্ভার থেকে সফল health response পাওয়া যায়নি।"}</p>`);}
    catch(e){log("Server health failed: "+(e.message||"network error"));panel("☁️ Server Control Room",`<p>সংযোগ ব্যর্থ: ${escapeHtml(e.message||"Network error")}</p><p class="myra-hub-muted">এটি health check; chat generation আলাদাভাবে পরীক্ষা করতে হবে।</p>`);}
  }
  async function voiceHealth(){
    const url=window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT;
    panel("🎙️ MYRA Voice Studio", '<p>Mithi Tiny voice service পরীক্ষা চলছে…</p>');
    if(!url){panel("🎙️ MYRA Voice Studio", '<p>Mithi Tiny health endpoint configured নয়।</p>');return;}
    try{const r=await fetch(url,{cache:"no-store"});let d={};try{d=await r.json();}catch(_){}log("Mithi Tiny voice health: "+(r.ok?"OK":"HTTP "+r.status));
      panel("🎙️ MYRA Voice Studio", '<div class="myra-hub-stats">'+stat("Voice API",r.ok?"RESPONDED":"ERROR")+stat("Model",escapeHtml(d.model||d.service||"Not reported"))+stat("Model loaded",d.model_loaded===true?"YES":d.model_loaded===false?"NO":"Unknown")+'</div><p class="myra-hub-muted">Endpoint: '+escapeHtml(url)+'</p><p>এটি শুধু health check; অডিও তৈরি ও playback আলাদা পরীক্ষা।</p>');
    }catch(e){log("Mithi Tiny voice health failed: "+(e.message||"network error"));panel("🎙️ MYRA Voice Studio", '<p>Voice service health check ব্যর্থ: '+escapeHtml(e.message||"Network error")+'</p><p class="myra-hub-muted">Railway voice service-এর সংযোগ সমস্যা হতে পারে।</p>');}
  }
  async function worldWeather(){
    panel("🌍 Live World", '<p>সিলেটের লাইভ আবহাওয়া আনা হচ্ছে…</p>');
    try{const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=24.8949&longitude=91.8687&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FDhaka",{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);const d=await r.json();const w=d.current||{};log("Sylhet live weather updated");
      panel("🌍 Live World", '<div class="myra-hub-stats">'+stat("Temperature",w.temperature_2m??"—","°C")+stat("Feels like",w.apparent_temperature??"—","°C")+stat("Humidity",w.relative_humidity_2m??"—","%")+stat("Wind",w.wind_speed_10m??"—","km/h")+stat("Rain",w.precipitation??"—","mm")+stat("Updated",escapeHtml(w.time||"Live"))+'</div><p><a class="myra-hub-link" href="https://www.google.com/search?q=Bangladesh+weather" target="_blank" rel="noopener">Bangladesh weather ↗</a></p><p class="myra-hub-muted">Source: Open-Meteo · Sylhet · current conditions</p>');
    }catch(e){log("Sylhet weather failed: "+(e.message||"network error"));panel("🌍 Live World", '<p>লাইভ আবহাওয়া পাওয়া যায়নি: '+escapeHtml(e.message||"Network error")+'</p>');}
  }
  function render(id){
    active=id;const screen=$(SCREEN_ID);if(!screen)return;
    const windowPanel=screen.querySelector(".myra-window");
    windowPanel?.classList.remove("is-hidden");
    const title=screen.querySelector("#myraWindowTitle");
    const selected=modules.find(m=>m[0]===id);
    if(title)title.textContent=selected?selected[2]:"";
    screen.querySelectorAll("[data-myra-hub]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.myraHub===id)));
    const now=new Date();
    switch(id){
      case "brain": panel("🧠 MYRA Brain",'<p>MYRA-র AI chat ও response pipeline-এর workspace.</p><div class="myra-hub-stats">'+stat("AI endpoint","Cloudflare","MYRA chat bridge") + stat("Monitor","ACTIVE","এই workspace চলছে") + stat("Model","Server-side","নির্বাচিত মডেল সার্ভার নিয়ন্ত্রণ করে")+'</div><p class="myra-hub-muted">মডেল/চিন্তার অভ্যন্তরীণ অবস্থা প্রকাশিত না হলে এখানে অনুমান করে দেখানো হবে না।</p>');break;
      case "heart": panel("💗 MYRA Heart",'<p>MYRA-র কথা বলা ও শোনার visual status.</p><div class="myra-hub-stats">'+stat("Voice UI",$("voiceBtn")?"Available":"Not detected","পেজে voice control") + stat("Microphone",navigator.mediaDevices?.getUserMedia?"Browser API available":"Not available","অনুমতি প্রয়োজন হতে পারে") + stat("Audio","Browser","ডিভাইসের অডিও আউটপুট")+'</div><p>বাস্তব voice state MYRA voice controller থেকে সংযুক্ত হলে এখানে live হবে।</p>');break;
      case "system": {const mem=performance.memory;panel("📊 System Monitor",'<div class="myra-hub-stats">'+stat("Browser",escapeHtml(navigator.userAgent.includes("Android")?"Android browser":"Web browser"))+stat("Memory",mem?Math.round(mem.usedJSHeapSize/1048576)+" MB":"Unavailable",mem?"JS heap used":"Browser API দেয়নি")+stat("Online",navigator.onLine?"YES":"NO","Network state")+'</div><p class="myra-hub-muted">ওয়েব পেজ থেকে ফোন/PC-র সম্পূর্ণ CPU, RAM বা তাপমাত্রা পড়া যায় না; তাই সেগুলো ভুয়া দেখানো হচ্ছে না।</p>');break;}
      case "video": panel("▶️ MYRA Video Screen",'<p>মনিটরের বিদ্যমান ভিডিও সার্চ ও প্লে কন্ট্রোল ব্যবহার করো।</p><p>ভিডিও/গান সার্চের ইনপুট মনিটরের নিচে রয়েছে।</p>');break;
      case "code": { const host=$("myraHubContent"); if(window.MyraCodingLab?.render) window.MyraCodingLab.render(host); else panel("💻 MYRA Coding Lab",`<p>Project repository: <a class="myra-hub-link" href="${REPO_URL}" target="_blank" rel="noopener">Minhaj-Ai on GitHub ↗</a></p><p>Coding Lab module লোড হয়নি।</p>`); break; }
      case "server": health();break;
      case "voice": voiceHealth();break;
      case "tasks": panel("☑️ MYRA Task Center",'<p>চলমান কাজ ও ফলাফল এখানে দেখানো হবে।</p><p>নতুন কাজের নির্দেশ দিতে নিচের MYRA command/chat box ব্যবহার করো।</p>');break;
      case "world": worldWeather();break;
      case "memory": {const m=window.MyraMemory;const data=m?.getAll?.()||{};const activity=m?.getActivity?.()||[];const facts=data.importantFacts||[];panel("🧠 MYRA Memory", '<div class="myra-hub-stats">'+stat("Memory",m?(m.isEnabled?.()===false?"OFF":"ON"):"Not loaded")+stat("Activity records",activity.length)+stat("Important facts",facts.length)+'</div><p>Memory storage: এই ব্রাউজারের MYRA local memory.</p><p class="myra-hub-muted">ব্যক্তিগত তথ্য স্ক্রিনে প্রকাশ না করে শুধু রেকর্ড সংখ্যা দেখানো হয়।</p>');break;}
      case "avatar": panel("✨ MYRA Avatar",'<p>MYRA-র বর্তমান visual workspace.</p><div class="myra-hub-stats">'+stat("Visual Core","READY","UI module")+stat("Motion","CSS","Browser animation")+stat("Face","Hidden","No face display")+'</div>');break;
      case "activity": panel("📜 Activity History",logs.length?logs.map(x=>`<p>[${escapeHtml(x.time)}] ${escapeHtml(x.message)}</p>`).join(""):'<p>এখনো কোনো activity log নেই। Server check চালালে এখানে দেখা যাবে।');break;
      case "selfcare": {
        const report=window.MyraSelfRepair?.getStatus?.()||{};
        const last=report.lastRepair||{};
        const unresolved=last.unresolved||[];
        const state=report.running?"RECOVERING":unresolved.length?"NEEDS ATTENTION":"MONITORING";
        const body='<div class="myra-hub-stats">'+stat("Status",state,"স্বয়ংক্রিয় পর্যবেক্ষণ")+stat("Recovery attempts",report.attempts??0,"এই সেশনে")+stat("Last check",last.checkedAt?new Date(last.checkedAt).toLocaleTimeString():"Pending")+'</div><p>MYRA প্রতি ৫ মিনিটে runtime, AI সার্ভার, Python worker ও Mithi voice health পরীক্ষা করে। নিরাপদ recovery নিজে চেষ্টা করে; সোর্স কোড, API key, voice settings বা ব্যক্তিগত তথ্য নিজে থেকে বদলায় না।</p><p><b>বাকি সমস্যা:</b> '+(unresolved.length?escapeHtml(unresolved.join(", ")):"সর্বশেষ রিপোর্টে কোনো অমীমাংসিত সমস্যা নেই।")+'</p><button type="button" id="myraSelfCheckNow" style="padding:8px 12px;border:1px solid #9ab7ce;border-radius:5px;background:#e5eef7;color:#18364d">এখনই পরীক্ষা ও নিরাপদ recovery</button><p class="myra-hub-muted">বাইরের অনুমতি বা সার্ভার-অ্যাক্সেস লাগলে কারণ লগ করবে।</p>';
        panel("🛠️ MYRA SELF-MANAGEMENT",body);
        screen.querySelector("#myraSelfCheckNow")?.addEventListener("click",async()=>{const button=screen.querySelector("#myraSelfCheckNow");if(button){button.disabled=true;button.textContent="পরীক্ষা চলছে…";}try{await window.MyraSelfRepair?.repairSafe?.({automatic:false,reason:"monitor-manual"});}catch(error){log("Self repair failed: "+(error.message||error));}render("selfcare");});
        break;
      }
      default: panel("MYRA MONITOR","<p>Workspace unavailable.</p>");
    }
  }
  function open(id){if(!modules.some(m=>m[0]===id))return;active=id;log("Opened "+id+" workspace");render(id);}
  window.addEventListener("myra-safe-repair-complete",event=>{const d=event.detail||{};log("Self repair completed: "+((d.unresolved||[]).length?d.unresolved.join(", "):"no unresolved issue"));});
  window.addEventListener("myra-self-management-status",event=>{const d=event.detail||{};log("Self management: "+(d.state||"updated"));});
  window.addEventListener("myra-self-management-blocked",event=>{const d=event.detail||{};log("Automatic recovery limit reached: "+((d.unresolved||[]).join(", ")||"unknown"));});

  // Unified event bridge: every connected MYRA module can publish status to one monitor.
  const liveState = { events: 0, lastEvent: null, errors: [], tasks: [] };
  function track(module, message, detail = {}) {
    const item = { module: String(module || "MYRA").slice(0, 60), message: String(message || "").slice(0, 320), at: new Date().toISOString() };
    liveState.events++;
    liveState.lastEvent = item;
    if (/error|failed|ব্যর্থ|সমস্যা|blocked/i.test(item.message)) liveState.errors.unshift(item);
    if (/task|কাজ|প্রস্তাব/i.test(item.module + " " + item.message)) liveState.tasks.unshift(item);
    liveState.errors = liveState.errors.slice(0, 30);
    liveState.tasks = liveState.tasks.slice(0, 40);
    log(item.module + ": " + item.message);
    window.dispatchEvent(new CustomEvent("myra:monitor-event", { detail: item }));
    return item;
  }
  const monitoredEvents = [
    "myra:chat-message", "minhaj-chat-message", "myra:runtime-status",
    "minhaj-assistant-status", "myra-processing-start", "myra-processing-stop",
    "myra-self-diagnostic-complete", "myra-safe-repair-complete",
    "myra-self-management-status", "myra-self-management-blocked",
    "minhaj-ai:task-proposals-ready", "minhaj-ai:task-approved", "minhaj-ai:task-rejected",
    "myra:github-upload-complete", "myra:github-upload-failed",
    "myra:emotion-changed", "myra:brain-activity", "myra:voice-start",
    "myra:voice-end", "myra:voice-error", "minhaj-backend-health",
    "myra-diagnostic-issue"
  ];
  monitoredEvents.forEach(name => window.addEventListener(name, event => {
    const d = event.detail || {};
    const message = d.message || d.task || d.status || d.error ||
      (d.role ? d.role + ": " + (d.message || "") : "event received");
    track(name, message, d);
  }));
  window.addEventListener("error", event => track("JavaScript Error", event.message || "Unknown error"));
  window.addEventListener("unhandledrejection", event => track("Promise Error", event.reason?.message || event.reason || "Unhandled rejection"));
  window.MyraMonitorHub = Object.assign(window.MyraMonitorHub || {}, {
    track,
    getLiveState: () => ({ events: liveState.events, lastEvent: liveState.lastEvent, errors: liveState.errors.slice(), tasks: liveState.tasks.slice() })
  });

  window.MyraMonitorHub={open,refresh:()=>{if(!$(SCREEN_ID))return;shell();},log};
  function start(){
    const screen=$(SCREEN_ID);if(!screen)return;
    const power=$("monitorPower");
    if(power&&!power.dataset.hubBound){power.dataset.hubBound="1";power.addEventListener("click",()=>setTimeout(()=>{if(!screen.classList.contains("monitor-powered-off"))shell();},80));}
    if(!screen.classList.contains("monitor-powered-off"))shell();
    window.addEventListener("online",()=>log("Network online"));
    window.addEventListener("offline",()=>log("Network offline"));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();