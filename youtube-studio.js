/* MINHAJ AI — YouTube Studio team page */
(() => {
  "use strict";
  const members = [
    {id:"editor",name:"সম্পাদক",role:"ভিডিও এডিটিং, কাটিং, সাবটাইটেল ও থাম্বনেইল",task:"ভিডিও কাটিং, দৃশ্য সাজানো, সাবটাইটেল ও থাম্বনেইল প্রস্তুতি",icon:"✂️"},
    {id:"trend",name:"ট্রেন্ড",role:"অনলাইন ট্রেন্ড, জনপ্রিয় বিষয় ও খবর পর্যবেক্ষণ",task:"নতুন ভিডিও আইডিয়া ও জনপ্রিয় বিষয় খুঁজে বের করা",icon:"📈"},
    {id:"writer",name:"লেখক",role:"ভিডিওর স্ক্রিপ্ট, শিরোনাম ও বর্ণনা লেখা",task:"ভিডিও স্ক্রিপ্ট, শিরোনাম, বর্ণনা ও হুক তৈরি",icon:"✍️"},
    {id:"manager",name:"পরিচালক",role:"YouTube চ্যানেল, প্রকাশনা পরিকল্পনা ও রিপোর্ট",task:"কনটেন্ট ক্যালেন্ডার, প্রকাশনা পরিকল্পনা ও রিপোর্ট",icon:"🎬"},
    {id:"composer",name:"সুরকার",role:"নতুন মিউজিক ও ব্যাকগ্রাউন্ড স্কোর তৈরি",task:"ব্যাকগ্রাউন্ড মিউজিক ও সুরের ধারণা",icon:"🎼"},
    {id:"audio",name:"শব্দশিল্পী",role:"ভয়েস, সাউন্ড ইফেক্ট ও অডিও মিক্সিং",task:"ভয়েস, সাউন্ড ইফেক্ট ও অডিও মিক্সিং",icon:"🎧"},
    {id:"songwriter",name:"গীতিকার",role:"গানের কথা, সুরের ধারণা ও গান তৈরির পরিকল্পনা",task:"গানের কথা ও নতুন গানের ধারণা লেখা",icon:"🎤"}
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
    intro.innerHTML="<span>YOUR CREATIVE TEAM</span><h1>BOSS-এর YouTube টিম</h1><p>সাতজন সদস্যের কাজ, পরিকল্পনা ও মিটিং—সব এক জায়গায়।</p>";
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
    room.innerHTML='<div><span>◈ TEAM CONFERENCE</span><h2>YOUTUBE TEAM MEETING ROOM</h2><p>সাতজনকে নিয়ে একই Meeting Room-এ আলোচনা করুন। সদস্য নির্বাচন, প্রশ্ন পাঠানো এবং পালাক্রমে কথা বলার নিয়ন্ত্রণ থাকবে।</p></div>';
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