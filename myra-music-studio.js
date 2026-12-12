/* MYRA Music Studio — separate from the existing speech engine. */
(() => {
  "use strict";
  if (window.MyraMusicStudio) return;
  const API = window.MYRA_MUSIC_API_URL || "";
  const style = document.createElement("style");
  style.textContent = `
  .myra-music-launch{border:1px solid #18c9ff;background:#061d32;color:#bcefff;border-radius:10px;padding:10px 14px;font-weight:700}
  .myra-music-overlay{position:fixed;inset:0;z-index:99999;background:rgba(1,7,18,.96);color:#eafaff;overflow:auto;padding:18px;font-family:system-ui,sans-serif}
  .myra-music-card{max-width:760px;margin:18px auto;background:#07182a;border:1px solid #12618a;border-radius:18px;padding:18px;box-shadow:0 0 30px #00baff22}
  .myra-music-card h2{margin:0 0 8px;color:#8ee8ff}.myra-music-card p{color:#9ab8c9}
  .myra-music-card input,.myra-music-card select,.myra-music-card textarea{box-sizing:border-box;width:100%;margin:7px 0;padding:12px;border-radius:9px;border:1px solid #28506b;background:#03101e;color:#eafaff}
  .myra-music-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
  .myra-music-actions button{padding:11px 14px;border-radius:9px;border:1px solid #148db8;background:#063653;color:#eafaff;font-weight:700}
  .myra-music-close{float:right;background:transparent!important}.myra-music-status{padding:12px;border-radius:9px;background:#03101e;color:#9feaff;white-space:pre-wrap}
  .myra-music-card audio{width:100%;margin-top:14px}.myra-music-card a{color:#8ee8ff}
  `;
  document.head.appendChild(style);
  const nav = document.querySelector(".bottom-team-nav") || document.body;
  const launch = document.createElement("button");
  launch.className = "myra-music-launch"; launch.type = "button"; launch.textContent = "🎵 MYRA গান স্টুডিও";
  nav.appendChild(launch);
  const panel = document.createElement("section");
  panel.className = "myra-music-overlay"; panel.hidden = true;
  panel.innerHTML = `
    <div class="myra-music-card">
      <button class="myra-music-actions myra-music-close" type="button" aria-label="বন্ধ করুন">✕ বন্ধ</button>
      <h2>🎵 MYRA গান স্টুডিও</h2>
      <p>নিজের কণ্ঠের অডিও পাঠাও। মিউজিক যোগ করে সম্পূর্ণ গান তৈরি হলে এখানেই শুনতে ও ডাউনলোড করতে পারবে।</p>
      <label>তোমার ভয়েস / অডিও</label><input id="myraMusicFile" type="file" accept="audio/*">
      <div class="myra-music-actions"><button id="myraMusicRecord" type="button">🎙️ রেকর্ড শুরু</button><button id="myraMusicStop" type="button" disabled>রেকর্ড শেষ</button></div>
      <label>গানের ধরন</label><select id="myraMusicStyle"><option>বাংলা মেলোডি / সফট পপ</option><option>রোমান্টিক অ্যাকুস্টিক</option><option>ব্যান্ড / রক</option><option>ফোক / বাউল</option><option>সিনেমাটিক / অর্কেস্ট্রাল</option><option>লো-ফাই / স্লো</option></select>
      <label>যে বাদ্যযন্ত্র চাই</label><textarea id="myraMusicInstruments" rows="2">পিয়ানো, গিটার, ড্রাম, বেস, বাঁশি</textarea>
      <label>এডিটের ধরন</label><select id="myraMusicMode"><option value="complete">আমার কণ্ঠ রেখে মিউজিক যোগ করার চেষ্টা</option><option value="remix">সম্পূর্ণ রিমিক্স</option></select>
      <div class="myra-music-actions"><button id="myraMusicProduce" type="button">✨ গান তৈরি করো</button><button id="myraMusicLocalMix" type="button">লোকাল WAV মিক্স ডাউনলোড</button></div>
      <div id="myraMusicStatus" class="myra-music-status">অডিও নির্বাচন বা রেকর্ড করো।</div>
      <audio id="myraMusicPlayer" controls hidden></audio><div id="myraMusicDownload"></div>
    </div>`;
  document.body.appendChild(panel);
  const $ = id => panel.querySelector("#"+id);
  let recorder=null, chunks=[], recordedFile=null, activeUrl=null;
  function readableMessage(value){if(typeof value==="string")return value;if(value&&typeof value==="object"){for(const key of ["message","detail","error","reason"]){if(value[key])return readableMessage(value[key]);}try{return JSON.stringify(value);}catch(_){}}return "অজানা সমস্যা";}
  launch.addEventListener("click",()=>{panel.hidden=false;});
  panel.querySelector(".myra-music-close").addEventListener("click",()=>{panel.hidden=true;});
  $("myraMusicRecord").addEventListener("click",async()=>{
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      recorder=new MediaRecorder(stream); chunks=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{const blob=new Blob(chunks,{type:recorder.mimeType||"audio/webm"});recordedFile=new File([blob],"myra-vocal.webm",{type:blob.type});if(window.MinhajAIMusicProducer)window.MinhajAIMusicProducer.addAudioFile(recordedFile,{name:"Recorded Vocal",type:"vocal"}).catch(()=>{});$("myraMusicStatus").textContent="রেকর্ড সম্পন্ন। এখন গান তৈরি করতে পারো।";stream.getTracks().forEach(t=>t.stop());$("myraMusicStop").disabled=true;$("myraMusicRecord").disabled=false;};
      recorder.start();$("myraMusicStop").disabled=false;$("myraMusicRecord").disabled=true;$("myraMusicStatus").textContent="রেকর্ড চলছে…";
    }catch(e){$("myraMusicStatus").textContent="মাইক্রোফোন চালু হয়নি: "+e.message;}
  });
  $("myraMusicStop").addEventListener("click",()=>{if(recorder&&recorder.state==="recording")recorder.stop();});
  $("myraMusicFile").addEventListener("change",async()=>{const file=$("myraMusicFile").files?.[0];if(!file)return;recordedFile=null;try{if(window.MinhajAIMusicProducer)await window.MinhajAIMusicProducer.addAudioFile(file,{name:"Original Vocal",type:"vocal"});$("myraMusicStatus").textContent="অডিও লোড হয়েছে। চাইলে লোকাল WAV মিক্স বা AI গান তৈরি করো।";}catch(e){$("myraMusicStatus").textContent="অডিও লোড হয়নি: "+e.message;}});
  $("myraMusicProduce").addEventListener("click",async()=>{
    const file=recordedFile||$("myraMusicFile").files?.[0];
    if(!file){$("myraMusicStatus").textContent="আগে অডিও ফাইল নির্বাচন বা রেকর্ড করো।";return;}
    if(!API){$("myraMusicStatus").textContent="মিউজিক সার্ভারের ঠিকানা এখনো সেট করা হয়নি।";return;}
    const body=new FormData();body.append("audio",file);body.append("style",$("myraMusicStyle").value);body.append("instruments",$("myraMusicInstruments").value);body.append("mode",$("myraMusicMode").value);
    const btn=$("myraMusicProduce");btn.disabled=true;$("myraMusicStatus").textContent="অডিও পাঠানো হচ্ছে… AI ইঞ্জিন গান তৈরি করলে এখানে ফলাফল আসবে।";
    try{
      const response=await fetch(API.replace(/\/$/,"")+"/api/music/produce",{method:"POST",body});
      const contentType=response.headers.get("content-type")||"";
      if(!response.ok || contentType.includes("application/json")){
        const data=await response.json().catch(()=>({}));
        if(response.status===202 && data.pending){$("myraMusicStatus").textContent=readableMessage(data.message||"গান তৈরির কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করো।");return;}
        throw new Error(readableMessage(data.error||data.message||data.detail||("সার্ভার উত্তর দেয়নি ("+response.status+")")));
      }
      const blob=await response.blob();if(!blob.type.startsWith("audio/"))throw new Error("সার্ভার অডিও ফেরত দেয়নি।");
      if(activeUrl)URL.revokeObjectURL(activeUrl);activeUrl=URL.createObjectURL(blob);
      $("myraMusicPlayer").src=activeUrl;$("myraMusicPlayer").hidden=false;
      $("myraMusicDownload").innerHTML='<a download="myra-finished-song.mp3" href="'+activeUrl+'">⬇ সম্পূর্ণ গান ডাউনলোড</a>';
      $("myraMusicStatus").textContent="গান তৈরি হয়েছে। প্লে করে শুনো!";
    }catch(e){$("myraMusicStatus").textContent="গান তৈরি হয়নি: "+readableMessage(e&&e.message||e);}
    finally{btn.disabled=false;}
  });
  $("myraMusicLocalMix").addEventListener("click",async()=>{
    const engine=window.MinhajAIMusicProducer;
    if(!engine){$("myraMusicStatus").textContent="লোকাল অডিও এডিটর লোড হয়নি।";return;}
    try{const blob=await engine.exportWav();engine.downloadBlob(blob,"myra-local-mix.wav");$("myraMusicStatus").textContent="লোকাল WAV মিক্স ডাউনলোড শুরু হয়েছে।";}
    catch(e){$("myraMusicStatus").textContent=e.message;}
  });
  window.MyraMusicStudio={open:()=>panel.hidden=false,close:()=>panel.hidden=true};
})();
