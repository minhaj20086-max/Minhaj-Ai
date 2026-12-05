/* MINHAJ AI Music Studio: local voice + instrumental mixer and WAV export. */
(() => {
  const $ = id => document.getElementById(id);
  let voiceBuffer = null, musicBuffer = null, micStream = null, recorder = null, chunks = [];
  let voiceBlob = null;
  const status = message => { const el=$("musicEditorStatus"); if(el) el.textContent=message; };
  async function decode(file) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    try { return await ctx.decodeAudioData(await file.arrayBuffer()); }
    finally { await ctx.close(); }
  }
  function wavBlob(buffer) {
    const channels=buffer.numberOfChannels, rate=buffer.sampleRate, frames=buffer.length;
    const bytes=new ArrayBuffer(44+frames*channels*2), view=new DataView(bytes);
    const write=(offset,str)=>{ for(let i=0;i<str.length;i++) view.setUint8(offset+i,str.charCodeAt(i)); };
    write(0,"RIFF"); view.setUint32(4,36+frames*channels*2,true); write(8,"WAVE"); write(12,"fmt ");
    view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,channels,true);
    view.setUint32(24,rate,true); view.setUint32(28,rate*channels*2,true); view.setUint16(32,channels*2,true); view.setUint16(34,16,true);
    write(36,"data"); view.setUint32(40,frames*channels*2,true);
    let offset=44;
    for(let i=0;i<frames;i++) for(let c=0;c<channels;c++) {
      const sample=Math.max(-1,Math.min(1,buffer.getChannelData(c)[i]));
      view.setInt16(offset,sample<0?sample*32768:sample*32767,true); offset+=2;
    }
    return new Blob([bytes],{type:"audio/wav"});
  }
  async function loadFile(input, kind) {
    const file=input.files && input.files[0]; if(!file) return;
    try {
      const buffer=await decode(file);
      if(kind==="voice") voiceBuffer=buffer; else musicBuffer=buffer;
      const audio=$(kind==="voice"?"musicVoicePreview":"musicBackingPreview");
      if(audio) audio.src=URL.createObjectURL(file);
      status((kind==="voice"?"ভয়েস":"ব্যাকগ্রাউন্ড মিউজিক")+" লোড হয়েছে।");
    } catch(e) { status("অডিও ফাইল পড়া যায়নি: "+e.message); }
  }
  async function startRecording() {
    try {
      micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      chunks=[];
      const mime=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported(t));
      recorder=new MediaRecorder(micStream,mime?{mimeType:mime}:{});
      recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      recorder.onstop=async()=>{
        voiceBlob=new Blob(chunks,{type:recorder.mimeType||"audio/webm"});
        try { voiceBuffer=await decode(voiceBlob); $("musicVoicePreview").src=URL.createObjectURL(voiceBlob); status("ভয়েস রেকর্ড হয়েছে। এখন মিউজিক যোগ করে Mix & Export চাপো."); }
        catch(e){status("রেকর্ডিং লোড করা যায়নি: "+e.message);}
        micStream.getTracks().forEach(t=>t.stop()); micStream=null;
      };
      recorder.start(); $("musicRecordButton").disabled=true; $("musicStopButton").disabled=false; status("রেকর্ডিং চলছে… গান গাও।");
    } catch(e) { status("মাইক্রোফোন চালু হয়নি: "+e.message); }
  }
  function stopRecording(){ if(recorder && recorder.state!=="inactive") recorder.stop(); $("musicRecordButton").disabled=false; $("musicStopButton").disabled=true; }
  async function exportMix(){
    if(!voiceBuffer){status("আগে নিজের ভয়েস রেকর্ড বা আপলোড করো।");return;}
    if(!musicBuffer){status("ব্যাকগ্রাউন্ড মিউজিক আপলোড করো।");return;}
    const rate=44100, duration=Math.max(voiceBuffer.duration,musicBuffer.duration), frames=Math.ceil(duration*rate);
    if(frames>rate*600){status("১০ মিনিটের বেশি অডিও এক্সপোর্টের জন্য ছোট অংশে ভাগ করো।");return;}
    try {
      status("অডিও মিক্স হচ্ছে…");
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      const ctx=new Offline(2,frames,rate);
      const voice=ctx.createBufferSource(), music=ctx.createBufferSource();
      voice.buffer=voiceBuffer; music.buffer=musicBuffer; music.loop=musicBuffer.duration<duration;
      const vg=ctx.createGain(), mg=ctx.createGain(), comp=ctx.createDynamicsCompressor();
      vg.gain.value=Number($("musicVoiceVolume").value)/100;
      mg.gain.value=Number($("musicBackingVolume").value)/100;
      const fade=Number($("musicFadeSeconds").value)||0;
      if(fade>0){mg.gain.setValueAtTime(0,0);mg.gain.linearRampToValueAtTime(Number($("musicBackingVolume").value)/100,Math.min(fade,duration/2));mg.gain.setValueAtTime(Number($("musicBackingVolume").value)/100,Math.max(0,duration-fade));mg.gain.linearRampToValueAtTime(0,duration);}
      voice.connect(vg); vg.connect(comp); music.connect(mg); mg.connect(comp); comp.connect(ctx.destination);
      voice.start(0); music.start(0);
      const rendered=await ctx.startRendering(), blob=wavBlob(rendered), url=URL.createObjectURL(blob);
      const link=$("musicDownloadLink"); link.href=url; link.download="minhaj-ai-mixed-song.wav"; link.hidden=false;
      $("musicMixedPreview").src=url; status("মিক্স সম্পন্ন! WAV ফাইল ডাউনলোড করতে নিচের লিংকে চাপো।");\n      window.minhajDesktop?.notify?.({title:"MINHAJ AI · Music Studio",body:"তোমার গান মিক্স হয়েছে। WAV ফাইল ডাউনলোডের জন্য প্রস্তুত।"});
    } catch(e){status("মিক্স করা যায়নি: "+e.message);}
  }
  document.addEventListener("DOMContentLoaded",()=>{
    $("musicVoiceFile")?.addEventListener("change",e=>loadFile(e.target,"voice"));
    $("musicBackingFile")?.addEventListener("change",e=>loadFile(e.target,"music"));
    $("musicRecordButton")?.addEventListener("click",startRecording);
    $("musicStopButton")?.addEventListener("click",stopRecording);
    $("musicMixExport")?.addEventListener("click",exportMix);
  });
})();