/* ROOM 03 — BOSS private command room, roster, attendance and local file cabinet. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const youtube = [
    {id:"editor",name:"সম্পাদক",role:"ভিডিও এডিটিং, কাটিং, সাবটাইটেল ও থাম্বনেইল",icon:"✂️"},
    {id:"trend",name:"ট্রেন্ড",role:"অনলাইন ট্রেন্ড ও জনপ্রিয় বিষয়",icon:"📈"},
    {id:"writer",name:"লেখক",role:"ভিডিও স্ক্রিপ্ট, শিরোনাম ও বর্ণনা",icon:"✍️"},
    {id:"manager",name:"পরিচালক",role:"YouTube চ্যানেল ও প্রকাশনা পরিকল্পনা",icon:"🎬"},
    {id:"composer",name:"সুরকার",role:"মিউজিক ও ব্যাকগ্রাউন্ড স্কোর",icon:"🎼"},
    {id:"audio",name:"শব্দশিল্পী",role:"ভয়েস ও সাউন্ড ইফেক্ট",icon:"🎧"},
    {id:"songwriter",name:"গীতিকার",role:"গানের কথা ও সুরের ধারণা",icon:"🎤"}
  ].map(x=>({...x,team:"youtube",teamName:"টিম ১ — YouTube"}));
  const ghost = [
    {id:"github-lead",name:"GitHub",role:"প্রজেক্ট ও কোড সমন্বয়",icon:"🐙"},
    {id:"copilot-helper",name:"Copilot",role:"কোডিং ও ডিবাগিং সহায়তা",icon:"🤖"},
    {id:"ghost-writer",name:"ভূতুড়ে গল্পকার",role:"ভূতের গল্প ও স্ক্রিপ্ট",icon:"👻"},
    {id:"cartoon-designer",name:"কার্টুন ডিজাইনার",role:"চরিত্র ও দৃশ্য ডিজাইন",icon:"🎨"},
    {id:"animation-audio",name:"অ্যানিমেশন ও সাউন্ড",role:"অ্যানিমেশন, ভয়েস ও সাউন্ড",icon:"🎬"},
    {id:"youtube-director",name:"YouTube পরিচালক",role:"থাম্বনেইল ও প্রকাশনা প্রস্তুতি",icon:"📺"}
  ].map(x=>({...x,team:"ghost",teamName:"টিম ২ — ভূতের গল্প"}));
  const advisors = [
    {id:"gemini-advisor",name:"জেমিনি",role:"গবেষণা, তথ্য যাচাই ও পরামর্শ",icon:"✧",team:"advisors",teamName:"বিশেষ উপদেষ্টা"},
    {id:"chatgpt-advisor",name:"চ্যাটজিপিটি",role:"কোডিং, পরিকল্পনা ও সমস্যা সমাধান",icon:"◎",team:"advisors",teamName:"বিশেষ উপদেষ্টা"}
  ];
  const myra = {id:"myra",name:"MYRA",role:"ROOM 03 স্মৃতি ও সমন্বয় সহকারী",icon:"💠",team:"advisors",teamName:"বিশেষ উপদেষ্টা"};
  const members=[...youtube,...ghost,...advisors,myra];
  const ATTEND="minhaj_room03_attendance_v1", FILES="minhaj_room03_files_v1", LOG="minhaj_room03_log_v1";
  const read=(key,fallback)=>{try{const x=JSON.parse(localStorage.getItem(key)||"null");return x??fallback;}catch(_){return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(_){return false;}};
  let attendance=new Set(read(ATTEND,[]));
  let selected=new Set();
  let activeTab="members";
  let busy=false;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function log(speaker,message,kind="room"){const entries=read(LOG,[]);entries.push({speaker,message,kind,at:new Date().toISOString()});write(LOG,entries.slice(-500));window.MyraMemory?.record?.("ROOM 03",speaker,message,kind);}
  function status(message){const el=$("room03Status");if(el)el.textContent=message;}
  function setAttendance(ids,join){
    ids.forEach(id=>{if(join)attendance.add(id);else attendance.delete(id);});
    write(ATTEND,[...attendance]);renderMembers();renderSummary();
    const names=ids.map(id=>members.find(m=>m.id===id)?.name).filter(Boolean);
    const action=join?"ROOM 03-এ যোগ দিয়েছে":"ROOM 03 থেকে বিদায় নিয়েছে";
    if(names.length)log("BOSS",names.join(", ")+" — "+action,join?"summon":"dismiss");
    status(names.length?names.join(", ")+" "+action+"।":"কোনো সদস্য নির্বাচন করা হয়নি।");
  }
  function renderSummary(){
    const count=$("room03PresentCount");if(count)count.textContent=attendance.size+" / 16 উপস্থিত";
    const list=$("room03PresentNames");if(list)list.textContent=members.filter(m=>attendance.has(m.id)).map(m=>m.name).join(" • ")||"এখনও কাউকে ডাকা হয়নি";
  }
  function renderMembers(){
    const host=$("room03Roster");if(!host)return;
    const groups=[["youtube","টিম ১ — YOUTUBE"],["ghost","টিম ২ — ভূতের গল্প"],["advisors","বিশেষ উপদেষ্টা + MYRA"]];
    host.innerHTML=groups.map(([team,title])=>'<section class="room03-team"><header><b>'+title+'</b><span>'+members.filter(m=>m.team===team).length+' জন</span></header><div class="room03-member-grid">'+members.filter(m=>m.team===team).map(m=>'<article class="room03-member '+(attendance.has(m.id)?"is-present":"")+'" data-id="'+m.id+'"><div class="room03-member-top"><span class="room03-avatar">'+m.icon+'</span><span class="room03-presence">'+(attendance.has(m.id)?"● উপস্থিত":"○ বাইরে")+'</span></div><b>'+esc(m.name)+'</b><small>'+esc(m.role)+'</small><button type="button" data-toggle="'+m.id+'">'+(attendance.has(m.id)?"বিদায়":"ডাকো")+'</button></article>').join("")+'</div></section>').join("");
    host.querySelectorAll("[data-toggle]").forEach(btn=>btn.addEventListener("click",()=>{const id=btn.dataset.toggle;setAttendance([id],!attendance.has(id));}));
    host.querySelectorAll(".room03-member").forEach(card=>card.addEventListener("click",e=>{if(e.target.closest("button"))return;const id=card.dataset.id;selected.has(id)?selected.delete(id):selected.add(id);card.classList.toggle("is-selected",selected.has(id));}));
  }
  function renderFiles(){
    const host=$("room03FileList");if(!host)return;
    const files=read(FILES,[]);
    host.innerHTML=files.length?files.slice().reverse().map(f=>'<article class="room03-file"><div><b>📁 '+esc(f.title)+'</b><small>'+esc(f.team||"সাধারণ")+' • '+new Date(f.at).toLocaleString("bn-BD")+'</small></div><p>'+esc(f.body)+'</p><button type="button" data-delete-file="'+f.id+'">ফাইল মুছুন</button></article>').join(""):'<p class="room03-empty">এখনও কোনো ফাইল করা হয়নি।</p>';
    host.querySelectorAll("[data-delete-file]").forEach(b=>b.addEventListener("click",()=>{write(FILES,files.filter(f=>f.id!==b.dataset.deleteFile));renderFiles();status("ফাইল মুছে ফেলা হয়েছে।");}));
  }
  function fileIt(title,body,team="BOSS-এর নোট"){
    const files=read(FILES,[]);files.push({id:Date.now().toString(36),title,body,team,at:new Date().toISOString()});
    if(!write(FILES,files.slice(-250))){status("ডিভাইসের স্টোরেজে জায়গা নেই; ফাইল সেভ হয়নি।");return;}
    log("BOSS","ফাইলে সংরক্ষণ: "+title+" — "+body,"file");renderFiles();status("ফাইল সংরক্ষণ হয়েছে।");
  }
  async function askRoom(){
    const input=$("room03Command"),question=String(input?.value||"").trim();if(!question||busy)return;
    const q=question.toLocaleLowerCase("bn");
    const chosen=[...selected];
    if(/সবাইকে ডাক|সব সদস্য ডাক|all summon/.test(q)){setAttendance(members.map(m=>m.id),true);input.value="";return;}
    if(/ইউটিউব.*(ডাক|যোগ)|youtube.*(summon|call)/.test(q)){setAttendance(youtube.map(m=>m.id),true);input.value="";return;}
    if(/ভূতের গল্প.*(ডাক|যোগ)|ভুতের গল্প.*(ডাক|যোগ)|ghost.*(summon|call)/.test(q)){setAttendance(ghost.map(m=>m.id),true);input.value="";return;}
    if(/সবাইকে বিদায়|সবাই বিদায়|সবাই চলে যাও|all dismiss/.test(q)){setAttendance([...attendance],false);input.value="";return;}
    if(/ইউটিউব.*(বিদায়|চলে যাও)|youtube.*(dismiss|leave)/.test(q)){setAttendance(youtube.filter(m=>attendance.has(m.id)).map(m=>m.id),false);input.value="";return;}
    if(/ভূতের গল্প.*(বিদায়|চলে যাও)|ভুতের গল্প.*(বিদায়|চলে যাও)|ghost.*(dismiss|leave)/.test(q)){setAttendance(ghost.filter(m=>attendance.has(m.id)).map(m=>m.id),false);input.value="";return;}
    if(/বিদায়|চলে যাও|leave/.test(q)){const targets=chosen.length?chosen.filter(id=>attendance.has(id)):[...attendance];setAttendance(targets,false);input.value="";return;}
    if(/ডাকো|ডেকে আনো|যোগ দাও|summon|call/.test(q)&&chosen.length){setAttendance(chosen,true);input.value="";return;}
    if(/ফাইল কর|সংরক্ষণ কর|save file/.test(q)){fileIt("BOSS-এর নির্দেশ",question,"ROOM 03");input.value="";return;}
    // A fresh ROOM 03 starts with no one marked present. Do not silently
    // discard BOSS's first question: invite the full team and answer it now.
    if(!attendance.size){
      attendance=new Set(members.map(m=>m.id));
      write(ATTEND,[...attendance]);
      renderMembers();
      renderSummary();
      log("সিস্টেম","প্রথম প্রশ্নে ১৬ জন সদস্যকে স্বয়ংক্রিয়ভাবে ROOM 03-এ ডাকা হয়েছে","summon");
    }
    const present=members.filter(m=>attendance.has(m.id));
    if(!present.length){status("কেউ উপস্থিত নেই। আগে সদস্যদের ডাকুন।");return;}
    if(!window.MinhajAIChat?.ask){status("AI Chat Bridge লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।");return;}
    busy=true;input.value="";log("BOSS",question,"question");
    const selectedPresent=present.filter(m=>selected.has(m.id));
    // If BOSS has not selected individual cards, address every member who is present.
    const speakers=selectedPresent.length?selectedPresent:present;
    status(speakers.length+" জন সদস্যের কাছে প্রশ্ন পাঠানো হচ্ছে…");
    try{
      const memory=window.MyraMemory?.getPrompt?.()||"";
      let completed=0;
      const failures=[];
      for(let index=0;index<speakers.length;index++){
        const speaker=speakers[index];
        status(speaker.name+" উত্তর তৈরি করছে ("+(index+1)+"/"+speakers.length+")…");
        const prompt="তুমি ROOM 03-এ "+speaker.name+"। টিম: "+speaker.teamName+"। দায়িত্ব: "+speaker.role+". BOSS-এর সঙ্গে বাংলায় সম্মানজনকভাবে কথা বলবে, তাঁকে BOSS বলবে। শুধু নিজের দায়িত্ব ও দৃষ্টিভঙ্গি থেকে উত্তর দেবে; অন্য সদস্যদের হয়ে কথা বলবে না। উত্তরটি সরাসরি, নির্দিষ্ট ও কার্যকর হবে.\n"+memory+"\nBOSS-এর নির্দেশ: "+question;
        try{
          const result=await window.MinhajAIChat.ask(prompt);
          if(!result?.ok)throw new Error(result?.error||result?.reply||"উত্তর পাওয়া যায়নি");
          log(speaker.name,result.reply,"reply");
          const feed=$("room03Feed");
          if(feed){const item=document.createElement("article");item.className="room03-feed-item";const b=document.createElement("b");b.textContent=speaker.name;const p=document.createElement("p");p.textContent=result.reply;item.append(b,p);feed.prepend(item);}
          completed++;
          if($("room03AutoVoice")?.checked&&window.MinhajAIMain?.speak)await window.MinhajAIMain.speak(result.reply);
        }catch(error){
          failures.push(speaker.name+": "+(error.message||"Backend সমস্যা"));
          log(speaker.name,"উত্তর পাওয়া যায়নি: "+(error.message||"Backend সমস্যা"),"error");
        }
      }
      status(completed+" জন উত্তর দিয়েছে"+(failures.length?" • "+failures.length+" জনের উত্তর পাওয়া যায়নি":"")+"।"+(speakers.length>1?" নির্বাচিত সদস্যদের সবাইকে আলাদা করে উত্তর চাওয়া হয়েছে।":""));
      if(!completed&&failures.length)status("কোনো উত্তর পাওয়া যায়নি। Backend URL, সার্ভার ও API quota পরীক্ষা করুন। "+failures[0]);
    }finally{busy=false;}
  }
  function open(){const page=$("bossPrivateRoomPage");if(!page)return;page.hidden=false;$("cartoonTeamPage")?.setAttribute("hidden","");$("youtubeStudioPage")?.setAttribute("hidden","");$("myraPage")?.setAttribute("hidden","");renderMembers();renderSummary();renderFiles();log("সিস্টেম","BOSS ROOM 03 খুলেছেন","open");}
  function close(){const page=$("bossPrivateRoomPage");if(page)page.hidden=true;}
  function init(){
    const page=$("bossPrivateRoomPage"),btn=$("bossPrivateRoomBtn");if(!page||!btn)return;
    page.innerHTML='<header class="room03-head"><div><span>🏛️ PRIVATE COMMAND CENTER</span><h1>ROOM 03 — BOSS PRIVATE ROOM</h1><p>আপনার রুম • আপনার নির্দেশ • আপনার নিয়ন্ত্রণ</p></div><button id="room03Close" type="button">× CLOSE</button></header>'+
      '<div class="room03-summary"><div><b id="room03PresentCount">0 / 16 উপস্থিত</b><small>ROOM ATTENDANCE</small></div><p id="room03PresentNames">এখনও কাউকে ডাকা হয়নি</p></div>'+
      '<div class="room03-actions"><button id="room03CallAll" type="button">সব ১৬ জনকে ডাকুন</button><button id="room03CallYT" type="button">টিম ১ — YouTube ডাকুন</button><button id="room03CallGhost" type="button">টিম ২ — ভূতের গল্প ডাকুন</button><button id="room03Dismiss" type="button">ডাকা সবাইকে বিদায়</button></div>'+
      '<div class="room03-columns"><main><section class="room03-panel"><h2>👥 সদস্যদের উপস্থিতি</h2><p>সদস্যের কার্ড নির্বাচন করুন; ডাকো বা বিদায় বাটন দিয়ে নিয়ন্ত্রণ করুন।</p><div id="room03Roster"></div></section><section class="room03-panel"><h2>💬 BOSS-এর নির্দেশ</h2><textarea id="room03Command" rows="3" placeholder="যেমন: সবাইকে ডাকো / YouTube টিম ডাকো / নির্বাচিত সদস্যদের বিদায় / প্রশ্ন লিখুন..."></textarea><div class="room03-command-row"><label><input id="room03AutoVoice" type="checkbox" checked> উত্তর ভয়েসে শুনব</label><button id="room03Send" type="button">নির্দেশ পাঠান</button></div><small id="room03Status" aria-live="polite">BOSS, যাদের প্রয়োজন তাদের ডাকুন।</small><div id="room03Feed" class="room03-feed"></div></section></main><aside><section class="room03-panel"><h2>📁 ROOM 03 FILES</h2><p>মিটিং, কাজ, রিপোর্ট ও নির্দেশ আলাদা ফাইল হিসেবে রাখুন।</p><input id="room03FileTitle" placeholder="ফাইলের নাম"><select id="room03FileTeam"><option>সাধারণ</option><option>টিম ১ — YouTube</option><option>টিম ২ — ভূতের গল্প</option><option>মিটিং রিপোর্ট</option><option>গুরুত্বপূর্ণ নির্দেশ</option></select><textarea id="room03FileBody" rows="4" placeholder="ফাইলের তথ্য লিখুন..."></textarea><button id="room03SaveFile" type="button">📁 ফাইল সংরক্ষণ</button><div id="room03FileList"></div></section></aside></div>';
    btn.addEventListener("click",open);$("room03Close").addEventListener("click",close);
    $("room03CallAll").addEventListener("click",()=>setAttendance(members.map(m=>m.id),true));
    $("room03CallYT").addEventListener("click",()=>setAttendance(youtube.map(m=>m.id),true));
    $("room03CallGhost").addEventListener("click",()=>setAttendance(ghost.map(m=>m.id),true));
    $("room03Dismiss").addEventListener("click",()=>setAttendance([...attendance],false));
    $("room03Send").addEventListener("click",askRoom);
    $("room03Command").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();askRoom();}});
    $("room03SaveFile").addEventListener("click",()=>{const title=$("room03FileTitle").value.trim(),body=$("room03FileBody").value.trim();if(!title||!body){status("ফাইলের নাম ও তথ্য দুটোই লিখুন।");return;}fileIt(title,body,$("room03FileTeam").value);$("room03FileTitle").value="";$("room03FileBody").value="";});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!page.hidden)close();});
    window.addEventListener("minhaj-room03-save-file",e=>{const d=e.detail||{};if(d.title&&d.body)fileIt(d.title,d.body,d.team||"সাধারণ");});
    window.MinhajRoom03=Object.freeze({open,close,summon:id=>setAttendance([id],true),dismiss:id=>setAttendance([id],false),getAttendance:()=>[...attendance],saveFile:fileIt});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();