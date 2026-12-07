/* MINHAJ AI — Ghost Cartoon Studio: member profiles and workspaces */
(() => {
  "use strict";
  const members = [
    {id:"github-lead",name:"GitHub",title:"টিম হেড",role:"প্রজেক্ট ও কোড সমন্বয়, কাজের ফাইল/ভার্সন গুছিয়ে রাখা এবং টিমের টেকনিক্যাল কাজ তদারকি",emoji:"🐙",avatar:"avatar-github",tasks:["প্রজেক্টের ফাইল ও ভার্সন সাজানো","টিমের কাজের অগ্রগতি দেখা","সমস্যা MYRA-কে রিপোর্ট করা"],about:"পুরো কার্টুন প্রজেক্টের কাজ গুছিয়ে রাখে এবং সদস্যদের কাজের সমন্বয় করে।"},
    {id:"copilot-helper",name:"Copilot",title:"কোডিং সহকারী",role:"কোড লেখা, ভুল খুঁজে দেওয়া এবং GitHub-এর টেকনিক্যাল কাজে সহায়তা",emoji:"🤖",avatar:"avatar-copilot",tasks:["প্রয়োজনীয় কোডের খসড়া তৈরি","কোডের ভুল পরীক্ষা","টেকনিক্যাল সমাধানের প্রস্তাব"],about:"কোডিং ও প্রযুক্তিগত কাজে টিমকে সহায়তা করে।"},
    {id:"ghost-writer",name:"ভূতুড়ে গল্পকার",title:"গল্প ও স্ক্রিপ্ট লেখক",role:"মজার ভূতের গল্প, চরিত্র, সংলাপ ও পর্বের স্ক্রিপ্ট তৈরি",emoji:"👻",avatar:"avatar-writer",tasks:["কার্টুনের গল্পের ধারণা লেখা","চরিত্র ও সংলাপ তৈরি","পর্বভিত্তিক স্ক্রিপ্ট সাজানো"],about:"শিশু ও পরিবারের উপযোগী মজার, নিরাপদ ভূতের গল্প তৈরি করার দায়িত্বে।"},
    {id:"cartoon-designer",name:"কার্টুন ডিজাইনার",title:"চরিত্র ও দৃশ্য ডিজাইনার",role:"ভূত, মানুষ, বাড়ি ও দৃশ্যের চরিত্র/ব্যাকগ্রাউন্ড ডিজাইন",emoji:"🎨",avatar:"avatar-designer",tasks:["চরিত্রের চেহারার নকশা","লোকেশন ও ব্যাকগ্রাউন্ড পরিকল্পনা","দৃশ্যের রঙ ও স্টাইল ঠিক করা"],about:"গল্পের চরিত্র, পোশাক, পরিবেশ ও দৃশ্যের ভিজ্যুয়াল পরিকল্পনা করে।"},
    {id:"animation-audio",name:"অ্যানিমেশন ও সাউন্ড",title:"মোশন ও অডিও",role:"চরিত্র নড়াচড়া, ভিডিও এডিট, ভয়েস, মজার সাউন্ড ইফেক্ট ও মিউজিক সাজানো",emoji:"🎬",avatar:"avatar-animator",tasks:["দৃশ্য অনুযায়ী অ্যানিমেশন পরিকল্পনা","ভয়েস ও সাউন্ড ইফেক্ট সাজানো","ভিডিও সম্পাদনার ধাপ তৈরি"],about:"চরিত্রকে নড়াচড়া করানো, ভয়েস, সাউন্ড ও ভিডিওর ছন্দ ঠিক করে।"},
    {id:"youtube-director",name:"YouTube পরিচালক",title:"প্রকাশনা পরিচালক",role:"থাম্বনেইল, টাইটেল, বর্ণনা, আপলোড পরিকল্পনা ও প্রকাশনার রিপোর্ট",emoji:"📺",avatar:"avatar-youtube",tasks:["ভিডিওর টাইটেল ও বর্ণনা লেখা","থাম্বনেইলের ধারণা তৈরি","BOSS-এর অনুমতির জন্য আপলোড প্রস্তুতি"],about:"YouTube-এর জন্য ভিডিও প্রস্তুত করে; প্রকাশের আগে BOSS-এর অনুমতি নেয়।"}
  ];
  const teamMembers = members.map(m=>Object.freeze({...m}));
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function reportIssue(memberId, details) {
    const member=teamMembers.find(m=>m.id===memberId);
    if(!member) throw new Error("Unknown Cartoon Studio member");
    const message=String(details||"").trim();
    if(!message) throw new Error("Issue details required");
    const issue={id:Date.now().toString(36),team:"GHOST CARTOON STUDIO",memberId,memberName:member.name,details:message.slice(0,2000),createdAt:new Date().toISOString()};
    const key="minhaj-cartoon-team-issues";
    let list=[]; try{list=JSON.parse(localStorage.getItem(key)||"[]");}catch(_){}
    if(!Array.isArray(list))list=[];
    localStorage.setItem(key,JSON.stringify([issue,...list].slice(0,50)));
    window.dispatchEvent(new CustomEvent("minhaj-cartoon-team-issue",{detail:issue}));
    window.MyraMemory?.record?.("GHOST CARTOON STUDIO", member.name, message, "team-report");
    window.MyraPage?.notifyIssue?.(issue);
    return issue;
  }
  function avatarMarkup(member){
    return '<div class="ghost-human '+member.avatar+'" aria-label="'+esc(member.name)+'-এর কার্টুন অবতার" role="img"><div class="gh-hair"></div><div class="gh-head"><i class="gh-eye gh-eye-left"></i><i class="gh-eye gh-eye-right"></i><i class="gh-mouth"></i></div><div class="gh-neck"></div><div class="gh-body"><i class="gh-arm gh-arm-left"></i><i class="gh-arm gh-arm-right"></i></div><div class="gh-shadow"></div></div>';
  }
  function mount(){
    const page=document.getElementById("cartoonTeamPage"),btn=document.getElementById("cartoonTeamBtn");
    if(!page||!btn||page.dataset.ready)return;
    page.dataset.ready="1";
    page.innerHTML='<header class="cartoon-team-head"><div><h2>👻 GHOST CARTOON STUDIO</h2><p>ছয় সদস্য • আলাদা কাজের জায়গা</p></div><button type="button" id="cartoonTeamClose">× CLOSE</button></header><p class="cartoon-team-intro">BOSS, যেকোনো সদস্যের কার্ড চাপলে তার প্রোফাইল ও ব্যক্তিগত ওয়ার্কস্পেস খুলবে।</p><div class="cartoon-team-grid" id="cartoonMemberGrid">'+members.map(m=>'<button type="button" class="cartoon-member" data-member="'+m.id+'">'+avatarMarkup(m)+'<b>'+esc(m.name)+'</b><small>'+esc(m.title)+'</small><span class="member-open">ওয়ার্কস্পেস খুলুন →</span></button>').join("")+'</div><section class="cartoon-workspace" id="cartoonWorkspace" aria-live="polite"><div class="workspace-empty">👆 উপরের ছয়জনের যেকোনো একজনকে নির্বাচন করুন।</div></section><div class="cartoon-team-note"><b>অনুমতির নিয়ম:</b> কাজের পরিকল্পনা ও নমুনা এখানে দেখা যাবে। বাস্তব AI-ভিত্তিক গল্প/ছবি/ভিডিও তৈরি করতে সংশ্লিষ্ট AI সংযোগ লাগবে। YouTube-এ প্রকাশের আগে BOSS-এর অনুমতি আবশ্যক।</div>';
    const workspace=page.querySelector("#cartoonWorkspace");
    function openWorkspace(id){
      const m=members.find(x=>x.id===id); if(!m)return;
      workspace.innerHTML='<div class="workspace-top"><div><span class="workspace-kicker">PERSONAL WORKSPACE</span><h3>'+esc(m.name)+' — '+esc(m.title)+'</h3></div><button type="button" class="workspace-back" id="workspaceBack">← সব সদস্য</button></div><div class="workspace-profile">'+avatarMarkup(m)+'<div><b>'+esc(m.name)+'</b><p>'+esc(m.about)+'</p><span class="workspace-status">● কাজের জায়গা প্রস্তুত</span></div></div><div class="workspace-columns"><div class="workspace-panel"><h4>দায়িত্ব</h4><p>'+esc(m.role)+'</p><h4>কাজের ধাপ</h4><ul>'+m.tasks.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul></div><div class="workspace-panel"><h4>কাজের নোট</h4><textarea id="memberWorkNote" rows="4" placeholder="এই সদস্যের জন্য কাজের নির্দেশ লিখুন..."></textarea><button type="button" class="workspace-action" id="saveWorkNote">নোট সংরক্ষণ</button><p class="workspace-feedback" id="workspaceFeedback">নোট এই ডিভাইসের ব্রাউজারে সংরক্ষিত হবে।</p></div></div><div class="workspace-report"><label for="memberIssue">সমস্যা হলে MYRA-কে রিপোর্ট করুন</label><textarea id="memberIssue" rows="2" placeholder="সমস্যাটি লিখুন..."></textarea><button type="button" class="workspace-action report-action" id="reportMemberIssue">MYRA-কে রিপোর্ট পাঠান</button></div>';
      workspace.querySelector("#workspaceBack").addEventListener("click",()=>{workspace.innerHTML='<div class="workspace-empty">👆 উপরের ছয়জনের যেকোনো একজনকে নির্বাচন করুন।</div>';});
      const noteKey="minhaj-cartoon-note-"+m.id, note=workspace.querySelector("#memberWorkNote"),feedback=workspace.querySelector("#workspaceFeedback");
      try{note.value=localStorage.getItem(noteKey)||"";}catch(_){}
      workspace.querySelector("#saveWorkNote").addEventListener("click",()=>{try{localStorage.setItem(noteKey,note.value);window.MyraMemory?.record?.("GHOST CARTOON STUDIO / "+m.name,m.name,note.value,"work-note");feedback.textContent="নোট MYRA-র Memory-সহ সংরক্ষিত হয়েছে।";}catch(_){feedback.textContent="সংরক্ষণ করা যায়নি।";}});
      workspace.querySelector("#reportMemberIssue").addEventListener("click",()=>{const field=workspace.querySelector("#memberIssue");if(!field.value.trim()){field.focus();return;}try{reportIssue(m.id,field.value);field.value="";feedback.textContent="রিপোর্ট MYRA-র কাছে পাঠানো হয়েছে (MYRA সংযুক্ত থাকলে পেজে দেখাবে)।";}catch(e){feedback.textContent=e.message;}});
      workspace.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
    page.querySelectorAll("[data-member]").forEach(card=>card.addEventListener("click",()=>openWorkspace(card.dataset.member)));
    const close=()=>{page.hidden=true;};btn.addEventListener("click",()=>{document.getElementById("youtubeStudioPage")?.setAttribute("hidden","");document.getElementById("bossPrivateRoomPage")?.setAttribute("hidden","");document.getElementById("myraPage")?.setAttribute("hidden","");page.hidden=false;});
    page.querySelector("#cartoonTeamClose").addEventListener("click",close);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!page.hidden)close();});
  }
  window.MinhajCartoonTeam=Object.freeze({members:teamMembers,reportIssue});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();