(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const clock = $("clock"), wifi = $("wifiIcon"), batteryValue = $("batteryValue"), batteryFill = $("batteryFill");
  const stage = document.querySelector(".core-stage"), waveform = $("voiceAnimation");
  function tick(){ const now=new Date(); if(clock) clock.textContent=now.toLocaleTimeString("en-GB",{hour12:false}); const date=$("dateDisplay"); if(date) date.textContent=now.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase(); }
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

  const leftEq=document.querySelector(".side-eq-left"), rightEq=document.querySelector(".side-eq-right");
  const observer = new MutationObserver(()=>{
    const speaking=waveform?.classList.contains("active");
    stage?.classList.toggle("speaking",!!speaking);
    leftEq?.classList.toggle("active",!!speaking); rightEq?.classList.toggle("active",!!speaking);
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
      aiCore.setAttribute("aria-label",commandPowerOn?"Turn MINHAJ voice command off":"Turn MINHAJ voice command on");
      aiCore.title=commandPowerOn?"VOICE COMMAND ON — tap to turn off":"VOICE COMMAND OFF — tap to turn on";
    }
    if($("mainStatus"))$("mainStatus").textContent=commandPowerOn?"MINHAJ COMMAND ON — BOSS, বলুন":"SYSTEM READY — BOSS, আপনার কমান্ড দিন";
    if($("voiceState")&&!waveform?.classList.contains("active"))$("voiceState").textContent=commandPowerOn?"LISTENING MODE ON":"STANDBY";
  }
  aiCore?.addEventListener("click",async()=>{
    if(commandPowerOn){
      commandPowerOn=false;
      window.MinhajAIMain?.stopListening?.();
      paintCommandState();
      return;
    }
    const ok=await window.MinhajAIMain?.startListening?.();
    if(ok){commandPowerOn=true;paintCommandState();}
    else if($("mainStatus"))$("mainStatus").textContent="মাইক্রোফোন অনুমতি দিন, তারপর আবার টাচ করুন";
  });
  window.addEventListener("minhaj-voice-listening-error",()=>{
    if(commandPowerOn){commandPowerOn=false;paintCommandState();}
  });

  const dialog=$("settingsDialog"), toggle=$("memoryToggle");
  // MINHAJ AI is the only supported assistant voice; no character switch is exposed.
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


  const chatPanel=$("chatMediaPanel"), chatToggle=$("chatPanelToggle");
  const setChatOpen=open=>{if(chatPanel)chatPanel.hidden=!open;if(chatToggle)chatToggle.setAttribute("aria-expanded",String(open));};
  chatToggle?.addEventListener("click",()=>setChatOpen(!!chatPanel?.hidden));
  $("chatPanelClose")?.addEventListener("click",()=>setChatOpen(false));
  $("sendChatButton")?.addEventListener("click",()=>window.MinhajAIMain?.sendMessage?.());
  const consoleLog=$("liveConsole"), replyNode=$("reply");
  let consoleQueue=Promise.resolve();
  function typeConsoleLine(prefix,message){
    if(!consoleLog)return;
    const line="["+new Date().toLocaleTimeString("en-GB")+"] "+prefix+" "+String(message||"");
    consoleQueue=consoleQueue.then(async()=>{consoleLog.textContent+=(consoleLog.textContent?"\n":"");for(let i=0;i<line.length;i+=2){consoleLog.textContent+=line.slice(i,i+2);consoleLog.scrollTop=consoleLog.scrollHeight;await new Promise(resolve=>setTimeout(resolve,13));}const lines=consoleLog.textContent.split("\n");if(lines.length>8)consoleLog.textContent=lines.slice(-8).join("\n");});
  }
  if(replyNode)new MutationObserver(()=>{const value=replyNode.textContent.trim();if(value)typeConsoleLine("MINHAJ AI >",value);}).observe(replyNode,{childList:true,characterData:true,subtree:true});
  $("aiCore")?.addEventListener("click",()=>{if($("consoleState"))$("consoleState").textContent="VOICE CORE ACTIVE";typeConsoleLine("CORE >", "Central voice control toggled");});

  const phoneState=$("phoneMicState"),phoneUrl=$("phoneMicUrl"),phoneConnect=$("phoneMicConnect"),phoneDisconnect=$("phoneMicDisconnect"),phoneCopy=$("phoneMicCopy");
  function paintPhoneMic(connected){if(phoneState){phoneState.textContent=connected?"WAITING FOR PHONE":"DISCONNECTED";phoneState.style.color=connected?"#54ffc2":"#ffcf70";}if(phoneConnect)phoneConnect.disabled=connected;if(phoneDisconnect)phoneDisconnect.disabled=!connected;if(phoneCopy)phoneCopy.disabled=!connected;}
  phoneConnect?.addEventListener("click",async()=>{if(phoneState)phoneState.textContent="STARTING…";phoneConnect.disabled=true;try{const result=await window.MyraDesktop?.startPhoneMic?.();if(!result?.url)throw new Error("Phone microphone server চালু হয়নি।");if(phoneUrl)phoneUrl.value=result.url;paintPhoneMic(true);if(phoneState)phoneState.textContent="SERVER READY";if($("phoneMicHelp"))$("phoneMicHelp").textContent="ফোনে একই Hotspot-এ যুক্ত থেকে Chrome খুলে উপরের লিংকটি দিন। Certificate warning এলে Advanced → Proceed করুন; তারপর Start Microphone চাপুন।";}catch(error){paintPhoneMic(false);if(phoneState)phoneState.textContent="ERROR";if($("phoneMicHelp"))$("phoneMicHelp").textContent=error.message||"সংযোগ চালু হয়নি।";}});
  phoneDisconnect?.addEventListener("click",async()=>{try{await window.MyraDesktop?.stopPhoneMic?.();}catch{}if(phoneUrl)phoneUrl.value="";paintPhoneMic(false);if(phoneState)phoneState.textContent="DISCONNECTED";});
  phoneCopy?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(phoneUrl?.value||"");if($("phoneMicHelp"))$("phoneMicHelp").textContent="লিংক কপি হয়েছে। ফোনের Chrome-এ খুলুন।";}catch{phoneUrl?.select();if($("phoneMicHelp"))$("phoneMicHelp").textContent="লিংকটি নির্বাচন করে কপি করুন।";}});
  const phoneQrDialog=$("phoneMicQrDialog"),phoneQrButton=$("phoneMicQrBtn"),phoneQrImage=$("phoneMicQrImage"),phoneQrState=$("phoneMicQrState"),phoneQrUrl=$("phoneMicQrUrl"),phoneQrCopy=$("phoneMicQrCopy");
  phoneQrButton?.addEventListener("click",async()=>{
    phoneQrDialog?.showModal();
    if(phoneQrState)phoneQrState.textContent="HOTSPOT CONNECTION CHECKING…";
    try{
      const result=await window.MyraDesktop?.startPhoneMic?.();
      if(!result?.url)throw new Error("Phone microphone server চালু হয়নি।");
      const qr=await window.MyraDesktop?.createPhoneMicQr?.(result.url);
      if(!qr)throw new Error("QR কোড তৈরি করা যায়নি।");
      if(phoneQrImage)phoneQrImage.src=qr;
      if(phoneQrUrl)phoneQrUrl.value=result.url;
      if(phoneQrCopy)phoneQrCopy.disabled=false;
      if(phoneQrState)phoneQrState.textContent="SCAN QR • ALLOW MICROPHONE";
      paintPhoneMic(true);
      if(phoneUrl)phoneUrl.value=result.url;
      if($("phoneMicHelp"))$("phoneMicHelp").textContent="QR স্ক্যান করে ফোনে Chrome খুলুন, Certificate warning এলে Advanced → Proceed করুন এবং Start Microphone চাপুন।";
    }catch(error){if(phoneQrState)phoneQrState.textContent=error.message||"QR CONNECTION ERROR";}
  });
  $("phoneMicQrClose")?.addEventListener("click",()=>phoneQrDialog?.close());
  $("phoneMicQrCopy")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(phoneQrUrl?.value||"");if(phoneQrState)phoneQrState.textContent="LINK COPIED";}catch{phoneQrUrl?.select();}});
  $("phoneMicQrStop")?.addEventListener("click",async()=>{try{await window.MyraDesktop?.stopPhoneMic?.();}catch{}if(phoneQrImage)phoneQrImage.removeAttribute("src");if(phoneQrUrl)phoneQrUrl.value="";if(phoneQrCopy)phoneQrCopy.disabled=true;paintPhoneMic(false);if(phoneQrState)phoneQrState.textContent="DISCONNECTED";phoneQrDialog?.close();});
  window.MyraDesktop?.onPhoneTranscript?.(text=>{const input=$("userInput");if(input){input.value=String(text||"");input.dispatchEvent(new Event("input",{bubbles:true}));$("sendChatButton")?.click();}else if($("mainStatus"))$("mainStatus").textContent="PHONE: "+text;});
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
})();