/* MINHAJ AI — Ghost Cartoon Production Team */
(() => {
  "use strict";
  const members = [
    {name:"GitHub — টিম হেড",role:"প্রজেক্ট ও কোড সমন্বয়, কাজের ফাইল/ভার্সন গুছিয়ে রাখা এবং টিমের টেকনিক্যাল কাজ তদারকি",emoji:"🐙"},
    {name:"Copilot — সহকারী",role:"কোড লেখা, ভুল খুঁজে দেওয়া এবং GitHub-এর টেকনিক্যাল কাজে সহায়তা",emoji:"🤖"},
    {name:"ভূতুড়ে গল্পকার",role:"মজার ভূতের গল্প, চরিত্র, সংলাপ ও পর্বের স্ক্রিপ্ট তৈরি",emoji:"👻"},
    {name:"কার্টুন ডিজাইনার",role:"ভূত, মানুষ, বাড়ি ও দৃশ্যের চরিত্র/ব্যাকগ্রাউন্ড ডিজাইন",emoji:"🎨"},
    {name:"অ্যানিমেশন ও সাউন্ড",role:"চরিত্র নড়াচড়া, ভিডিও এডিট, ভয়েস, মজার সাউন্ড ইফেক্ট ও মিউজিক সাজানো",emoji:"🎬"},
    {name:"YouTube পরিচালক",role:"থাম্বনেইল, টাইটেল, বর্ণনা, আপলোড পরিকল্পনা ও প্রকাশনার রিপোর্ট",emoji:"📺"}
  ];
  const memberIds = ["github-lead","copilot-helper","ghost-writer","cartoon-designer","animation-audio","youtube-director"];
  const teamMembers = members.map((member,index)=>Object.freeze({...member,id:memberIds[index]}));
  function reportIssue(memberId, details) {
    const member = teamMembers.find(item => item.id === memberId);
    if (!member) throw new Error("Unknown Cartoon Studio member");
    const message = String(details || "").trim();
    if (!message) throw new Error("Issue details required");
    const issue = {id:Date.now().toString(36),team:"GHOST CARTOON STUDIO",memberId,memberName:member.name,details:message.slice(0,2000),createdAt:new Date().toISOString()};
    const key = "minhaj-cartoon-team-issues";
    let list = [];
    try { list = JSON.parse(localStorage.getItem(key) || "[]"); } catch (_) {}
    if (!Array.isArray(list)) list = [];
    localStorage.setItem(key, JSON.stringify([issue,...list].slice(0,50)));
    window.dispatchEvent(new CustomEvent("minhaj-cartoon-team-issue",{detail:issue}));
    window.MyraPage?.notifyIssue?.(issue);
    return issue;
  }
  function mount(){
    const page=document.getElementById("cartoonTeamPage"), btn=document.getElementById("cartoonTeamBtn");
    if(!page||!btn||page.dataset.ready) return;
    page.dataset.ready="1";
    page.innerHTML='<header class="cartoon-team-head"><h2>👻 GHOST CARTOON STUDIO</h2><button type="button" id="cartoonTeamClose">× CLOSE</button></header><p class="cartoon-team-intro">BOSS-এর নতুন কার্টুন প্রোডাকশন টিম — মজার ভূতের কার্টুনের গল্প থেকে YouTube প্রকাশনার প্রস্তুতি পর্যন্ত।</p><div class="cartoon-team-grid">'+members.map(m=>'<article class="cartoon-member"><div class="emoji">'+m.emoji+'</div><b>'+m.name+'</b><small>'+m.role+'</small></article>').join('')+'</div><div class="cartoon-team-note"><b>কাজের নিয়ম:</b> প্রথমে গল্প ও কার্টুন তৈরি, তারপর BOSS-এর অনুমোদনে YouTube-এ আপলোড। GitHub নিজে AI মডেল নয়; Copilot বা অন্য AI-কে বাস্তবে চালাতে সংযোগ/API এবং YouTube আপলোডের জন্য অনুমোদিত অ্যাকাউন্ট সংযোগ লাগবে। এই অংশে এখন টিমের কাঠামো ও ভূমিকা দেখানো হচ্ছে—স্বয়ংক্রিয় ভিডিও তৈরি/আপলোড এখনো সংযুক্ত নয়।</div>';
    const close=()=>{page.hidden=true;}; btn.addEventListener('click',()=>{page.hidden=false;}); page.querySelector('#cartoonTeamClose').addEventListener('click',close);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.hidden)close();});
  }
  window.MinhajCartoonTeam = Object.freeze({members:teamMembers, reportIssue});
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true}); else mount();
})();
