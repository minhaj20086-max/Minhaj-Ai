(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const clock = $("clock"), wifi = $("wifiIcon"), batteryValue = $("batteryValue"), batteryFill = $("batteryFill");
  const stage = document.querySelector(".core-stage"), waveform = $("voiceAnimation");
  function tick(){ if(clock) clock.textContent = new Date().toLocaleTimeString("en-GB",{hour12:false}); }
  tick(); setInterval(tick,1000);

  function network(){
    const online = navigator.onLine;
    if(wifi){wifi.classList.toggle("online",online);wifi.classList.toggle("offline",!online);wifi.title=online?"Online":"Offline";}
    const label=$("networkState");
    if(label){label.textContent=online?"CONNECTED":"OFFLINE";label.className=online?"good":"";}
  }
  network(); window.addEventListener("online",network); window.addEventListener("offline",network);

  async function checkBackendStatus(){
    const endpoint=String(window.MINHAJ_AI_TTS_ENDPOINT||"").replace(/\/api\/tts(?:\?.*)?$/,"/health");
    const status=$("chatConnectionStatus");
    if(!endpoint){if(status)status.textContent="Backend URL সেট করা হয়নি";return;}
    try{
      const response=await fetch(endpoint,{cache:"no-store",signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const health=await response.json();
      const networkLabel=$("networkState");
      if(networkLabel){networkLabel.textContent=health.chatConfigured?"AI READY":health.ttsConfigured?"VOICE READY":"KEY NEEDED";networkLabel.className=health.chatConfigured||health.ttsConfigured?"good":"";}
      if($("voiceState"))$("voiceState").textContent=health.ttsConfigured?"ONLINE":"KEY NEEDED";
      if(status)status.textContent=health.chatConfigured?"AI CHAT CONNECTED • VOICE "+(health.ttsConfigured?"READY":"NEEDS KEY"):health.ttsConfigured?"VOICE READY • AI CHAT NEEDS GEMINI_API_KEY":"SERVER ONLINE • API KEYS NEEDED";
    }catch(error){
      if($("networkState")){ $("networkState").textContent="BACKEND OFFLINE"; $("networkState").className=""; }
      if(status)status.textContent="AI সার্ভার এখন পাওয়া যাচ্ছে না — "+(error.message||"connection error");
    }
  }
  checkBackendStatus();
  window.addEventListener("online",checkBackendStatus);
  setInterval(checkBackendStatus,60000);


  if(navigator.getBattery){
    navigator.getBattery().then(battery=>{
      const update=()=>{
        const level=Math.round(battery.level*100);
        if(batteryValue) batteryValue.textContent=level+"%";
        if(batteryFill){batteryFill.style.width=level+"%";batteryFill.style.background=level<=20?"#ff526c":"#54ffc2";}
      };
      update(); battery.addEventListener("levelchange",update); battery.addEventListener("chargingchange",update);
    }).catch(()=>{if(batteryValue)batteryValue.textContent="N/A";});
  } else if(batteryValue) batteryValue.textContent="N/A";

  const codeLines=[
    "const MINHAJ_AI = await initializeCore();",
    "neuralNetwork.connect({ secure: true });",
    "if (boss.command) await assistant.listen();",
    "memory.loadLocalContext();",
    "voiceEngine.setLanguage('bn-BD');",
    "system.status = 'OPERATIONAL';",
    "await response.generate(command);",
    "security.encrypt(session.data);",
    "modules.forEach(module => module.start());",
    "renderNeuralInterface(core.signal);"
  ];
  let line=0, char=0, deleting=false;
  const codeText=$("codeText");
  function typeCode(){
    if(!codeText)return;
    const current=codeLines[line%codeLines.length];
    if(!deleting){
      char=Math.min(char+1,current.length);
      codeText.textContent=codeLines.slice(Math.max(0,line-4),line).join("\n")+(line>0?"\n":"")+current.slice(0,char);
      if(char>=current.length){deleting=true;setTimeout(typeCode,950);return;}
    }else{
      char=Math.max(0,char-2);
      codeText.textContent=codeLines.slice(Math.max(0,line-4),line).join("\n")+(line>0?"\n":"")+current.slice(0,char);
      if(char===0){deleting=false;line++;setTimeout(typeCode,180);return;}
    }
    setTimeout(typeCode,deleting?22:42);
  }
  typeCode();

  const observer = new MutationObserver(()=>{
    const speaking=waveform?.classList.contains("active");
    stage?.classList.toggle("speaking",!!speaking);
    if($("voiceState")) $("voiceState").textContent=speaking?"SPEAKING":"STANDBY";
    if($("responseState")) $("responseState").textContent=speaking?"VOICE ACTIVE":"READY";
  });
  if(waveform) observer.observe(waveform,{attributes:true,attributeFilter:["class"]});

  const aiCore=$("aiCore");
  let commandPowerOn=false;
  function paintCommandState(){
    stage?.classList.toggle("command-on",commandPowerOn);
    if(aiCore){
      aiCore.setAttribute("aria-pressed",String(commandPowerOn));
      aiCore.setAttribute("aria-label","Retry MINHAJ microphone permission");
      aiCore.title=commandPowerOn?"MINHAJ ALWAYS LISTENING — tap only if microphone needs permission":"MICROPHONE PERMISSION NEEDED — tap to retry";
    }
    if($("mainStatus"))$("mainStatus").textContent=commandPowerOn?"MINHAJ ACTIVE — BOSS, আমি শুনছি":"মাইক্রোফোন অনুমতি দিন, MINHAJ শুনতে প্রস্তুত";
    if($("voiceState")&&!waveform?.classList.contains("active"))$("voiceState").textContent=commandPowerOn?"LISTENING MODE ON":"MIC PERMISSION NEEDED";
  }
  async function ensureVoiceListening(){
    const ok=await window.MinhajAIMain?.startListening?.();
    commandPowerOn=!!ok;
    paintCommandState();
    if(!ok && $("mainStatus"))$("mainStatus").textContent="মাইক্রোফোন অনুমতি দিন, তারপর MINHAJ কোরে চাপ দিন";
    return !!ok;
  }
  // The core is no longer an ON/OFF switch. It only retries permission/startup.
  aiCore?.addEventListener("click",ensureVoiceListening);
  window.addEventListener("minhaj-voice-listening-error",()=>{
    commandPowerOn=false;
    paintCommandState();
  });
  window.addEventListener("load",()=>setTimeout(ensureVoiceListening,700));
  window.addEventListener("pagehide",()=>{commandPowerOn=false;});


  const dialog=$("settingsDialog"), toggle=$("memoryToggle");
  const voiceSelect=$("voiceCharacter"), voiceSaveStatus=$("voiceSaveStatus");
  const savedVoice=()=>localStorage.getItem("minhaj-ai-voice-character")||"myra";
  if(voiceSelect) voiceSelect.value=savedVoice();
  $("saveVoiceSettings")?.addEventListener("click",()=>{
    const choice=voiceSelect?.value==="minhaj"?"minhaj":"myra";
    localStorage.setItem("minhaj-ai-voice-character",choice);
    if(voiceSaveStatus) voiceSaveStatus.textContent=choice==="minhaj"?"Saved: MINHAJ male voice selected.":"Saved: MYRA female voice selected.";
    if($("mainStatus")) $("mainStatus").textContent=choice==="minhaj"?"MINHAJ VOICE SELECTED":"MYRA VOICE SELECTED";
  });
  function updateMemoryButton(){
    const enabled=!!window.MyraMemory?.isEnabled?.();
    if(toggle){toggle.textContent=enabled?"ON":"OFF";toggle.style.background=enabled?"#07513f":"#08283a";}
    const memoryStatus=$("myraMemoryStatus");
    if(memoryStatus){memoryStatus.textContent=enabled?"ON":"OFF";memoryStatus.style.color=enabled?"#54ffc2":"#ff7188";}
  }
  function updateMemberCount(){
    const youtube=window.MinhajAITeam?.agents?.length||7;
    const cartoon=window.MinhajCartoonTeam?.members?.length||6;
    const advisors=window.MinhajAITeam?.advisors?.length||2;
    const myra=1;
    const total=youtube+cartoon+advisors+myra;
    const count=$("totalMemberCount");
    if(count)count.textContent=total+" জন";
  }
  $("settingsBtn")?.addEventListener("click",()=>{updateMemoryButton();updateMemberCount();dialog?.showModal();});
  $("closeSettings")?.addEventListener("click",()=>dialog?.close());
  toggle?.addEventListener("click",()=>{
    if(window.MyraMemory?.isEnabled?.())window.MyraMemory.disable();
    else window.MyraMemory?.enable();
    updateMemoryButton();
  });

  let n=18,m=42;
  setInterval(()=>{
    n=12+Math.floor(Math.random()*28);m=36+Math.floor(Math.random()*20);
    if($("cpuValue"))$("cpuValue").textContent=n+"%";
    if($("cpuMeter"))$("cpuMeter").style.width=n+"%";
    if($("memoryValue"))$("memoryValue").textContent=m+"%";
    if($("memoryMeter"))$("memoryMeter").style.width=m+"%";
  },3500);

  window.addEventListener("load",()=>{
    if($("mainStatus"))$("mainStatus").textContent="SYSTEM READY — BOSS, YOUR COMMAND?";
  });
  
  // MINHAJ AI interface sound effects (Web Audio; no external sound files).
  let soundContext;
  let soundEnabled = true;
  function playUiTone(kind = "click") {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      soundContext ||= new AudioCtx();
      if (soundContext.state === "suspended") soundContext.resume();
      const now = soundContext.currentTime;
      const notes = kind === "success" ? [660, 880] :
        kind === "error" ? [220, 165] :
        kind === "startup" ? [440, 660, 880] :
        kind === "work" ? [520, 740] :
        kind === "complete" ? [740, 990] :
        kind === "off" ? [520, 330] : [820];
      notes.forEach((frequency, index) => {
        const oscillator = soundContext.createOscillator();
        const gain = soundContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, now + index * 0.075);
        gain.gain.setValueAtTime(0.0001, now + index * 0.075);
        gain.gain.exponentialRampToValueAtTime(kind === "click" ? 0.035 : 0.045, now + index * 0.075 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.075 + (kind === "click" ? 0.075 : 0.19));
        oscillator.connect(gain);
        gain.connect(soundContext.destination);
        oscillator.start(now + index * 0.075);
        oscillator.stop(now + index * 0.075 + (kind === "click" ? 0.08 : 0.2));
      });
    } catch (_) { /* Audio is optional; never interrupt app controls. */ }
  }
  let processingOscillators = [];
  function startProcessingSound() {
    stopProcessingSound();
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      soundContext ||= new AudioCtx();
      if (soundContext.state === "suspended") soundContext.resume();
      const oscillator = soundContext.createOscillator();
      const gain = soundContext.createGain();
      const filter = soundContext.createBiquadFilter();
      oscillator.type = "sine";
      oscillator.frequency.value = 392;
      filter.type = "lowpass";
      filter.frequency.value = 720;
      gain.gain.value = 0.0001;
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(soundContext.destination);
      oscillator.start();
      const now = soundContext.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.012, now + 0.35);
      oscillator.frequency.setTargetAtTime(440, now + 0.2, 1.1);
      processingOscillators = [{ oscillator, gain }];
    } catch (_) { processingOscillators = []; }
  }
  function stopProcessingSound() {
    for (const item of processingOscillators) {
      try {
        const now = soundContext.currentTime;
        item.gain.gain.cancelScheduledValues(now);
        item.gain.gain.setTargetAtTime(0.0001, now, 0.06);
        item.oscillator.stop(now + 0.3);
      } catch (_) {}
    }
    processingOscillators = [];
  }
  window.MinhajUISounds = {
    play: playUiTone,
    startProcessing: startProcessingSound,
    stopProcessing: stopProcessingSound,
    setEnabled(value) { soundEnabled = !!value; if (!soundEnabled) stopProcessingSound(); }
  };
  // Web Audio always routes to the operating system's current default output (normally the speakers).
  document.addEventListener("pointerdown", () => {
    if (soundContext?.state === "suspended") soundContext.resume().catch(() => {});
  }, { once: true });

  // Short click tone for interactive controls; ignore typing fields and repeated events.
  document.addEventListener("click", event => {
    const control = event.target.closest("button, a, select, input[type='checkbox'], input[type='radio'], [role='button']");
    if (!control || control.disabled) return;
    playUiTone("click");
  }, true);

  // Distinct system cues for startup, network changes and voice-command activation.
  window.addEventListener("load", () => setTimeout(() => playUiTone("startup"), 250));
  window.addEventListener("online", () => playUiTone("success"));
  window.addEventListener("offline", () => playUiTone("error"));
  aiCore?.addEventListener("click", () => {
    setTimeout(() => playUiTone(commandPowerOn ? "work" : "off"), 0);
  });
  window.addEventListener("minhaj-voice-listening-error", () => playUiTone("error"));

})();