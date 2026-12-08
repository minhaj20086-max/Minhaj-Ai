/* MINHAJ AI — YouTube Studio team page */
(() => {
  "use strict";
  const members = [
    {id:"editor",name:"সম্পাদক",role:"ভিডিও এডিটিং, কাটিং, সাবটাইটেল ও থাম্বনেইল",task:"ভিডিও কাটিং, দৃশ্য সাজানো, সাবটাইটেল ও থাম্বনেইল প্রস্তুতি",icon:"✂️"},
    {id:"trend",name:"ট্রেন্ড বিশ্লেষক",role:"অনলাইন ট্রেন্ড, ভাইরাল বিষয় ও খবর পর্যবেক্ষণ",task:"নতুন ভিডিও আইডিয়া ও দর্শকের আগ্রহ খুঁজে বের করা",icon:"📈"},
    {id:"writer",name:"স্ক্রিপ্ট লেখক",role:"ভিডিও স্ক্রিপ্ট, গল্প, শিরোনাম ও বর্ণনা",task:"স্ক্রিপ্ট, হুক, শিরোনাম ও বর্ণনা তৈরি",icon:"✍️"},
    {id:"manager",name:"চ্যানেল পরিচালক",role:"চ্যানেল পরিকল্পনা ও প্রকাশনা ব্যবস্থাপনা",task:"কনটেন্ট ক্যালেন্ডার, প্রকাশনা পরিকল্পনা ও রিপোর্ট",icon:"🎬"},
    {id:"composer",name:"সুরকার",role:"মৌলিক সুর ও ব্যাকগ্রাউন্ড স্কোর",task:"ব্যাকগ্রাউন্ড মিউজিক ও সুরের ধারণা",icon:"🎼"},
    {id:"audio",name:"অডিও ইঞ্জিনিয়ার",role:"ভয়েস, সাউন্ড ইফেক্ট ও অডিও মিক্সিং",task:"ভয়েস, সাউন্ড ইফেক্ট ও অডিও মাস্টারিং",icon:"🎧"},
    {id:"songwriter",name:"গীতিকার",role:"মৌলিক গানের কথা ও গান তৈরির পরিকল্পনা",task:"গানের কথা, কোরাস ও নতুন গানের ধারণা",icon:"🎤"},
    {id:"thumbnail",name:"থাম্বনেইল ডিজাইনার",role:"ভিডিও কভার ও ব্র্যান্ডিং",task:"আকর্ষণীয় থাম্বনেইল ও চ্যানেল আর্ট",icon:"🖼️"},
    {id:"shorts",name:"শর্টস প্রডিউসার",role:"YouTube Shorts ও ছোট ভিডিও",task:"লম্বা ভিডিও থেকে Shorts ক্লিপ ও vertical edit",icon:"📱"},
    {id:"seo",name:"SEO বিশেষজ্ঞ",role:"কীওয়ার্ড ও সার্চ অপ্টিমাইজেশন",task:"শিরোনাম, ট্যাগ, বর্ণনা ও সার্চ কীওয়ার্ড",icon:"🔎"},
    {id:"factcheck",name:"তথ্য যাচাইকারী",role:"তথ্য ও সূত্র যাচাই",task:"স্ক্রিপ্টের দাবি, তারিখ ও নির্ভরযোগ্য সূত্র যাচাই",icon:"🧾"},
    {id:"analyst",name:"চ্যানেল বিশ্লেষক",role:"ভিউ, ওয়াচ-টাইম ও দর্শক বিশ্লেষণ",task:"ভিডিও পারফরম্যান্স ও উন্নতির রিপোর্ট",icon:"📊"},
    {id:"community",name:"কমিউনিটি ম্যানেজার",role:"কমেন্ট ও দর্শকের সঙ্গে যোগাযোগ",task:"দর্শকের প্রশ্ন, কমেন্ট ও কমিউনিটি পোস্ট",icon:"💬"},
    {id:"animator",name:"অ্যানিমেশন শিল্পী",role:"২D/৩D অ্যানিমেশন ও মোশন গ্রাফিক্স",task:"অ্যানিমেটেড দৃশ্য, চরিত্র ও motion graphics",icon:"🎨"},
    {id:"voice",name:"ভয়েস ডিরেক্টর",role:"ভয়েসওভার ও বর্ণনার মান",task:"উচ্চারণ, আবেগ, voice-over নির্দেশনা",icon:"🎙️"},
    {id:"rights",name:"কপিরাইট ও নীতি পরিদর্শক",role:"কপিরাইট, লাইসেন্স ও YouTube নীতি",task:"প্রকাশের আগে rights ও policy ঝুঁকি যাচাই",icon:"⚖️"}
  ];
  const $ = id => document.getElementById(id);
  function openPage() {
    const page=$("youtubeStudioPage");
    if (!page) return;
    page.hidden=false;
    window.MyraMemory?.record?.("YOUTUBE STUDIO", "সিস্টেম", "BOSS YouTube Studio খুলেছেন; সাত সদস্যের কাজের পেজে প্রবেশ করেছেন।", "workspace-open");
    $("cartoonTeamPage")?.setAttribute("hidden","");
    $("bossPrivateRoomPage")?.setAttribute("hidden","");
    $("myraPage")?.setAttribute("hidden","");
    render();
  }
  function closePage() { const page=$("youtubeStudioPage"); if(page) page.hidden=true; }
  function render() {
    const page=$("youtubeStudioPage");
    if (!page || page.dataset.ready==="yes") return;
    page.dataset.ready="yes";
    const header=document.createElement("header"); header.className="youtube-studio-header";
    const brand=document.createElement("div"); brand.innerHTML="<b>🎬 YOUTUBE STUDIO</b><small>MINHAJ AI • CONTENT PRODUCTION TEAM</small>";
    const close=document.createElement("button"); close.type="button"; close.textContent="× CLOSE"; close.addEventListener("click",closePage);
    header.append(brand,close);
    const intro=document.createElement("div"); intro.className="youtube-studio-intro";
    intro.innerHTML="<span>YOUR CREATIVE TEAM</span><h1>BOSS-এর YouTube টিম</h1><p>১৬ জন সদস্যের কাজ, পরিকল্পনা ও মিটিং—সব এক জায়গায়। চ্যানেল তৈরি ও প্রকাশনার জন্য BOSS-এর Google/YouTube অনুমতি লাগবে।</p>";
    const grid=document.createElement("div"); grid.className="youtube-team-grid";
    members.forEach((member,index)=>{
      const card=document.createElement("article"); card.className="youtube-member-card";
      const avatar=document.createElement("div"); avatar.className="youtube-member-avatar"; avatar.textContent=member.icon;
      avatar.style.setProperty("--member-hue",String((index*49+188)%360));
      const name=document.createElement("h3"); name.textContent=member.name;
      const role=document.createElement("p"); role.textContent=member.role;
      const task=document.createElement("small"); task.textContent="দায়িত্ব: "+member.task;
      card.append(avatar,name,role,task); grid.append(card);
      card.addEventListener("click",()=>window.MyraMemory?.record?.("YOUTUBE STUDIO",member.name,"BOSS "+member.name+"-এর দায়িত্ব/ওয়ার্কস্পেস দেখেছেন: "+member.task,"team-work"));
    });
    const room=document.createElement("section"); room.className="youtube-meeting-room-card";
    room.innerHTML='<div><span>◈ TEAM CONFERENCE</span><h2>YOUTUBE TEAM MEETING ROOM</h2><p>১৬ জনকে নিয়ে একই Meeting Room-এ আলোচনা করুন। সদস্য নির্বাচন, প্রশ্ন পাঠানো এবং পালাক্রমে কথা বলার নিয়ন্ত্রণ থাকবে।</p></div>';
    const meeting=document.createElement("button"); meeting.type="button"; meeting.textContent="♧ মিটিং রুম খুলুন";
    meeting.addEventListener("click",()=>{ if(window.MinhajMeetingRoom?.open) window.MinhajMeetingRoom.open(); else document.getElementById("meetingRoomBtn")?.click(); });
    room.append(meeting);
    page.append(header,intro,grid,room);
  }
  function init(){
    $("youtubeStudioBtn")?.addEventListener("click",openPage);
    document.addEventListener("keydown",event=>{if(event.key==="Escape")closePage();});
  }
  window.MinhajYouTubeStudio=Object.freeze({members,open:openPage,close:closePage});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();