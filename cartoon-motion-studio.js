/* MINHAJ AI — local procedural 2D character rig preview and WebM recorder. */
(() => {
"use strict";
function mount(){
 const page=document.getElementById("cartoonTeamPage"),open=document.getElementById("cartoonTeamBtn");
 if(!page||!open||page.dataset.motionStudioBound)return;
 page.dataset.motionStudioBound="1";
 open.addEventListener("click",()=>requestAnimationFrame(()=>{if(!page.querySelector("#motionStudio"))build(page);}));
}
function build(page){
 const section=document.createElement("section");section.id="motionStudio";
 section.style.cssText="margin:18px 0;padding:16px;border:1px solid #1689a8;border-radius:16px;background:linear-gradient(145deg,#071725,#0b2233);color:#e8faff";
 section.innerHTML=[
 '<style>#motionStudio .ms-title{font-size:19px;font-weight:800;margin:0 0 6px}#motionStudio .ms-note{font-size:13px;color:#a8c9d8;line-height:1.55}#motionStudio canvas{display:block;width:100%;max-width:760px;margin:12px auto;border-radius:12px;background:#091522;border:1px solid #17445a}#motionStudio .ms-controls{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#motionStudio button,#motionStudio select,#motionStudio input{border:1px solid #28748e;border-radius:9px;padding:9px 12px;background:#102d40;color:#e8faff}#motionStudio button{cursor:pointer;font-weight:700}#motionStudio button:disabled{opacity:.5}#motionStudio .ms-status{font-size:13px;color:#aee9f8;min-height:22px}</style>',
 '<h3 class="ms-title">🎭 কার্টুন Character Motion Studio</h3>',
 '<p class="ms-note">একই চরিত্রের জন্য হাঁটা, দৌড়, হাত নাড়া, কথা বলা ও বিশ্রামের skeletal motion preview। এটি স্থানীয় 2D rig prototype; AI-generated realistic animation নয়।</p>',
 '<canvas id="msCanvas" width="720" height="430" aria-label="Animated cartoon character preview"></canvas>',
 '<div class="ms-controls"><label>চরিত্রের নাম <input id="msName" maxlength="30" placeholder="যেমন: রাহিম"></label><label>মোশন <select id="msMotion"><option value="idle">বিশ্রাম</option><option value="walk">হাঁটা</option><option value="run">দৌড়</option><option value="wave">হাত নাড়া</option><option value="talk">কথা বলা</option></select></label></div>',
 '<div class="ms-controls"><button type="button" id="msPlay">▶ চালু</button><button type="button" id="msPause">Ⅱ থামাও</button><button type="button" id="msRecord">● ভিডিও রেকর্ড</button><button type="button" id="msStop" disabled>■ রেকর্ড বন্ধ ও সেভ</button></div>',
 '<p class="ms-status" id="msStatus" aria-live="polite">প্রিভিউ প্রস্তুত।</p>',
 '<hr style="border-color:#1d536b;margin:20px 0"><h3 class="ms-title">✨ AI দিয়ে বাস্তবসম্মত Character Motion</h3>',
 '<p class="ms-note">চরিত্রের একটি পরিষ্কার ছবি দিন। AI সেই ছবিকে ভিত্তি করে ছোট ভিডিও তৈরি করবে। API Key ও ক্রেডিট প্রয়োজন; তৈরি ভিডিওর ফলাফল Runway-এর অস্থায়ী লিংকে পাওয়া যাবে।</p>',
 '<div class="ms-controls"><label>চরিত্রের ছবি (PNG/JPG/WEBP, সর্বোচ্চ 5 MB) <input id="msAiImage" type="file" accept="image/png,image/jpeg,image/webp"></label></div>',
 '<div class="ms-controls"><label>চলাফেরার নির্দেশ <textarea id="msAiPrompt" rows="3" maxlength="1000" style="min-width:240px;max-width:100%;background:#102d40;color:#e8faff;border:1px solid #28748e;border-radius:9px;padding:9px">The same cartoon character walks naturally toward the camera, with realistic human-like body movement, coordinated arm and leg motion, gentle facial expression, stable character design and smooth animation.</textarea></label></div>',
 '<div class="ms-controls"><label>দৈর্ঘ্য <select id="msAiDuration"><option value="5">৫ সেকেন্ড</option><option value="10">১০ সেকেন্ড</option><option value="2">২ সেকেন্ড</option></select></label><label>ভিডিও আকার <select id="msAiRatio"><option value="1280:720">Landscape 16:9</option><option value="720:1280">Portrait 9:16</option><option value="960:960">Square 1:1</option></select></label></div>',
 '<div class="ms-controls"><button type="button" id="msAiGenerate">AI ভিডিও তৈরি করো</button><button type="button" id="msAiCheck" disabled>অবস্থা দেখো</button></div>',
 '<p class="ms-status" id="msAiStatus" aria-live="polite">ছবি ও নির্দেশ দিলে AI ভিডিও তৈরি করা যাবে।</p>',
 '<video id="msAiVideo" controls playsinline style="display:none;width:100%;max-width:760px;border-radius:12px;margin:12px auto;background:#000"></video>',
 '<a id="msAiDownload" href="#" target="_blank" rel="noopener" style="display:none;color:#7ce7ff">তৈরি ভিডিও খুলুন / ডাউনলোড</a>',
 '<p class="ms-note">সতর্কতা: প্রতিটি Generate অনুরোধে Runway-এর ক্রেডিট খরচ হতে পারে। ভিডিওর লিংক ২৪–৪৮ ঘণ্টার মধ্যে মেয়াদ শেষ হতে পারে; এখনো Railway Bucket-এ স্থায়ী সংরক্ষণ বা MP4/WebM রূপান্তর যুক্ত হয়নি।</p>'
 ].join("");
 page.append(section);
 const $=s=>section.querySelector(s),canvas=$("#msCanvas"),ctx=canvas.getContext("2d"),motion=$("#msMotion"),name=$("#msName"),status=$("#msStatus");
 name.value=localStorage.getItem("minhaj-cartoon-character-name")||"কার্টুন চরিত্র";
 name.addEventListener("change",()=>localStorage.setItem("minhaj-cartoon-character-name",name.value.trim().slice(0,30)));
 let running=true,frame=0,recorder=null,chunks=[];
 function line(x1,y1,x2,y2,w,c){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=w;ctx.lineCap="round";ctx.strokeStyle=c||"#17334a";ctx.stroke();}
 function circle(x,y,r,fill,stroke="#17334a",w=3){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke();}
 function draw(){
  const t=frame/30,mode=motion.value,phase=t*(mode==="run"?13:mode==="walk"?7:2.2),stride=mode==="walk"?Math.sin(phase)*28:mode==="run"?Math.sin(phase)*42:0;
  const bob=mode==="walk"?Math.abs(Math.sin(phase))*7:mode==="run"?Math.abs(Math.sin(phase))*13:Math.sin(t*2)*2,wave=mode==="wave"?Math.sin(t*5)*.7:0,cx=360,base=342-bob,hipY=274-bob;
  ctx.clearRect(0,0,720,430);const bg=ctx.createLinearGradient(0,0,0,430);bg.addColorStop(0,"#102b42");bg.addColorStop(1,"#07111d");ctx.fillStyle=bg;ctx.fillRect(0,0,720,430);
  ctx.fillStyle="#17364b";ctx.fillRect(0,350,720,80);for(let x=25;x<720;x+=55){ctx.fillStyle="#28516a";ctx.fillRect(x,350,2,80);}
  circle(610,75,32,"#1a4861","#2b718e",2);ctx.beginPath();ctx.ellipse(cx,354,72,12,0,0,Math.PI*2);ctx.fillStyle="#020910";ctx.fill();
  const lk=cx-19+stride*.45,rk=cx+19-stride*.45,lf=cx-24+stride,rf=cx+24-stride;
  line(cx-17,hipY,lk,315-bob,17,"#235f83");line(lk,315-bob,lf,base,14,"#17415d");line(cx+17,hipY,rk,315-bob,17,"#235f83");line(rk,315-bob,rf,base,14,"#17415d");
  line(lf-8,base,lf+17,base,10,"#0a1826");line(rf-8,base,rf+17,base,10,"#0a1826");
  ctx.beginPath();ctx.roundRect(cx-39,178-bob,78,102,24);ctx.fillStyle="#1684a6";ctx.fill();ctx.lineWidth=4;ctx.strokeStyle="#17334a";ctx.stroke();ctx.fillStyle="#39bad0";ctx.fillRect(cx-25,193-bob,50,9);line(cx,168-bob,cx,185-bob,17,"#d99b78");
  const ley=cx-62,rey=mode==="wave"?cx+65:cx+61,leyY=228-bob+Math.sin(phase)*4,reyY=mode==="wave"?144-bob-42+wave*38:225-bob-Math.sin(phase)*4;
  line(cx-33,198-bob,ley,leyY,15,"#d99b78");line(ley,leyY,cx-58+stride*.2,270-bob,13,"#d99b78");
  line(cx+33,198-bob,rey,reyY,15,"#d99b78");line(rey,reyY,mode==="wave"?cx+85:cx+57-stride*.2,mode==="wave"?112-bob-42+wave*38:269-bob,13,"#d99b78");circle(mode==="wave"?cx+85:cx+57-stride*.2,mode==="wave"?112-bob-42+wave*38:269-bob,9,"#d99b78");
  circle(cx,133-bob,48,"#e9b18c");ctx.beginPath();ctx.arc(cx,129-bob,49,Math.PI,Math.PI*2);ctx.lineTo(cx+46,131-bob);ctx.quadraticCurveTo(cx+18,105-bob,cx-43,132-bob);ctx.fillStyle="#26384a";ctx.fill();
  circle(cx-17,136-bob,4,"#172332","#172332",1);circle(cx+17,136-bob,4,"#172332","#172332",1);
  ctx.beginPath();ctx.ellipse(cx,158-bob,mode==="talk"?5+Math.abs(Math.sin(t*8))*5:5,mode==="talk"?7:2,0,0,Math.PI*2);ctx.fillStyle="#743d48";ctx.fill();
  ctx.fillStyle="#e7f8ff";ctx.font="bold 19px sans-serif";ctx.textAlign="center";ctx.fillText(name.value.trim()||"কার্টুন চরিত্র",cx,35);ctx.fillStyle="#9bd9e9";ctx.font="14px sans-serif";ctx.fillText("MOTION: "+mode.toUpperCase(),cx,405);
  if(running)frame++;requestAnimationFrame(draw);
 }
 draw();
 $("#msPlay").onclick=()=>{running=true;status.textContent="অ্যানিমেশন চলছে।";};$("#msPause").onclick=()=>{running=false;status.textContent="প্রিভিউ থামানো হয়েছে।";};
 $("#msRecord").onclick=()=>{
  if(!canvas.captureStream||!window.MediaRecorder){status.textContent="এই ব্রাউজারে ভিডিও রেকর্ডিং সমর্থিত নয়।";return;}
  try{const stream=canvas.captureStream(30),mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));if(!mime){status.textContent="WebM codec পাওয়া যায়নি।";return;}
   chunks=[];recorder=new MediaRecorder(stream,{mimeType:mime});recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
   recorder.onstop=()=>{const blob=new Blob(chunks,{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="minhaj-cartoon-motion.webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);stream.getTracks().forEach(x=>x.stop());if(window.MinhajCartoonLibrary?.save){window.MinhajCartoonLibrary.save(blob,"minhaj-cartoon-motion.webm","নিজস্ব রেকর্ডিং").then(()=>status.textContent="ভিডিও কার্টুন পেইজের ফাইল লাইব্রেরিতে সংরক্ষিত হয়েছে।").catch(e=>status.textContent="লাইব্রেরিতে সেভ হয়নি: "+e.message);}else status.textContent="ভিডিও ডাউনলোড হয়েছে; লাইব্রেরি পাওয়া যায়নি।";};
   recorder.start(500);running=true;$("#msRecord").disabled=true;$("#msStop").disabled=false;status.textContent="রেকর্ডিং চলছে—শেষ হলে বন্ধ ও সেভ চাপুন।";
  }catch(e){status.textContent="রেকর্ডিং শুরু হয়নি: "+e.message;}
 };

 $("#msStop").onclick=()=>{if(recorder&&recorder.state!=="inactive")recorder.stop();$("#msRecord").disabled=false;$("#msStop").disabled=true;};
 const aiImage=$("#msAiImage"),aiPrompt=$("#msAiPrompt"),aiDuration=$("#msAiDuration"),aiRatio=$("#msAiRatio");
 aiImage.addEventListener("change",()=>{const file=aiImage.files&&aiImage.files[0];if(file&&window.MinhajCartoonLibrary?.save)window.MinhajCartoonLibrary.save(file,file.name,"চরিত্রের ছবি").catch(e=>setAiStatus("ছবি লাইব্রেরিতে সেভ হয়নি: "+e.message));});
 const aiGenerate=$("#msAiGenerate"),aiCheck=$("#msAiCheck"),aiStatus=$("#msAiStatus"),aiVideo=$("#msAiVideo"),aiDownload=$("#msAiDownload");
 const aiBase=String(window.MINHAJ_AI_CARTOON_ENDPOINT||"https://minhaj-ai-voice-production.up.railway.app/api/cartoon").replace(/\/$/,"");
 let aiTaskId="",pollCount=0,pollTimer=null;
 const setAiStatus=text=>{aiStatus.textContent=text;};
 const pollAiTask=async()=>{
  if(!aiTaskId)return;
  try{
   const response=await fetch(aiBase+"/tasks/"+encodeURIComponent(aiTaskId),{cache:"no-store"});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"ভিডিওর অবস্থা পাওয়া যায়নি");
   const state=String(data.status||"").toUpperCase();
   setAiStatus("AI ভিডিও তৈরি হচ্ছে… অবস্থা: "+(state||"PROCESSING"));
   if(state==="SUCCEEDED"&&Array.isArray(data.output)&&data.output[0]){
    clearTimeout(pollTimer);aiCheck.disabled=true;aiGenerate.disabled=false;
    aiVideo.src=data.output[0];aiVideo.style.display="block";aiDownload.href=data.output[0];aiDownload.style.display="inline-block";
    setAiStatus("ভিডিও তৈরি হয়েছে। প্লে করে দেখে নিন; লিংকটি অস্থায়ী।");return;
   }
   if(["FAILED","CANCELLED"].includes(state)){
    clearTimeout(pollTimer);aiCheck.disabled=true;aiGenerate.disabled=false;
    setAiStatus("ভিডিও তৈরি হয়নি: "+String(data.failure||state));return;
   }
   pollCount++;
   if(pollCount>=120){aiGenerate.disabled=false;aiCheck.disabled=false;setAiStatus("অপেক্ষার সময় শেষ। 'অবস্থা দেখো' চাপ দিয়ে আবার পরীক্ষা করুন।");return;}
   pollTimer=setTimeout(pollAiTask,5000);
  }catch(error){aiGenerate.disabled=false;aiCheck.disabled=false;setAiStatus(error.message||"Status check failed");}
 };
 aiCheck.addEventListener("click",()=>{if(aiTaskId){aiCheck.disabled=true;pollCount=0;pollAiTask();}});
 aiGenerate.addEventListener("click",async()=>{
  const file=aiImage.files&&aiImage.files[0];
  if(!file){setAiStatus("আগে চরিত্রের একটি ছবি নির্বাচন করুন।");return;}
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)){setAiStatus("শুধু PNG, JPG বা WEBP ছবি দিন।");return;}
  if(file.size>5*1024*1024){setAiStatus("ছবিটি ৫ MB-এর চেয়ে বড়। ছোট ছবি দিন।");return;}
  const prompt=aiPrompt.value.trim();
  if(!prompt){setAiStatus("চলাফেরার নির্দেশ লিখুন।");return;}
  if(!window.confirm("Runway AI ভিডিও তৈরি করলে ক্রেডিট/টাকা খরচ হতে পারে। এখনই Generate করবেন?"))return;
  aiGenerate.disabled=true;aiCheck.disabled=true;aiVideo.style.display="none";aiDownload.style.display="none";
  setAiStatus("ছবি প্রস্তুত হচ্ছে…");
  try{
   const imageUri=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("ছবি পড়া যায়নি"));reader.readAsDataURL(file);
   });
   setAiStatus("Runway AI-তে ভিডিও তৈরির কাজ পাঠানো হচ্ছে…");
   const response=await fetch(aiBase+"/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({imageUri,promptText:prompt,duration:Number(aiDuration.value),ratio:aiRatio.value})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"AI request failed");
   aiTaskId=String(data.taskId||"");if(!aiTaskId)throw new Error("AI task ID পাওয়া যায়নি");
   pollCount=0;aiCheck.disabled=false;setAiStatus("অনুরোধ গৃহীত। AI ভিডিও তৈরি করছে…");
   pollAiTask();
  }catch(error){aiGenerate.disabled=false;setAiStatus(error.message||"AI video generation failed");}
 });

}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();