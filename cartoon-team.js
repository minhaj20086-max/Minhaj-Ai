/* MINHAJ AI — Ghost Cartoon Studio: member profiles and workspaces */
(() => {
  "use strict";
  const members = [
    {id:"github-lead",name:"GitHub",title:"টিম হেড",role:"প্রজেক্ট ও কোড সমন্বয়, কাজের ফাইল/ভার্সন গুছিয়ে রাখা এবং টিমের টেকনিক্যাল কাজ তদারকি",emoji:"🐙",avatar:"avatar-github",tasks:["প্রজেক্টের ফাইল ও ভার্সন সাজানো","টিমের কাজের অগ্রগতি দেখা","সমস্যা MYRA-কে রিপোর্ট করা"],about:"পুরো কার্টুন প্রজেক্টের কাজ গুছিয়ে রাখে এবং সদস্যদের কাজের সমন্বয় করে।"},
    {id:"copilot-helper",name:"Copilot",title:"কোডিং সহকারী",role:"কোড লেখা, ভুল খুঁজে দেওয়া এবং GitHub-এর টেকনিক্যাল কাজে সহায়তা",emoji:"🤖",avatar:"avatar-copilot",tasks:["প্রয়োজনীয় কোডের খসড়া তৈরি","কোডের ভুল পরীক্ষা","টেকনিক্যাল সমাধানের প্রস্তাব"],about:"কোডিং ও প্রযুক্তিগত কাজে টিমকে সহায়তা করে।"},
    {id:"ghost-writer",name:"ভূতুড়ে গল্পকার",title:"গল্প ও স্ক্রিপ্ট লেখক",role:"মজার ভূতের গল্প, চরিত্র, সংলাপ ও পর্বের স্ক্রিপ্ট তৈরি",emoji:"👻",avatar:"avatar-writer",tasks:["কার্টুনের গল্পের ধারণা লেখা","চরিত্র ও সংলাপ তৈরি","পর্বভিত্তিক স্ক্রিপ্ট সাজানো"],about:"শিশু ও পরিবারের উপযোগী মজার, নিরাপদ ভূতের গল্প তৈরি করার দায়িত্বে।"},
    {id:"cartoon-designer",name:"কার্টুন ডিজাইনার",title:"চরিত্র ও দৃশ্য ডিজাইনার",role:"ভূত, মানুষ, বাড়ি ও দৃশ্যের চরিত্র/ব্যাকগ্রাউন্ড ডিজাইন",emoji:"🎨",avatar:"avatar-designer",tasks:["চরিত্রের চেহারার নকশা","লোকেশন ও ব্যাকগ্রাউন্ড পরিকল্পনা","দৃশ্যের রঙ ও স্টাইল ঠিক করা"],about:"গল্পের চরিত্র, পোশাক, পরিবেশ ও দৃশ্যের ভিজ্যুয়াল পরিকল্পনা করে।"},
    {id:"animation-audio",name:"অ্যানিমেশন ও সাউন্ড",title:"মোশন ও অডিও",role:"চরিত্র নড়াচড়া, ভিডিও এডিট, ভয়েস, মজার সাউন্ড ইফেক্ট ও মিউজিক সাজানো",emoji:"🎬",avatar:"avatar-animator",tasks:["দৃশ্য অনুযায়ী অ্যানিমেশন পরিকল্পনা","ভয়েস ও সাউন্ড ইফেক্ট সাজানো","ভিডিও সম্পাদনার ধাপ তৈরি"],about:"চরিত্রকে নড়াচড়া করানো, ভয়েস, সাউন্ড ও ভিডিওর ছন্দ ঠিক করে।"},
    {id:"youtube-director",name:"YouTube পরিচালক",title:"প্রকাশনা পরিচালক",role:"থাম্বনেইল, টাইটেল, বর্ণনা, আপলোড পরিকল্পনা ও প্রকাশনার রিপোর্ট",emoji:"📺",avatar:"avatar-youtube",tasks:["ভিডিওর টাইটেল ও বর্ণনা লেখা","থাম্বনেইলের ধারণা তৈরি","BOSS-এর অনুমতির জন্য আপলোড প্রস্তুতি"],about:"YouTube-এর জন্য ভিডিও প্রস্তুত করে; প্রকাশের আগে BOSS-এর অনুমতি নেয়।"},
    {id:"cartoon-editor",name:"কার্টুন ভিডিও এডিটর",title:"ভিডিও সম্পাদনা",role:"দৃশ্য সাজানো, কাট, ট্রানজিশন, সাবটাইটেল, ব্যাকগ্রাউন্ড মিউজিক ও সাউন্ড সিঙ্ক পরীক্ষা",emoji:"✂️",avatar:"avatar-editor",tasks:["দৃশ্যের ক্রম ও কাট সাজানো","ট্রানজিশন ও সাবটাইটেল পরিকল্পনা","কণ্ঠ ও সাউন্ড সিঙ্ক যাচাই"],about:"ভিডিওর দৃশ্য, গতি, শব্দ ও সম্পাদনার পরিকল্পনা করে।"},
    {id:"cartoon-trend",name:"YouTube ট্রেন্ড বিশ্লেষক",title:"ট্রেন্ড ও বাজার গবেষণা",role:"বাংলাদেশসহ YouTube-এর পাবলিক কার্টুন ভিডিও সার্চ ফল দেখে জনপ্রিয় বিষয়, ফরম্যাট ও দর্শকের আগ্রহ বিশ্লেষণ",emoji:"📈",avatar:"avatar-trend",tasks:["সাম্প্রতিক কার্টুন ট্রেন্ড দেখা","জনপ্রিয় ভিডিওর বিষয় বিশ্লেষণ","নতুন ভিডিওর আইডিয়া প্রস্তাব"],about:"পাবলিক YouTube সার্চ ফল থেকে ট্রেন্ডের নমুনা বিশ্লেষণ করে; পুরো YouTube-এর সব তথ্য জানে না।"},
    {id:"cartoon-quality",name:"অ্যানিমেশন ও ভিডিও মান পরীক্ষক",title:"চরিত্র ধারাবাহিকতা ও QC",role:"পুরো ভিডিওতে চরিত্রের চেহারা, পোশাক, নড়াচড়া, মুখভঙ্গি, সংলাপ-লিপসিঙ্ক, দৃশ্য ও অডিও-ভিডিও মিল পরীক্ষা করে ভুলের রিপোর্ট দেওয়া",emoji:"🔍",avatar:"avatar-quality",tasks:["চরিত্রের চেহারা ও পোশাক একই আছে কি না দেখা","অ্যানিমেশন ও সংলাপের সিঙ্ক পরীক্ষা","ভুলের টাইমকোডসহ QC রিপোর্ট তৈরি"],about:"ভিডিওর প্রতিটি দৃশ্য পরীক্ষা করে কোথায় কী ঠিক করতে হবে তা জানায়।"}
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
    page.innerHTML='<header class="cartoon-team-head"><div><h2>🎬 CARTOON VIDEO TEAM</h2><p>৯ সদস্য • ভিডিও তৈরি থেকে ফাইনাল ডেলিভারি</p></div><button type="button" id="cartoonTeamClose">× CLOSE</button></header><p class="cartoon-team-intro">BOSS, শুধু গল্পের ধারণা বা নির্দেশ দিন। টিমের লক্ষ্য হলো সম্পূর্ণ কার্টুন ভিডিও তৈরি, সম্পাদনা ও মান পরীক্ষা করে ফাইল অংশে জমা দেওয়া। আপনি শুধু ভিডিও ডাউনলোড করে YouTube-এ দেবেন।</p><div class="cartoon-member-strip" id="cartoonMemberGrid">'+members.map(m=>'<button type="button" class="cartoon-member" data-member="'+m.id+'"><b>'+m.emoji+' '+esc(m.name)+'</b><small>'+esc(m.title)+'</small></button>').join("")+'</div><section class="cartoon-channel-box"><b>📺 আপনার YouTube চ্যানেল</b><input id="cartoonChannelUrl" type="url" placeholder="https://www.youtube.com/@YourChannel"><button type="button" id="saveCartoonChannel">চ্যানেল লিংক সেভ</button><button type="button" id="researchCartoonYouTube">YouTube বিশ্লেষণ</button><p id="cartoonResearchStatus" aria-live="polite">চ্যানেল লিংক দিলে টিমের আলোচনায় সেটি ব্যবহার হবে। বিশ্লেষণের জন্য YouTube API সংযোগ প্রয়োজন।</p><div id="cartoonResearchResults"></div></section><section class="cartoon-chat-box"><h3>💬 BOSS ↔ CARTOON TEAM</h3><div id="cartoonChatMessages" class="cartoon-chat-messages" aria-live="polite"></div><form id="cartoonChatForm"><textarea id="cartoonChatInput" rows="2" placeholder="টিমকে মেসেজ লিখুন..."></textarea><button type="submit" id="cartoonChatSend">মেসেজ পাঠান ➤</button></form><p class="cartoon-chat-note">আপনার মেসেজ ও টিমের উত্তর এই ডিভাইসে সংরক্ষিত থাকবে। উত্তর পেতে AI Backend সংযোগ লাগবে।</p></section><section class="cartoon-workspace" id="cartoonWorkspace" aria-live="polite"><div class="workspace-empty">👆 সদস্যের কার্ড নির্বাচন করলে তার দায়িত্ব দেখাবে।</div></section><div class="cartoon-team-note"><b>ডেলিভারি নিয়ম:</b> টিম ভিডিও তৈরি ও পরীক্ষা করে কার্টুন পেইজে জমা দেবে। BOSS নিজে ভিডিও ডাউনলোড করে YouTube-এ আপলোড করবেন। টিম আপনার হয়ে YouTube-এ প্রকাশ করবে না।</div>';
    const channelInput=page.querySelector("#cartoonChannelUrl");
    const channelKey="minhaj-cartoon-youtube-channel";
    try{channelInput.value=localStorage.getItem(channelKey)||"";}catch(_){}
    page.querySelector("#saveCartoonChannel").addEventListener("click",()=>{
      const value=String(channelInput.value||"").trim();
      if(value){let valid=false;try{const parsed=new URL(value);valid=(parsed.protocol==="https:"||parsed.protocol==="http:")&&(parsed.hostname==="youtube.com"||parsed.hostname.endsWith(".youtube.com")||parsed.hostname==="youtu.be");}catch(_){}if(!valid){page.querySelector("#cartoonResearchStatus").textContent="BOSS, সঠিক YouTube লিংক দিন।";return;}}
      try{localStorage.setItem(channelKey,value);page.querySelector("#cartoonResearchStatus").textContent=value?"চ্যানেল লিংক এই ডিভাইসে সেভ হয়েছে।":"চ্যানেল লিংক মুছে দেওয়া হয়েছে।";}catch(_){}
    });
    const chatBox=page.querySelector("#cartoonChatMessages"), chatInput=page.querySelector("#cartoonChatInput");
    const chatKey="minhaj-cartoon-team-chat";
    let chatHistory=[];try{chatHistory=JSON.parse(localStorage.getItem(chatKey)||"[]");if(!Array.isArray(chatHistory))chatHistory=[];}catch(_){}
    const renderChat=()=>{chatBox.replaceChildren();chatHistory.slice(-60).forEach(item=>{const row=document.createElement("div");row.className="cartoon-chat-message "+(item.role==="boss"?"from-boss":"from-team");const who=document.createElement("b");who.textContent=item.role==="boss"?"BOSS":"কার্টুন টিম";const body=document.createElement("p");body.textContent=item.text;row.append(who,body);chatBox.append(row);});chatBox.scrollTop=chatBox.scrollHeight;};
    const addChat=(role,value)=>{chatHistory.push({role,text:String(value),at:new Date().toISOString()});chatHistory=chatHistory.slice(-60);try{localStorage.setItem(chatKey,JSON.stringify(chatHistory));}catch(_){}renderChat();};
    renderChat();
    page.querySelector("#cartoonChatForm").addEventListener("submit",async event=>{
      event.preventDefault();const message=String(chatInput.value||"").trim();if(!message)return;
      chatInput.value="";addChat("boss",message);
      const send=page.querySelector("#cartoonChatSend");send.disabled=true;send.textContent="উত্তর আসছে...";
      try{
        const channel=String(channelInput.value||"").trim();
        const prompt="তুমি MINHAJ AI-এর কার্টুন ভিডিও টিম। টিমের সদস্যরা: "+members.map(m=>m.name+" ("+m.role+")").join("; ")+". BOSS-কে বাংলায় BOSS বলে সম্বোধন করবে। BOSS-এর YouTube চ্যানেল: "+(channel||"এখনো দেওয়া হয়নি")+". চ্যানেলটি সরাসরি দেখা হয়েছে বলে দাবি করবে না, যদি না নিচে দেওয়া গবেষণার ফল থাকে। টিম হিসেবে সমন্বিত উত্তর দাও; প্রয়োজন হলে দায়িত্বশীল সদস্যের নাম উল্লেখ করো। বাস্তবে করা হয়নি এমন কাজ হয়েছে বলবে না। YouTube প্রকাশ বা বাহ্যিক পদক্ষেপের আগে BOSS-এর অনুমতি চাইবে.\n\nBOSS-এর মেসেজ: "+message;
        const result=await window.MinhajAIChat?.ask?.(prompt);
        if(!result?.ok)throw new Error(result?.error||"AI Backend সংযুক্ত নেই");
        addChat("team",result.reply);
      }catch(error){addChat("team","BOSS, এখন উত্তর দিতে পারলাম না: "+(error.message||"AI Backend সংযোগ নেই।"));}
      finally{send.disabled=false;send.textContent="মেসেজ পাঠান ➤";}
    });
    page.querySelector("#researchCartoonYouTube").addEventListener("click",async()=>{
      const status=page.querySelector("#cartoonResearchStatus"),results=page.querySelector("#cartoonResearchResults");
      const channelUrl=String(channelInput.value||"").trim();if(!channelUrl){status.textContent="BOSS, আগে আপনার YouTube চ্যানেলের লিংক দিন।";return;}
      const endpoint=String(window.MINHAJ_AI_YOUTUBE_RESEARCH_ENDPOINT||"").trim();
      if(!endpoint){status.textContent="YouTube Research API endpoint সংযুক্ত নেই।";return;}
      status.textContent="আপনার চ্যানেলের তথ্য ও সাম্প্রতিক কার্টুন ট্রেন্ড সংগ্রহ করা হচ্ছে...";results.replaceChildren();
      try{
        const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({channelUrl,query:"Bangladesh cartoon animation"}) ,cache:"no-store"});
        const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||"YouTube গবেষণা ব্যর্থ");
        const channel=data.channel;
        if(channel){
          const heading=document.createElement("p");
          heading.textContent="চ্যানেল: "+channel.title+" · সাবস্ক্রাইবার: "+(channel.subscriberCount??"তথ্য নেই")+" · মোট ভিডিও: "+(channel.videoCount??"তথ্য নেই")+" · মোট ভিউ: "+(channel.viewCount??"তথ্য নেই");
          results.append(heading);
        }else{
          const note=document.createElement("p");note.textContent="চ্যানেল আইডি শনাক্ত হয়নি। নিচের ট্রেন্ড ফলগুলো সাধারণ পাবলিক সার্চ নমুনা।";results.append(note);
        }
        (data.trends||[]).forEach(video=>{
          const item=document.createElement("p"),a=document.createElement("a");
          a.href="https://www.youtube.com/watch?v="+encodeURIComponent(video.videoId);a.target="_blank";a.rel="noopener noreferrer";
          a.textContent=(video.title||"ভিডিও")+" — "+(video.channel||"")+" · "+(video.viewCount??0)+" views";
          item.append(a);results.append(item);
        });
        const researchText="চ্যানেল তথ্য: "+(channel?JSON.stringify(channel):"চ্যানেল শনাক্ত হয়নি")+
          "\nবাংলাদেশ অঞ্চলে গত ৩০ দিনের কার্টুন/অ্যানিমেশন সার্চ নমুনা:\n"+
          (data.trends||[]).map(v=>"- "+v.title+" — "+v.channel+" — "+v.viewCount+" views").join("\n");
        let report="পাবলিক YouTube তথ্য সংগ্রহ হয়েছে, কিন্তু AI বিশ্লেষণ Backend পাওয়া যায়নি।";
        try{
          const analysis=await window.MinhajAIChat?.ask?.("তুমি MINHAJ AI কার্টুন ভিডিও টিমের চ্যানেল ও ট্রেন্ড বিশ্লেষক। BOSS-কে বাংলায় উত্তর দাও। চ্যানেলের তথ্য ও সীমিত সার্চ নমুনা বিশ্লেষণ করে জনপ্রিয় বিষয়, কনটেন্ট ফরম্যাট, উন্নতির সুযোগ এবং ৩টি ভিডিও আইডিয়া দাও। এগুলোকে পুরো YouTube-এর পূর্ণাঙ্গ ট্রেন্ড বলবে না।\n"+researchText);
          if(analysis?.ok)report=analysis.reply;
        }catch(error){report="AI বিশ্লেষণ করা যায়নি: "+(error.message||"Backend সমস্যা");}
        status.textContent=data.scope||"চ্যানেল ও পাবলিক ট্রেন্ডের নমুনা পাওয়া গেছে; এটি YouTube Studio analytics নয়।";
        addChat("team","BOSS, YouTube বিশ্লেষণ রিপোর্ট:\n"+report);
        window.MyraMemory?.record?.("GHOST CARTOON STUDIO","YouTube channel research",researchText+"\nবিশ্লেষণ: "+report,"youtube-research");
      }catch(error){status.textContent="বিশ্লেষণ করা যায়নি: "+(error.message||"YouTube API সংযোগ পরীক্ষা করুন।");}
    });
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