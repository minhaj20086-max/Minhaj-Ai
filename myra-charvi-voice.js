/* MYRA Charvi Bengali female voice — experimental browser ONNX adapter.
 * The official Mithi Tiny browser worker runs on-device; first use downloads
 * its runtime/model assets. The existing online voice chain remains untouched
 * unless BOSS explicitly enables Charvi in MYRA Settings.
 */
(() => {
  "use strict";
  const WORKER_URL = "https://oomni-mithi-tiny-demo.static.hf.space/worker.mjs";
  const ASSET_BASE = "https://oomni-mithi-tiny-demo.static.hf.space/";
  let worker = null;
  let workerReady = false;
  let workerStarting = null;
  let sequence = 0;
  const pending = new Map();
  let currentAudio = null;
  let currentUrl = null;
  let volume = 0.8;

  function setStatus(message) {
    window.dispatchEvent(new CustomEvent("minhaj-assistant-status", {detail:{message}}));
  }
  function stop() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.removeAttribute("src");
      currentAudio.load?.();
      currentAudio = null;
    }
    if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
    for (const [id, task] of pending) {
      task.reject(new Error("Charvi playback stopped"));
      pending.delete(id);
    }
    document.getElementById("voiceAnimation")?.classList.remove("active");
  }
  function startWorker() {
    if (workerReady) return Promise.resolve(true);
    if (workerStarting) return workerStarting;
    workerStarting = new Promise((resolve, reject) => {
      let settled = false;
      try {
        worker = new Worker(WORKER_URL, {type:"module", name:"MYRA-Charvi-TTS"});
        const initTimer = setTimeout(() => {
          if (!settled) { settled = true; reject(new Error("Charvi model initialization timed out")); }
        }, 120000);
        worker.onmessage = event => {
          const message = event.data || {};
          if (message.type === "ready" || message.type === "initialized") {
            workerReady = true;
            if (!settled) { settled = true; clearTimeout(initTimer); resolve(true); }
            return;
          }
          const task = pending.get(message.id);
          if (!task) return;
          if (message.type === "chunk") {
            const data = message.audio instanceof Float32Array ? message.audio : new Float32Array(message.audio || []);
            task.parts.push(data);
            task.samples += data.length;
          } else if (message.type === "done") {
            pending.delete(message.id);
            task.resolve({parts:task.parts,samples:task.samples,stats:message.stats});
          } else if (message.type === "error") {
            pending.delete(message.id);
            task.reject(new Error(message.message || "Charvi synthesis failed"));
          }
        };
        worker.onerror = event => {
          const error = new Error(event.message || "Charvi worker could not load");
          if (!settled) { settled = true; clearTimeout(initTimer); reject(error); }
          for (const task of pending.values()) task.reject(error);
          pending.clear();
        };
        worker.postMessage({type:"init",base:ASSET_BASE,threads:2,frontend:true});
        // Some worker builds do not emit a ready event; the first synth request
        // is accepted by the official demo protocol immediately after init.
        setTimeout(() => {
          if (!settled && worker) { settled = true; workerReady = true; clearTimeout(initTimer); resolve(true); }
        }, 1800);
      } catch (error) { reject(error); }
    }).finally(() => { workerStarting = null; });
    return workerStarting;
  }
  function toWav(parts, samples) {
    const pcm = new Float32Array(samples);
    let offset = 0;
    for (const part of parts) { pcm.set(part, offset); offset += part.length; }
    const buffer = new ArrayBuffer(44 + pcm.length * 2);
    const view = new DataView(buffer);
    const write = (at, value) => { for (let i=0;i<value.length;i++) view.setUint8(at+i,value.charCodeAt(i)); };
    write(0,"RIFF"); view.setUint32(4,36+pcm.length*2,true); write(8,"WAVE"); write(12,"fmt ");
    view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
    view.setUint32(24,24000,true); view.setUint32(28,48000,true); view.setUint16(32,2,true);
    view.setUint16(34,16,true); write(36,"data"); view.setUint32(40,pcm.length*2,true);
    for(let i=0;i<pcm.length;i++){const sample=Math.max(-1,Math.min(1,pcm[i]));view.setInt16(44+i*2,sample<0?sample*32768:sample*32767,true);}
    return new Blob([buffer],{type:"audio/wav"});
  }
  async function speak(text) {
    const phrase=String(text||"").trim();
    if(!phrase) return false;
    try {
      setStatus("MYRA Charvi বাংলা নারী কণ্ঠের মডেল লোড হচ্ছে… প্রথমবার প্রায় ৪৫ MB ডেটা লাগতে পারে");
      await startWorker();
      stop();
      const id=++sequence;
      const result=await new Promise((resolve,reject)=>{
        pending.set(id,{resolve,reject,parts:[],samples:0});
        worker.postMessage({type:"synth",id,text:phrase,lang:"bn",voice:"charvi",opts:{},pieces:null});
        setTimeout(()=>{const task=pending.get(id);if(task){pending.delete(id);reject(new Error("Charvi synthesis timed out"));}},120000);
      });
      if(!result.samples) throw new Error("Charvi কোনো অডিও তৈরি করেনি");
      const blob=toWav(result.parts,result.samples);
      currentUrl=URL.createObjectURL(blob);
      const audio=new Audio(currentUrl);
      currentAudio=audio;
      audio.preload="auto";
      audio.volume=volume;
      audio.onplay=()=>{document.getElementById("voiceAnimation")?.classList.add("active");setStatus("MYRA Charvi বাংলা নারী কণ্ঠে কথা বলছে");};
      audio.onended=()=>{document.getElementById("voiceAnimation")?.classList.remove("active");if(currentAudio===audio){audio.removeAttribute("src");currentAudio=null;}if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl=null;}};
      audio.onerror=()=>{document.getElementById("voiceAnimation")?.classList.remove("active");};
      await audio.play();
      return true;
    } catch(error) {
      console.warn("MYRA Charvi voice unavailable:",error);
      setStatus("Charvi কণ্ঠ চালু হয়নি; আগের MYRA কণ্ঠ ব্যবহার হবে: "+String(error?.message||error));
      return false;
    }
  }
  function setVolume(value){const n=Number(value);if(Number.isFinite(n))volume=Math.max(0,Math.min(1,n));if(currentAudio)currentAudio.volume=volume;return volume;}
  window.MyraCharviVoice={speak,stop,setVolume,isReady:()=>workerReady};
})();