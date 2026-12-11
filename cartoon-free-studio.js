/* MINHAJ AI — free-first cartoon writer + local 2D video prototype.
   No paid video API is called. Output is recorded in the browser as WebM where supported. */
(() => {
  "use strict";
  const PAGE_ID = "cartoonTeamPage";
  const STYLE_ID = "cartoonFreeStudioStyle";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const stories = [
    {title:"বুদ্ধিমান টুনটুনির জাদুর বীজ",theme:"জাদুর বীজ",scenes:[
      ["এক সকালে টুনটুনি বাগানে একটি ঝলমলে বীজ পেল।","🌱"],
      ["বীজটি মাটিতে পুঁতেই রাতারাতি বড় গাছ হয়ে গেল।","🌳"],
      ["গাছের ফল ছিল সবার জন্য মিষ্টি উপহার।","🍎"],
      ["টুনটুনি বুঝল, ভাগ করে নিলেই আনন্দ বাড়ে।","💛"]
    ]},
    {title:"ভূতুরে বাড়ির মজার রহস্য",theme:"বন্ধুত্ব",scenes:[
      ["রিমি পুরোনো বাড়িতে অদ্ভুত শব্দ শুনল।","🏚️"],
      ["দরজার আড়াল থেকে বের হলো ছোট্ট ভূত পুটু।","👻"],
      ["পুটু আসলে নিজের হারানো খেলনাটি খুঁজছিল।","🧸"],
      ["রিমি খেলনাটি খুঁজে দিল, দুজন বন্ধু হলো।","🤝"]
    ]},
    {title:"খরগোশের সাহসী অভিযান",theme:"সাহস",scenes:[
      ["ছোট্ট খরগোশ বনের পথ হারিয়ে ফেলল।","🐰"],
      ["সে ভয় না পেয়ে জোনাকিদের সাহায্য চাইল।","✨"],
      ["জোনাকিরা আলো দেখিয়ে তাকে বাড়ি পৌঁছে দিল।","🏡"],
      ["খরগোশ শিখল, সাহায্য চাইতে লজ্জা নেই।","🌟"]
    ]}
  ];
  function addStyle(){
    if(document.getElementById(STYLE_ID)) return;
    const s=document.createElement("style");s.id=STYLE_ID;s.textContent=`
      #cartoonFreeStudio{margin:18px 0;padding:16px;border:1px solid #1689a8;border-radius:16px;background:linear-gradient(145deg,#071725,#0b2233);color:#e8faff}
      #cartoonFreeStudio h3{margin:0 0 8px;font-size:19px}#cartoonFreeStudio p{color:#a8c9d8;line-height:1.55}
      #cartoonFreeStudio textarea{box-sizing:border-box;width:100%;min-height:76px;padding:10px;border:1px solid #28748e;border-radius:9px;background:#061522;color:#e8faff;font:inherit}
      #cartoonFreeStudio button{margin:8px 8px 8px 0;padding:10px 14px;border:1px solid #27b8d6;border-radius:9px;background:#0b4560;color:#e8faff;font-weight:700}
      #cartoonFreeStudio button:disabled{opacity:.5}#cartoonFreeStudio canvas{display:block;width:100%;max-width:800px;margin:12px auto;border-radius:12px;background:#071522}
      #cartoonFreeStatus{min-height:24px;color:#8feaff!important}
    `;document.head.append(s);
  }
  function makeStory(idea){
    const base=stories[Math.floor(Math.random()*stories.length)];
    const topic=String(idea||"").trim();
    if(!topic)return {...base};
    return {title:topic.slice(0,70)+" — একটি নতুন কার্টুন গল্প",theme:topic,scenes:[
      [topic+" নিয়ে একদিন ছোট্ট চরিত্রটির মনে নতুন একটি প্রশ্ন জাগল।","💡"],
      ["সে সাহস করে নিজের অভিযান শুরু করল।","🧭"],
      ["পথে সে বন্ধুদের সাহায্য করল এবং নতুন কিছু শিখল।","🌈"],
      ["দিন শেষে সে বুঝল, ভালো কাজই সবচেয়ে বড় জাদু।","⭐"]
    ]};
  }
  function drawScene(ctx,story,index,elapsed){
    const w=ctx.canvas.width,h=ctx.canvas.height,scene=story.scenes[index];
    const palettes=[["#102f50","#276b77"],["#173d55","#6a596f"],["#173c3c","#4b755b"],["#332b53","#725a7c"]];
    const p=palettes[index%palettes.length],g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,p[0]);g.addColorStop(1,p[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.fillStyle="rgba(255,255,255,.13)";for(let i=0;i<22;i++){const x=(i*83+elapsed*14)%w,y=(i*47)%h;ctx.beginPath();ctx.arc(x,y,2+(i%3),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="#f7e8b5";ctx.font="bold 38px sans-serif";ctx.textAlign="center";ctx.fillText(story.title.slice(0,34),w/2,65);
    const bob=Math.sin(elapsed*3)*9, x=w/2;
    ctx.fillStyle="#ffe2a6";ctx.beginPath();ctx.arc(x,205+bob,48,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#10253a";ctx.beginPath();ctx.arc(x-16,198+bob,5,0,Math.PI*2);ctx.arc(x+16,198+bob,5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#10253a";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,210+bob,17,.15,Math.PI-.15);ctx.stroke();
    ctx.strokeStyle="#ffe2a6";ctx.lineWidth=15;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x-32,250+bob);ctx.lineTo(x-58,295+bob+Math.sin(elapsed*4)*8);ctx.moveTo(x+32,250+bob);ctx.lineTo(x+58,295+bob-Math.sin(elapsed*4)*8);ctx.stroke();
    ctx.fillStyle="#8ce8ff";ctx.fillRect(x-40,250+bob,80,82);
    ctx.strokeStyle="#8ce8ff";ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(x-18,330+bob);ctx.lineTo(x-28,375+bob);ctx.moveTo(x+18,330+bob);ctx.lineTo(x+28,375+bob);ctx.stroke();
    ctx.font="58px sans-serif";ctx.fillText(scene[1],w/2+170,245+bob);
    ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(30,h-115,w-60,82);
    ctx.fillStyle="#fff";ctx.font="26px sans-serif";wrapText(ctx,scene[0],w/2,h-78,w-100,34);
    ctx.fillStyle="#a8f3ff";ctx.font="16px sans-serif";ctx.fillText("দৃশ্য "+(index+1)+" / "+story.scenes.length,w/2,h-18);
  }
  function wrapText(ctx,text,x,y,maxWidth,lineHeight){
    const words=String(text).split(" ");let line="",lines=[];
    for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}
    if(line)lines.push(line);lines.slice(0,2).forEach((v,i)=>ctx.fillText(v,x,y+i*lineHeight));
  }
  async function createVideo(story,canvas,status,button){
    if(!canvas.captureStream||!window.MediaRecorder)throw new Error("এই ব্রাউজারে ভিডিও রেকর্ডিং সমর্থিত নয়।");
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime)throw new Error("এই ডিভাইসে WebM ভিডিও কোডেক পাওয়া যায়নি।");
    const stream=canvas.captureStream(24),chunks=[],recorder=new MediaRecorder(stream,{mimeType:mime});
    button.disabled=true;status.textContent="লেখক গল্প সাজিয়েছে। এখন দৃশ্যগুলো অ্যানিমেট করে ভিডিও বানানো হচ্ছে…";
    const duration=story.scenes.length*4,started=performance.now();
    let raf=0;
    const draw=now=>{const seconds=(now-started)/1000,idx=Math.min(story.scenes.length-1,Math.floor(seconds/4));drawScene(canvas.getContext("2d"),story,idx,seconds%4);if(seconds<duration)raf=requestAnimationFrame(draw);};
    draw(started);
    recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
    const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(new Error("ভিডিও রেকর্ডিং ব্যর্থ হয়েছে।"));});
    recorder.start(500);await new Promise(r=>setTimeout(r,duration*1000));cancelAnimationFrame(raf);recorder.stop();await stopped;stream.getTracks().forEach(t=>t.stop());
    const blob=new Blob(chunks,{type:mime}),name="MINHAJ-Cartoon-"+Date.now()+".webm";
    if(window.MinhajCartoonLibrary?.save)await window.MinhajCartoonLibrary.save(blob,name,"ফ্রি লোকাল 2D কার্টুন");
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent="ভিডিও তৈরি ও এই ডিভাইসের Cartoon Library-তে সেভ হয়েছে। ফাইলটি WebM; MP4 নয়।";
    button.disabled=false;
  }
  function mount(){
    const page=document.getElementById(PAGE_ID);if(!page||page.hidden||page.querySelector("#cartoonFreeStudio"))return;
    addStyle();const section=document.createElement("section");section.id="cartoonFreeStudio";
    section.innerHTML='<h3>📝 গল্প লেখক ও ফ্রি কার্টুন নির্মাণ</h3><p>গল্পের ঘরটি ঐচ্ছিক। খালি রাখলে লেখক টিম নিজে একটি গল্প বেছে নেবে। নিজের গল্পের ধারণা দিলে সেটি ধরে ছোট্ট স্ক্রিপ্ট বানাবে। কোনো পেইড ভিডিও API বা ক্রেডিট ব্যবহার করা হবে না।</p><label for="cartoonStoryIdea">আপনার গল্পের ধারণা (ঐচ্ছিক)</label><textarea id="cartoonStoryIdea" maxlength="300" placeholder="খালি রাখলেও হবে—লেখক টিম নিজে গল্প তৈরি করবে।"></textarea><div><button id="cartoonStartFreeVideo" type="button">গল্প তৈরি করে কার্টুন বানাও</button></div><canvas id="cartoonFreeCanvas" width="960" height="540" aria-label="ফ্রি 2D কার্টুন ভিডিও প্রিভিউ"></canvas><p id="cartoonFreeStory" aria-live="polite">গল্প লেখক প্রস্তুত।</p><p id="cartoonFreeStatus" aria-live="polite">এটি ফ্রি 2D প্রোটোটাইপ; উন্নত AI-চলচ্চিত্র নয়।</p>';
    page.append(section);
    const btn=section.querySelector("#cartoonStartFreeVideo"),status=section.querySelector("#cartoonFreeStatus"),canvas=section.querySelector("#cartoonFreeCanvas");
    btn.addEventListener("click",async()=>{try{const story=makeStory(section.querySelector("#cartoonStoryIdea").value);section.querySelector("#cartoonFreeStory").textContent="গল্প: "+story.title+" — "+story.scenes.map(s=>s[0]).join(" ");drawScene(canvas.getContext("2d"),story,0,0);await createVideo(story,canvas,status,btn);}catch(e){status.textContent="ভিডিও তৈরি হয়নি: "+e.message;btn.disabled=false;}});
  }
  document.addEventListener("click",e=>{if(e.target?.id==="cartoonTeamBtn")setTimeout(mount,80);});
  const page=document.getElementById(PAGE_ID);if(page){new MutationObserver(()=>{if(!page.hidden)mount();}).observe(page,{attributes:true,attributeFilter:["hidden"]});}
})();
