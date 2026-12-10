/* MINHAJ AI — BOSS Toolkit: 20 local-first practical tools.
   All data stays in this browser's localStorage unless exported by BOSS.
   No external accounts, uploads, payments, or destructive system actions.
*/
(() => {
  "use strict";
  if (window.MinhajBossToolkit) return;
  const KEY = "minhaj-boss-toolkit-v1";
  const $ = id => document.getElementById(id);
  const read = () => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "{}");
      return { notes:d.notes||[], reminders:d.reminders||[], tasks:d.tasks||[], habits:d.habits||[], goals:d.goals||[], journal:d.journal||[], meetings:d.meetings||[], projects:d.projects||[], checklist:d.checklist||[] };
    } catch (_) { return {notes:[],reminders:[],tasks:[],habits:[],goals:[],journal:[],meetings:[],projects:[],checklist:[]}; }
  };
  const save = d => { localStorage.setItem(KEY, JSON.stringify(d)); window.dispatchEvent(new CustomEvent("minhaj-toolkit-updated")); };
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random());
  const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tools = [
    ["task","কাজের তালিকা","কাজ যোগ/সম্পন্ন/মুছুন"],["note","দ্রুত নোট","নোট সংরক্ষণ ও খোঁজা"],["reminder","রিমাইন্ডার","অ্যাপ খোলা থাকলে সময় হলে মনে করাবে"],["focus","ফোকাস টাইমার","২৫ মিনিটের ফোকাস সেশন"],["planner","দৈনিক পরিকল্পনা","আজকের কাজ সাজান"],["habit","অভ্যাস ট্র্যাকার","প্রতিদিনের অভ্যাস নথিভুক্ত"],["goal","লক্ষ্য ট্র্যাকার","লক্ষ্য ও অগ্রগতি লিখুন"],["journal","ব্যক্তিগত জার্নাল","দৈনিক ডায়েরি সংরক্ষণ"],["calculator","ক্যালকুলেটর","সাধারণ হিসাব"],["wordcount","শব্দ গণনা","শব্দ/অক্ষর/লাইন গণনা"],["case","লেখার ধরন বদল","বড়/ছোট হাতের অক্ষর"],["clean","লেখা পরিষ্কার","অতিরিক্ত স্পেস ও ফাঁকা লাইন সরান"],["json","JSON যাচাই","JSON ফরম্যাট/ভুল পরীক্ষা"],["url","URL এনকোড/ডিকোড","লিংক টেক্সট রূপান্তর"],["date","তারিখ হিসাব","তারিখ থেকে দিন ও সপ্তাহের দিন"],["checklist","চেকলিস্ট","লাইন থেকে টিক-লিস্ট"],["meeting","মিটিং নোট","সিদ্ধান্ত ও করণীয় সংরক্ষণ"],["project","প্রজেক্ট ট্র্যাকার","প্রজেক্টের অবস্থা নথিভুক্ত"],["backup","ব্যাকআপ","টুলকিট ডেটা JSON ফাইলে নামান"],["search","নিজের ডেটা খোঁজা","নোট/কাজ/জার্নাল খুঁজুন"]
  ];
  let reminderTimer = null, focusTimer = null, focusEnds = 0;
  function notify(msg) {
    const out=$("bossToolsOutput"); if(out) out.textContent=msg;
    window.dispatchEvent(new CustomEvent("minhaj-assistant-status",{detail:{message:msg}}));
  }
  function calculate(expression) {
    const tokens = String(expression).match(/\\d+(?:\\.\\d+)?|[()+*/%\\-]/g) || [];
    if (tokens.join("") !== String(expression).replace(/\\s+/g,"")) throw Error("হিসাবে অবৈধ চিহ্ন আছে।");
    let i=0;
    function atom(){ const t=tokens[i++]; if(t==="("){const v=add();if(tokens[i++]!==")")throw Error("বন্ধনী মেলেনি।");return v;} if(t==="-")return -atom(); const n=Number(t);if(!Number.isFinite(n))throw Error("সংখ্যা সঠিক নয়।");return n; }
    function mul(){let v=atom();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],b=atom();if((op==="/"||op==="%")&&b===0)throw Error("শূন্য দিয়ে ভাগ করা যায় না।");v=op==="*" ? v*b : op==="/" ? v/b : v%b;}return v;}
    function add(){let v=mul();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],b=mul();v=op==="+"?v+b:v-b;}return v;}
    if(!tokens.length)throw Error("হিসাব লিখুন।");
    const result=add();if(i!==tokens.length||!Number.isFinite(result))throw Error("হিসাবের ফরম্যাট সঠিক নয়।");return result;
  }
  function run(kind, raw) {
    const value=String(raw||"").trim(), d=read(), now=new Date();
    if (!value && !["backup"].includes(kind)) return notify("BOSS, আগে কিছু লিখুন।");
    try {
      switch(kind) {
        case "task": d.tasks.unshift({id:id(),text:value,done:false,at:now.toISOString()}); save(d); return notify("কাজের তালিকায় যোগ হয়েছে।");
        case "note": d.notes.unshift({id:id(),text:value,at:now.toISOString()}); save(d); return notify("নোট সংরক্ষণ হয়েছে।");
        case "reminder": { const parts=value.split("|"); const dt=new Date(parts[0].trim()); const reminderText=(parts.slice(1).join("|").trim()||"আপনার রিমাইন্ডার"); if(!Number.isFinite(dt.getTime())||dt<=now) throw Error("সময় | বার্তা লিখুন (যেমন 2026-12-11 18:30 | মিটিং আছে)।"); d.reminders.push({id:id(),text:reminderText,at:dt.toISOString(),done:false}); save(d); startReminderCheck(); return notify("রিমাইন্ডার সেট হয়েছে: "+reminderText); }
        case "focus": { const mins=Math.min(180,Math.max(1,Number(value)||25)); clearInterval(focusTimer); focusEnds=Date.now()+mins*60000; const tick=()=>{const left=Math.max(0,Math.ceil((focusEnds-Date.now())/1000)); notify("ফোকাস চলছে: "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0")); if(!left){clearInterval(focusTimer);focusTimer=null;notify("BOSS, ফোকাস সেশন শেষ। একটু বিরতি নিন।");}}; tick(); focusTimer=setInterval(tick,1000); return; }
        case "planner": d.goals.unshift({id:id(),text:"আজকের পরিকল্পনা: "+value,at:now.toISOString()}); save(d); return notify("দৈনিক পরিকল্পনা সংরক্ষণ হয়েছে।");
        case "habit": d.habits.unshift({id:id(),text:value,day:now.toISOString().slice(0,10)}); save(d); return notify("আজকের অভ্যাস নথিভুক্ত হয়েছে।");
        case "goal": d.goals.unshift({id:id(),text:value,done:false,at:now.toISOString()}); save(d); return notify("লক্ষ্য সংরক্ষণ হয়েছে।");
        case "journal": d.journal.unshift({id:id(),text:value,at:now.toISOString()}); save(d); return notify("জার্নাল এন্ট্রি সংরক্ষণ হয়েছে।");
        case "calculator": { if(!/^[0-9+*/().%\s-]+$/.test(value)) throw Error("শুধু সংখ্যা ও + - * / % ( ) ব্যবহার করুন।"); const result=Function('"use strict";return ('+value+')')(); if(!Number.isFinite(result)) throw Error("হিসাব করা যায়নি।"); return notify("ফলাফল: "+result); }
        case "wordcount": return notify("শব্দ: "+(value.match(/\S+/g)||[]).length+" · অক্ষর: "+value.length+" · লাইন: "+(value?value.split(/\r?\n/).length:0));
        case "case": return notify("UPPERCASE: "+value.toUpperCase()+"\n lowercase: "+value.toLowerCase());
        case "clean": return notify(value.replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim());
        case "json": { const parsed=JSON.parse(value); return notify(JSON.stringify(parsed,null,2)); }
        case "url": return notify("এনকোড: "+encodeURIComponent(value)+"\nডিকোড: "+decodeURIComponent(value)); 
        case "date": { const dt=new Date(value); if(!Number.isFinite(dt.getTime())) throw Error("সঠিক তারিখ লিখুন (YYYY-MM-DD)।"); return notify("তারিখ: "+dt.toLocaleDateString("bn-BD",{weekday:"long",year:"numeric",month:"long",day:"numeric"})+"\nআজ থেকে ব্যবধান: "+Math.round((dt-now)/86400000)+" দিন"); }
        case "checklist": d.checklist.unshift({id:id(),items:value.split(/\r?\n/).map(x=>({text:x.trim(),done:false})).filter(x=>x.text),at:now.toISOString()}); save(d); return notify("চেকলিস্ট তৈরি হয়েছে: "+value.split(/\r?\n/).filter(x=>x.trim()).length+"টি আইটেম।");
        case "meeting": d.meetings.unshift({id:id(),text:value,at:now.toISOString()}); save(d); return notify("মিটিং নোট সংরক্ষণ হয়েছে।");
        case "project": d.projects.unshift({id:id(),text:value,status:"পরিকল্পনায়",at:now.toISOString()}); save(d); return notify("প্রজেক্ট নথিভুক্ত হয়েছে।");
        case "backup": { const blob=new Blob([JSON.stringify({app:"MINHAJ AI BOSS Toolkit",exportedAt:now.toISOString(),data:d},null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="minhaj-boss-toolkit-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return notify("ব্যাকআপ ফাইল তৈরি হয়েছে।"); }
        case "search": { const q=value.toLocaleLowerCase(); const hits=[]; ["tasks","notes","goals","journal","meetings","projects"].forEach(k=>d[k].forEach(x=>{if(String(x.text||"").toLocaleLowerCase().includes(q))hits.push(k+": "+x.text)})); return notify(hits.length?hits.slice(0,20).join("\n"):"কোনো মিল পাওয়া যায়নি।"); }
        default: return notify("এই টুলটি পাওয়া যায়নি।");
      }
    } catch(e) { notify("BOSS, সমস্যা: "+e.message); }
  }
  function startReminderCheck() {
    if(reminderTimer) return;
    const check=()=>{const d=read();let changed=false;d.reminders.forEach(r=>{if(!r.done&&new Date(r.at)<=new Date()){r.done=true;changed=true;const msg="BOSS, মনে করিয়ে দিচ্ছি: "+r.text;if("Notification"in window&&Notification.permission==="granted")new Notification("MINHAJ AI",{body:msg});notify(msg);}});if(changed)save(d);};
    check(); reminderTimer=setInterval(check,10000);
  }
  function render() {
    if($("bossToolkitButton")) return;
    const panel=document.querySelector(".console-panel"); if(!panel) return;
    const button=document.createElement("button");button.id="bossToolkitButton";button.type="button";button.textContent="✦ ২০টি কাজের টুল";button.style.cssText="width:100%;margin:8px 0;padding:10px;background:#071d2b;color:#8df4ff;border:1px solid #1686a5;border-radius:6px;font-weight:700";
    const dialog=document.createElement("dialog");dialog.id="bossToolkitDialog";dialog.style.cssText="width:min(92vw,620px);max-height:82vh;overflow:auto;background:#061321;color:#d9f7ff;border:1px solid #1686a5;border-radius:12px;padding:16px";
    dialog.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="color:#27eaff">BOSS TOOLKIT · 20 FEATURES</b><button id="bossToolsClose" type="button">বন্ধ</button></div><p style="font-size:12px;color:#9bbbc6">স্থানীয় টুল — ডেটা এই ডিভাইসেই থাকবে। রিমাইন্ডার পেতে অ্যাপ খোলা রাখুন।</p><label for="bossToolsSelect">কাজের টুল</label><select id="bossToolsSelect" style="display:block;width:100%;padding:10px;margin:6px 0 10px;background:#081d2b;color:#d8f7ff;border:1px solid #164254;border-radius:5px">'+tools.map(t=>'<option value="'+t[0]+'">'+t[1]+' — '+t[2]+'</option>').join("")+'</select><textarea id="bossToolsInput" rows="4" placeholder="এখানে তথ্য লিখুন..." style="box-sizing:border-box;width:100%;padding:10px;background:#081d2b;color:#d8f7ff;border:1px solid #164254;border-radius:5px"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button id="bossToolsRun" type="button">চালাও</button><button id="bossToolsBackup" type="button">ব্যাকআপ নাও</button></div><pre id="bossToolsOutput" aria-live="polite" style="white-space:pre-wrap;overflow-wrap:anywhere;min-height:42px;padding:10px;background:#020a12;border:1px solid #164254;color:#9df5ff;border-radius:5px"></pre><div id="bossToolsCounts" style="font-size:11px;color:#9bbbc6"></div>';
    panel.insertBefore(button,panel.querySelector(".console-actions"));
    document.body.append(dialog);
    button.addEventListener("click",()=>dialog.showModal());
    $("bossToolsClose").addEventListener("click",()=>dialog.close());
    $("bossToolsRun").addEventListener("click",()=>run($("bossToolsSelect").value,$("bossToolsInput").value));
    $("bossToolsBackup").addEventListener("click",()=>run("backup",""));
    const updateCounts=()=>{const d=read();$("bossToolsCounts").textContent="কাজ "+d.tasks.length+" · নোট "+d.notes.length+" · রিমাইন্ডার "+d.reminders.length+" · লক্ষ্য "+d.goals.length+" · জার্নাল "+d.journal.length;};
    window.addEventListener("minhaj-toolkit-updated",updateCounts);updateCounts();startReminderCheck();
  }
  window.MinhajBossToolkit=Object.freeze({tools:tools.map(t=>({id:t[0],name:t[1],description:t[2]})),run,summary:()=>{const d=read();return Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.length]));},exportBackup:()=>run("backup","")});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",render,{once:true});else render();
})();
