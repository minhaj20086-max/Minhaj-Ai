/* MINHAJ AI — free, local 11-minute procedural cartoon studio.
   No paid video API is called. Generates a 33-scene WebM with captions and a synthesized music bed.
   Bengali speech is not embedded: browser speechSynthesis cannot be captured reliably into this recording. */
(() => {
  "use strict";
  const PAGE_ID = "cartoonTeamPage";
  const STYLE_ID = "cartoonFreeStudioStyle";
  const SCENE_SECONDS = 20;
  const SCENE_COUNT = 33;
  const TOTAL_SECONDS = SCENE_SECONDS * SCENE_COUNT;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const stories = [
    {title:"বুদ্ধিমান টুনটুনির জাদুর বীজ",hero:"টুনটুনি",friend:"ঝিলিক",goal:"জাদুর বীজ",place:"সবুজপুর গ্রাম",lesson:"ভাগ করে নিলে আনন্দ বাড়ে",beats:[
      "টুনটুনি সকালে বাগানে অদ্ভুত আলো দেখতে পেল।","পাতার নিচে সে একটি ঝলমলে বীজ খুঁজে পেল।","বন্ধু ঝিলিক এসে বীজটি দেখে অবাক হলো।","দুজন মিলে বীজটি মাটিতে পুঁতে দিল।","রাতে বীজটির চারপাশে নীল আলো জ্বলে উঠল।","সকালে সেখানে ছোট্ট একটি চারা গজিয়েছে।","চারাটি প্রতিদিন একটু একটু করে বড় হতে লাগল।","গ্রামের শিশুরা গাছটির যত্ন নিতে এল।","একদিন গাছটিতে রঙিন ফুল ফুটল।","ফুলের গন্ধে বাগান ভরে গেল।","হঠাৎ গাছের একটি ডাল শুকিয়ে যেতে লাগল।","টুনটুনি বুঝল গাছটির আরও পানি দরকার।","ঝিলিক সবাইকে পানি আনার কথা বলল।","সবাই মিলে বালতি ভরে পানি নিয়ে এল।","গাছটি আবার সতেজ হয়ে উঠল।","তারপর গাছে প্রথম ফল ধরল।","ফলটি ছিল সোনালি আর মিষ্টি।","টুনটুনি একা ফল খেতে চাইল না।","সে গ্রামের সবার সঙ্গে ফল ভাগ করল।","ছোট্ট শিশুরা আনন্দে হাততালি দিল।","গাছের ছায়ায় সবাই বিশ্রাম নিল।","একটি পাখি এসে গাছের ডালে বাসা বাঁধল।","টুনটুনি পাখিটির জন্য নিরাপদ জায়গা বানাল।","ঝিলিক বলল, ভালো কাজের আনন্দ আলাদা।","গ্রামের মানুষ বাগানটি আরও বড় করার সিদ্ধান্ত নিল।","নতুন নতুন গাছ লাগানো হলো।","বাগানটি রঙিন ফুলে ভরে উঠল।","টুনটুনি বুঝল, যত্ন দিলে জীবন সুন্দর হয়।","সে সবাইকে প্রকৃতির বন্ধু হতে বলল।","সন্ধ্যায় সবাই গাছটির নিচে গল্প করল।","জাদুর বীজটি নতুন চারার জন্ম দিল।","গ্রামজুড়ে ছড়িয়ে পড়ল বন্ধুত্বের গল্প।","টুনটুনি ও ঝিলিকের অভিযান শেষ হলো, কিন্তু ভালো কাজ চলতে থাকল।"]},
    {title:"ভূতুরে বাড়ির মজার রহস্য",hero:"রিমি",friend:"পুটু",goal:"হারানো খেলনা",place:"পুরোনো বটতলার বাড়ি",lesson:"ভয় না পেয়ে কথা বললে বন্ধুত্ব হয়",beats:[
      "রিমি বিকেলে পুরোনো বাড়ির পাশ দিয়ে যাচ্ছিল।","ভেতর থেকে টুপটাপ শব্দ ভেসে এল।","রিমি সাহস করে জানালার কাছে গেল।","একটি ছোট্ট ছায়া পর্দার আড়ালে নড়ল।","হঠাৎ পুটু নামের মিষ্টি ভূতটি বেরিয়ে এল।","রিমি প্রথমে একটু ভয় পেল।","পুটু বলল, সে কাউকে ভয় দেখাতে চায় না।","তার প্রিয় খেলনাটি হারিয়ে গেছে।","রিমি বন্ধুকে সাহায্য করার সিদ্ধান্ত নিল।","দুজন ঘরের কোণায় খুঁজতে শুরু করল।","পুরোনো আলমারির পাশে ধুলোর দাগ দেখা গেল।","পুটু মনে করল খেলনাটি হয়তো সেখানেই।","আলমারি খুলতেই কয়েকটি বই পড়ে গেল।","বইয়ের নিচে ছিল একটি ছোট্ট বাক্স।","বাক্সের ভেতর খেলনাটি ছিল না।","তারা এবার বাগানে খুঁজতে গেল।","চাঁদের আলোয় মাটিতে ছোট্ট পায়ের ছাপ দেখা গেল।","ছাপগুলো গিয়ে থামল বড় গাছটির নিচে।","গাছের ডালে একটি কাঠবিড়ালি বসে ছিল।","তার পাশে পুটুর খেলনাটি ঝুলছিল।","রিমি সাবধানে খেলনাটি নামিয়ে আনল।","পুটু আনন্দে লাফিয়ে উঠল।","সে রিমিকে ধন্যবাদ জানাল।","রিমি বুঝল পুটুও সবার মতো বন্ধু চায়।","দুজন মিলে বাড়িটি পরিষ্কার করতে লাগল।","জানালায় নতুন পর্দা লাগানো হলো।","বাগানে রঙিন ফুল লাগানো হলো।","গ্রামের শিশুরা পুটুর সঙ্গে খেলতে এল।","পুরোনো বাড়িটি হাসি আর আনন্দে ভরে উঠল।","পুটু আর কখনো কাউকে ভয় দেখাল না।","রিমি সবাইকে নতুন বন্ধুর গল্প শোনাল।","রহস্যময় বাড়িটি হয়ে উঠল সবার প্রিয় জায়গা।","রিমি ও পুটুর বন্ধুত্বের গল্প শেষ হলো।"]},
    {title:"খরগোশের সাহসী অভিযান",hero:"ঝুমু",friend:"মিটু",goal:"বাড়ি ফেরার পথ",place:"রঙিন বন",lesson:"সাহায্য চাইতে লজ্জা নেই",beats:[
      "ছোট্ট খরগোশ ঝুমু সকালে বনে বের হলো।","সে নতুন ফুলের গন্ধ অনুসরণ করতে লাগল।","হঠাৎ পরিচিত পথটি আর খুঁজে পেল না।","ঝুমু বুঝল সে পথ হারিয়েছে।","সে ভয় পেলেও শান্ত থাকার চেষ্টা করল।","একটি প্রজাপতি এসে তার পাশে বসল।","প্রজাপতি তাকে কাছের ঝরনার কথা বলল।","ঝুমু ঝরনার দিকে হাঁটতে শুরু করল।","পথে তার দেখা হলো বন্ধু মিটুর সঙ্গে।","মিটুও বাড়ি ফেরার রাস্তা জানত না।","দুজন মিলে উঁচু টিলায় উঠল।","সেখান থেকে বনের অনেকটা দেখা যাচ্ছিল।","দূরে তাদের গ্রামের ধোঁয়া দেখা গেল।","কিন্তু মাঝখানে ছিল ছোট্ট নদী।","তারা নদীর ধারে সাহায্য খুঁজল।","একটি বুড়ো কচ্ছপ তাদের দেখতে পেল।","কচ্ছপ নিরাপদ পাথরের পথ দেখিয়ে দিল।","ঝুমু ও মিটু সাবধানে নদী পার হলো।","পথে তারা একটি আহত পাখি দেখতে পেল।","তারা পাখিটিকে ছায়ায় বসিয়ে পানি দিল।","পাখিটি ভালো হয়ে উড়ে গেল।","তারপর জোনাকিরা পথ দেখাতে এল।","বনের অন্ধকারে জোনাকির আলো ঝলমল করল।","ঝুমু বুঝল বন্ধু থাকলে ভয় কমে যায়।","মিটু সাহস করে সামনে এগিয়ে গেল।","দুজন অবশেষে গ্রামের সীমানা দেখতে পেল।","পরিবারের সবাই তাদের খুঁজছিল।","ঝুমু ও মিটুকে দেখে সবাই আনন্দিত হলো।","তারা পুরো অভিযানের গল্প শোনাল।","পরদিন তারা বনের পথের চিহ্ন বানাল।","যাতে আর কেউ সহজে পথ না হারায়।","সবাই মিলে বনের প্রাণীদের সাহায্য করার কথা দিল।","ঝুমুর সাহসী অভিযান সুন্দরভাবে শেষ হলো।"]}
  ];
  function addStyle(){
    if(document.getElementById(STYLE_ID))return;
    const s=document.createElement("style");s.id=STYLE_ID;s.textContent=`
      #cartoonFreeStudio{margin:18px 0;padding:16px;border:1px solid #1689a8;border-radius:16px;background:linear-gradient(145deg,#071725,#0b2233);color:#e8faff}
      #cartoonFreeStudio h3{margin:0 0 8px;font-size:19px}#cartoonFreeStudio p{color:#a8c9d8;line-height:1.55}
      #cartoonFreeStudio textarea{box-sizing:border-box;width:100%;min-height:68px;padding:10px;border:1px solid #28748e;border-radius:9px;background:#061522;color:#e8faff;font:inherit}
      #cartoonFreeStudio button{margin:8px 8px 8px 0;padding:10px 14px;border:1px solid #27b8d6;border-radius:9px;background:#0b4560;color:#e8faff;font-weight:700}
      #cartoonFreeStudio button:disabled{opacity:.5}#cartoonFreeStudio canvas{display:block;width:100%;max-width:800px;margin:12px auto;border-radius:12px;background:#071522}
      #cartoonFreeProgress{height:9px;background:#102c40;border-radius:9px;overflow:hidden}#cartoonFreeProgress>i{display:block;height:100%;width:0;background:#38c9e8;transition:width .3s}
      #cartoonFreeStatus{min-height:24px;color:#8feaff!important}
    `;document.head.append(s);
  }
  function makeStory(idea){
    const base=stories[Math.floor(Math.random()*stories.length)];
    const topic=String(idea||"").trim();
    if(!topic)return {...base,beats:[...base.beats]};
    const beats=[...base.beats];
    beats[0]=topic+" নিয়ে "+base.hero+"-এর মনে এক নতুন প্রশ্ন জাগল।";
    beats[8]=base.hero+" ও "+base.friend+" মিলে "+topic+"-এর রহস্য খুঁজতে বের হলো।";
    beats[17]="তারা "+topic+" সম্পর্কে নতুন একটি সূত্র খুঁজে পেল।";
    beats[27]="সবাই মিলে "+topic+"-এর সমস্যার সুন্দর সমাধান করল।";
    return {...base,title:topic.slice(0,70)+" — "+base.title,goal:topic,beats};
  }
  function roundRect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
  function drawCharacter(ctx,x,y,color,name,phase,scale=1){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const bob=Math.sin(phase*2.3)*7;
    ctx.fillStyle="rgba(0,0,0,.24)";ctx.beginPath();ctx.ellipse(0,110,43,10,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#f1c49d";ctx.lineWidth=12;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-18,55+bob);ctx.lineTo(-34,90+bob+Math.sin(phase*3)*8);ctx.moveTo(18,55+bob);ctx.lineTo(34,90+bob-Math.sin(phase*3)*8);ctx.stroke();
    roundRect(ctx,-31,12+bob,62,65,18,color);
    ctx.strokeStyle="#f1c49d";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(-28,27+bob);ctx.lineTo(-49,58+bob+Math.sin(phase*3)*10);ctx.moveTo(28,27+bob);ctx.lineTo(49,58+bob-Math.sin(phase*3)*10);ctx.stroke();
    ctx.fillStyle="#f4c9a7";ctx.beginPath();ctx.arc(0,-18+bob,37,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#25384b";ctx.beginPath();ctx.arc(-12,-24+bob,4,0,Math.PI*2);ctx.arc(12,-24+bob,4,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#8a4650";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-10+bob,11,.15,Math.PI-.15);ctx.stroke();
    ctx.fillStyle="#fff";ctx.font="bold 15px sans-serif";ctx.textAlign="center";ctx.fillText(name,0,139);
    ctx.restore();
  }
  function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=3){
    const words=String(text).split(/\s+/);let line="",lines=[];
    for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}
    if(line)lines.push(line);lines.slice(0,maxLines).forEach((v,i)=>ctx.fillText(v,x,y+i*lineHeight));
  }
  function drawScene(ctx,story,index,elapsed){
    const w=ctx.canvas.width,h=ctx.canvas.height,beat=story.beats[index];
    const night=index%6===5,colors=night?["#111c3d","#3e426b"]:["#10364d","#35776f"];
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<35;i++){const x=(i*97+elapsed*5)%w,y=(i*53)%310;ctx.fillStyle=night?"rgba(255,255,220,.55)":"rgba(255,255,255,.12)";ctx.beginPath();ctx.arc(x,y,1+(i%3),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle=night?"#e6e5c2":"#ffe7a4";ctx.beginPath();ctx.arc(820,82,night?34:28,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="rgba(7,20,30,.22)";for(let i=0;i<9;i++){const x=i*125-20;ctx.beginPath();ctx.arc(x,380,90,Math.PI,0);ctx.fill();}
    ctx.fillStyle="#f8e8b8";ctx.textAlign="center";ctx.font="bold 30px sans-serif";ctx.fillText(story.title.slice(0,42),w/2,50);
    const phase=elapsed+index*1.7;drawCharacter(ctx,330,270,"#26a6c5",story.hero,phase,1.05);drawCharacter(ctx,610,275,"#e58d57",story.friend,phase+1.4,.9);
    roundRect(ctx,28,420,w-56,92,16,"rgba(0,0,0,.70)");
    ctx.fillStyle="#ffffff";ctx.font="25px sans-serif";wrapText(ctx,beat,w/2,457,w-110,31,2);
    ctx.fillStyle="#9beaff";ctx.font="16px sans-serif";ctx.fillText("দৃশ্য "+(index+1)+" / "+SCENE_COUNT+"  •  "+Math.floor((index+1)*SCENE_SECONDS/60)+" মিনিটের গল্প",w/2,535);
  }
  function makeMusic(ctx){
    const destination=ctx.createMediaStreamDestination(),master=ctx.createGain();master.gain.value=.055;master.connect(destination);
    const notes=[196,246.94,293.66,246.94,174.61,220,261.63,220];let oscillators=[];
    for(let i=0;i<3;i++){const o=ctx.createOscillator(),gain=ctx.createGain();o.type=i===0?"sine":"triangle";o.frequency.value=notes[i];gain.gain.value=i===0?.55:.18;o.connect(gain);gain.connect(master);o.start();oscillators.push({o,gain});}
    let step=0;const timer=setInterval(()=>{if(ctx.state==="closed")return;const n=notes[step++%notes.length];oscillators[0].o.frequency.setTargetAtTime(n,ctx.currentTime,.25);oscillators[1].o.frequency.setTargetAtTime(n*1.25,ctx.currentTime,.25);oscillators[2].o.frequency.setTargetAtTime(n*1.5,ctx.currentTime,.25);},1800);
    return {stream:destination.stream,destination,stop(){clearInterval(timer);oscillators.forEach(x=>{try{x.o.stop();}catch(_){}});}};
  }
  async function createVideo(story,canvas,status,progress,button,unlockedAudio){
    if(!canvas.captureStream||!window.MediaRecorder)throw new Error("এই ব্রাউজারে ভিডিও রেকর্ডিং সমর্থিত নয়।");
    const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime)throw new Error("এই ডিভাইসে WebM ভিডিও কোডেক পাওয়া যায়নি।");
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error("এই ব্রাউজারে অডিও রেকর্ডিং সমর্থিত নয়।");
    button.disabled=true;
    let audio=unlockedAudio||null,music=null,stream=null,recorder=null,wake=null,raf=0;
    try{
      try{if(navigator.wakeLock?.request)wake=await navigator.wakeLock.request("screen").catch(()=>null);}catch(_){}
      if(!audio)audio=new Audio();await audio.resume();
      const speechFiles=[];
      for(let i=0;i<story.beats.length;i++){
        const speaker=i%2===0?story.hero:story.friend;
        const line=story.beats[i]+" "+speaker+" বলল, "+story.lesson+"। "+(i%2===0?story.friend:story.hero)+" উত্তর দিল, চলো আমরা একসঙ্গে চেষ্টা করি। তারপর তারা চারপাশ ভালো করে দেখে পরের পদক্ষেপ নিল।";
        status.textContent="বাংলা পুরুষ কণ্ঠ তৈরি হচ্ছে ("+(i+1)+"/"+story.beats.length+")…";
        const response=await fetch("https://minhaj-ai-voice-production.up.railway.app/api/tts/cartoon",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:line})});
        if(!response.ok){let detail="";try{detail=(await response.json()).detail||"";}catch(_){}throw new Error("বাংলা ভয়েস তৈরি হয়নি ("+response.status+"). "+detail);}
        speechFiles.push(await response.arrayBuffer());
      }
      music=makeMusic(audio);
      const narrationBuffers=[];
      for(let i=0;i<speechFiles.length;i++){narrationBuffers.push(await audio.decodeAudioData(speechFiles[i]));speechFiles[i]=null;}
      const narrationGain=audio.createGain();narrationGain.gain.value=0.95;narrationGain.connect(music.destination);
      const videoStream=canvas.captureStream(24);
      stream=new MediaStream([...videoStream.getVideoTracks(),...music.stream.getAudioTracks()]);
      const chunks=[];
      recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1100000,audioBitsPerSecond:64000});
      status.textContent="১১ মিনিটের কার্টুন তৈরি হচ্ছে—পেজ খোলা রাখুন, স্ক্রিন বন্ধ করবেন না।";
      const started=performance.now();
      const draw=now=>{const elapsed=Math.min(TOTAL_SECONDS,(now-started)/1000),idx=Math.min(SCENE_COUNT-1,Math.floor(elapsed/SCENE_SECONDS));drawScene(canvas.getContext("2d"),story,idx,elapsed%SCENE_SECONDS);progress.style.width=(elapsed/TOTAL_SECONDS*100).toFixed(1)+"%";if(elapsed<TOTAL_SECONDS)raf=requestAnimationFrame(draw);};
      const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=()=>reject(new Error("ভিডিও রেকর্ডিং ব্যর্থ হয়েছে।"));});
      recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
      recorder.start(1000);draw(started);
      const audioStart=audio.currentTime+0.25;
      narrationBuffers.forEach((buffer,index)=>{const source=audio.createBufferSource();source.buffer=buffer;source.connect(narrationGain);source.start(audioStart+index*SCENE_SECONDS);});
      await new Promise(resolve=>{const tick=()=>{if(performance.now()-started>=TOTAL_SECONDS*1000){resolve();return;}setTimeout(tick,500);};tick();});
      cancelAnimationFrame(raf);recorder.stop();await stopped;
      const blob=new Blob(chunks,{type:mime});if(blob.size<100000)throw new Error("ভিডিও ফাইল তৈরি হয়নি; আবার চেষ্টা করুন।");
      const name="MINHAJ-Cartoon-11min-"+Date.now()+".webm";
      try{const now=new Date();localStorage.setItem("minhaj-cartoon-last-auto-date",[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-"));}catch(_){}
      let librarySaved=false;try{if(window.MinhajCartoonLibrary?.save){await window.MinhajCartoonLibrary.save(blob,name,"ফ্রি ১১ মিনিটের কার্টুন");librarySaved=true;}}catch(saveError){status.textContent="লাইব্রেরিতে সেভ হয়নি; ডাউনলোড দেওয়া হচ্ছে: "+saveError.message;}
      const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),120000);
      status.textContent=(librarySaved?"১১ মিনিটের কার্টুন তৈরি ও Cartoon Library-তে সেভ হয়েছে। ":"১১ মিনিটের কার্টুন তৈরি হয়েছে এবং ডাউনলোড দেওয়া হয়েছে; লাইব্রেরিতে সেভ হয়নি। ")+"ফাইল WebM; বাংলা পুরুষ কণ্ঠ ও ব্যাকগ্রাউন্ড সুর যুক্ত আছে।";
    }finally{
      cancelAnimationFrame(raf);
      if(recorder&&recorder.state!=="inactive"){try{recorder.stop();}catch(_){}}
      music?.stop();stream?.getTracks().forEach(t=>t.stop());
      if(audio&&audio.state!=="closed")await audio.close().catch(()=>{});
      if(wake)await wake.release().catch(()=>{});
      button.disabled=false;
    }
  }
  function mount(){
    const page=document.getElementById(PAGE_ID);if(!page||page.hidden||page.querySelector("#cartoonFreeStudio"))return;
    addStyle();const section=document.createElement("section");section.id="cartoonFreeStudio";
    section.innerHTML='<h3>🎬 ফ্রি ১১ মিনিটের কার্টুন নির্মাতা</h3><p>গল্পের ধারণা দেওয়া ঐচ্ছিক। খালি রাখলে লেখক টিমের তৈরি ৩টি গল্পের একটি বেছে নিয়ে ৩৩টি দৃশ্য সাজাবে। ভিডিওতে অ্যানিমেশন, বাংলা সাবটাইটেল, বাংলা পুরুষ কণ্ঠ ও নিজস্ব ব্যাকগ্রাউন্ড সুর থাকবে। কণ্ঠের জন্য আলাদা কার্টুন ভয়েস সার্ভিস ব্যবহৃত হবে; MYRA-র কণ্ঠ অপরিবর্তিত।</p><label for="cartoonStoryIdea">গল্পের ধারণা (ঐচ্ছিক)</label><textarea id="cartoonStoryIdea" maxlength="120" placeholder="খালি রাখলেও হবে—গল্প নিজে বেছে নেওয়া হবে।"></textarea><div><span id="cartoonAutoStartNote">কার্টুন টিম নিজে থেকেই ভিডিও তৈরি করবে।</span><button id="cartoonStartFreeVideo" type="button" hidden></button></div><div id="cartoonFreeProgress"><i></i></div><canvas id="cartoonFreeCanvas" width="960" height="540" aria-label="কার্টুন ভিডিও প্রিভিউ"></canvas><p id="cartoonFreeStory" aria-live="polite">গল্প লেখক প্রস্তুত।</p><p id="cartoonFreeStatus" aria-live="polite">১১ মিনিট পূর্ণ ভিডিও রেকর্ড হতে প্রায় ১১ মিনিট লাগবে।</p>';
    page.append(section);
    const btn=section.querySelector("#cartoonStartFreeVideo"),status=section.querySelector("#cartoonFreeStatus"),canvas=section.querySelector("#cartoonFreeCanvas"),bar=section.querySelector("#cartoonFreeProgress i");
    const Audio=window.AudioContext||window.webkitAudioContext;let unlockedAudio=null;
    try{if(Audio){unlockedAudio=new Audio();unlockedAudio.resume().catch(()=>{});}}catch(_){}
    btn.addEventListener("click",async()=>{try{const story=makeStory(section.querySelector("#cartoonStoryIdea").value);section.querySelector("#cartoonFreeStory").textContent="গল্প: "+story.title+" — "+story.beats.slice(0,5).join(" ");drawScene(canvas.getContext("2d"),story,0,0);await createVideo(story,canvas,status,bar,btn,unlockedAudio);}catch(e){status.textContent="ভিডিও তৈরি হয়নি: "+e.message;btn.disabled=false;}});
    let lastDate="";try{lastDate=localStorage.getItem("minhaj-cartoon-last-auto-date")||"";}catch(_){}
    const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
    if(lastDate===today){status.textContent="আজকের কার্টুন ইতিমধ্যে তৈরি হয়েছে। উপরের Cartoon Library থেকে ডাউনলোড করুন।";if(unlockedAudio)unlockedAudio.close().catch(()=>{});}
    else{status.textContent="টিম গল্প তৈরি করছে। চাইলে ৮ সেকেন্ডের মধ্যে গল্পের ধারণা লিখুন; না লিখলে টিম নিজে গল্প বেছে নেবে।";setTimeout(()=>{if(!page.hidden&&!btn.disabled)btn.click();},8000);}
  }
  document.addEventListener("click",e=>{if(e.target?.id==="cartoonTeamBtn")setTimeout(mount,80);});
  const page=document.getElementById(PAGE_ID);if(page)new MutationObserver(()=>{if(!page.hidden)mount();}).observe(page,{attributes:true,attributeFilter:["hidden"]});
})();
