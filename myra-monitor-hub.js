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
    .myra-hub{box-sizing:border-box;width:100%;height:100%;min-height:0;padding:clamp(9px,1.5vw,18px);overflow:auto;background:radial-gradient(ellipse at 50% 0%,#102d3b 0,#07111b 52%,#03070c 100%);color:#e5faff;font:12px/1.45 system-ui,sans-serif}
    .myra-hub-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
    .myra-hub-brand{font-weight:800;letter-spacing:2px;color:#b8f5ff}.myra-hub-live{color:#73e9b9;font-size:10px}
    .myra-hub-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
    .myra-hub-btn{min-height:62px;padding:8px 5px;border:1px solid #244c5b;border-radius:9px;background:linear-gradient(145deg,#102a38,#08131d);color:#d9f7ff;text-align:center;font:600 11px system-ui;cursor:pointer}
    .myra-hub-btn:active,.myra-hub-btn[aria-pressed=true]{border-color:#68dff2;background:#123b4a;box-shadow:0 0 12px #25c4e433}
    .myra-hub-btn .ico{display:block;font-size:19px;margin-bottom:3px}
    .myra-hub-content{margin-top:10px;padding:clamp(10px,1.5vw,16px);min-height:78px;border:1px solid #1a3a48;border-radius:10px;background:#061019dd}
    .myra-hub-content h3{margin:0 0 6px;color:#9cecff;font-size:14px}.myra-hub-content p{margin:4px 0;color:#c3dce3}
    .myra-hub-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:8px}
    .myra-hub-stat{padding:8px;border:1px solid #193846;border-radius:8px;background:#0a1b26}.myra-hub-stat b{display:block;color:#a8efff;font-size:14px}
    .myra-hub-link{color:#8eeaff;text-decoration:underline}.myra-hub-muted{color:#8caab5!important;font-size:10px}
    @media(max-width:520px){.myra-hub-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.myra-hub-btn{min-height:58px}.myra-hub-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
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
    ["activity","📜","Activity","মনিটর ও সার্ভার চেকের সাম্প্রতিক activity log।"]
  ];
  let logs = [];
  let active = "brain";
  const log = (message) => { logs.unshift({time:new Date().toLocaleTimeString(),message}); logs=logs.slice(0,30); try{sessionStorage.setItem("myraMonitorActivity",JSON.stringify(logs));}catch(_){} };
  try { const saved=JSON.parse(sessionStorage.getItem("myraMonitorActivity")||"[]"); if(Array.isArray(saved)) logs=saved.slice(0,30); } catch(_){}
  function shell() {
    const screen=$(SCREEN_ID); if(!screen || screen.classList.contains("monitor-powered-off")) return;
    screen.innerHTML = `<style>${styles}</style><main class="myra-hub"><div class="myra-hub-top"><span class="myra-hub-brand">MINHAJ · MYRA CONTROL</span><span class="myra-hub-live">● MONITOR READY</span></div><nav class="myra-hub-grid" aria-label="MYRA workspaces">${modules.map(([id,ico,name])=>`<button class="myra-hub-btn" type="button" data-myra-hub="${id}" aria-pressed="${id===active}"><span class="ico">${ico}</span>${name}</button>`).join("")}</nav><section class="myra-hub-content" id="myraHubContent" aria-live="polite"></section></main>`;
    screen.querySelectorAll("[data-myra-hub]").forEach(btn=>btn.addEventListener("click",()=>open(btn.dataset.myraHub)));
    render(active);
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
    screen.querySelectorAll("[data-myra-hub]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.myraHub===id)));
    const now=new Date();
    switch(id){
      case "brain": panel("🧠 MYRA Brain",'<p>MYRA-র AI chat ও response pipeline-এর workspace.</p><div class="myra-hub-stats">'+stat("AI endpoint","Cloudflare","MYRA chat bridge") + stat("Monitor","ACTIVE","এই workspace চলছে") + stat("Model","Server-side","নির্বাচিত মডেল সার্ভার নিয়ন্ত্রণ করে")+'</div><p class="myra-hub-muted">মডেল/চিন্তার অভ্যন্তরীণ অবস্থা প্রকাশিত না হলে এখানে অনুমান করে দেখানো হবে না।</p>');break;
      case "heart": panel("💗 MYRA Heart",'<p>MYRA-র কথা বলা ও শোনার visual status.</p><div class="myra-hub-stats">'+stat("Voice UI",$("voiceBtn")?"Available":"Not detected","পেজে voice control") + stat("Microphone",navigator.mediaDevices?.getUserMedia?"Browser API available":"Not available","অনুমতি প্রয়োজন হতে পারে") + stat("Audio","Browser","ডিভাইসের অডিও আউটপুট")+'</div><p>বাস্তব voice state MYRA voice controller থেকে সংযুক্ত হলে এখানে live হবে।</p>');break;
      case "system": {const mem=performance.memory;panel("📊 System Monitor",'<div class="myra-hub-stats">'+stat("Browser",escapeHtml(navigator.userAgent.includes("Android")?"Android browser":"Web browser"))+stat("Memory",mem?Math.round(mem.usedJSHeapSize/1048576)+" MB":"Unavailable",mem?"JS heap used":"Browser API দেয়নি")+stat("Online",navigator.onLine?"YES":"NO","Network state")+'</div><p class="myra-hub-muted">ওয়েব পেজ থেকে ফোন/PC-র সম্পূর্ণ CPU, RAM বা তাপমাত্রা পড়া যায় না; তাই সেগুলো ভুয়া দেখানো হচ্ছে না।</p>');break;}
      case "video": panel("▶️ MYRA Video Screen",'<p>মনিটরের বিদ্যমান ভিডিও সার্চ ও প্লে কন্ট্রোল ব্যবহার করো।</p><p>ভিডিও/গান সার্চের ইনপুট মনিটরের নিচে রয়েছে।</p>');break;
      case "code": panel("💻 MYRA Coding Lab",`<p>Project repository: <a class="myra-hub-link" href="${REPO_URL}" target="_blank" rel="noopener">Minhaj-Ai on GitHub ↗</a></p><p>MYRA-র কোড পরিবর্তন ও GitHub upload-এর আগে BOSS-এর অনুমতি নিতে হবে।</p>`);break;
      case "server": health();break;
      case "voice": voiceHealth();break;
      case "tasks": panel("☑️ MYRA Task Center",'<p>চলমান কাজ ও ফলাফল এখানে দেখানো হবে।</p><p>নতুন কাজের নির্দেশ দিতে নিচের MYRA command/chat box ব্যবহার করো।</p>');break;
      case "world": worldWeather();break;
      case "memory": {const m=window.MyraMemory;const data=m?.getAll?.()||{};const activity=m?.getActivity?.()||[];const facts=data.importantFacts||[];panel("🧠 MYRA Memory", '<div class="myra-hub-stats">'+stat("Memory",m?(m.isEnabled?.()===false?"OFF":"ON"):"Not loaded")+stat("Activity records",activity.length)+stat("Important facts",facts.length)+'</div><p>Memory storage: এই ব্রাউজারের MYRA local memory.</p><p class="myra-hub-muted">ব্যক্তিগত তথ্য স্ক্রিনে প্রকাশ না করে শুধু রেকর্ড সংখ্যা দেখানো হয়।</p>');break;}
      case "avatar": panel("✨ MYRA Avatar",'<p>MYRA-র বর্তমান visual workspace.</p><div class="myra-hub-stats">'+stat("Visual Core","READY","UI module")+stat("Motion","CSS","Browser animation")+stat("Face","Hidden","No face display")+'</div>');break;
      case "activity": panel("📜 Activity History",logs.length?logs.map(x=>`<p>[${escapeHtml(x.time)}] ${escapeHtml(x.message)}</p>`).join(""):'<p>এখনো কোনো activity log নেই। Server check চালালে এখানে দেখা যাবে।');break;
      default: panel("MYRA MONITOR","<p>Workspace unavailable.</p>");
    }
  }
  function open(id){if(!modules.some(m=>m[0]===id))return;active=id;log("Opened "+id+" workspace");render(id);}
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