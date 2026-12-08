/* MINHAJ AI V6.5 reference-matched dashboard. Original feature modules remain loaded. */
(() => {
  "use strict";
  if (document.getElementById("v65Console")) return;
  const shell=document.createElement("section");
  shell.id="v65Console";shell.className="v65-shell";
  shell.innerHTML=`
    <header class="v65-top">
      <div class="v65-top-left"><span class="v65-code-mark">&lt;/&gt;</span><b>Programming Console</b></div>
      <div class="v65-session">SERVER : LOCAL &nbsp; | &nbsp; <b>ACCESS GRANTED</b></div>
    </header>
    <main class="v65-grid">
      <section class="v65-panel v65-code-panel">
        <div class="v65-panel-head"><span>PROGRAMMING CONSOLE</span><em>EDITABLE</em></div>
        <textarea class="v65-code-editor" id="v65CodeEditor" spellcheck="false" aria-label="Code editor">import core.system
from minhaj import assistant

class MinhajAI:
    def initialize(self):
        self.name = "MINHAJ AI"
        self.version = "V6.5"
        self.developer = "Minhaj Ahmed"
        self.status = "ONLINE"

    def command(self, text):
        return assistant.process(text)

# Write code or describe a new feature here...
</textarea>
        <div class="v65-code-tools"><span id="v65EditorStatus">READY TO EDIT</span><div class="v65-code-actions"><button id="v65TextButton" type="button" aria-pressed="false">TEXT</button><button id="v65SaveCode" type="button">SAVE CODE</button><button id="v65AddFeature" type="button">ADD FEATURE</button></div></div>
      </section>
      <section class="v65-center-panel">
        <div class="v65-title">MINHAJ AI V6.5</div><div class="v65-subtitle">ARTIFICIAL INTELLIGENCE ASSISTANT</div>
        <div class="v65-reactor" id="v65Reactor" aria-label="Animated MINHAJ AI core"><i class="v65-ring"></i><i class="v65-ring r2"></i><i class="v65-ring r3"></i><i class="v65-ring r4"></i><div class="v65-brain">✧</div></div>
        <div class="v65-center-name">MINHAJ AI <small>Always Here...</small><i>For You ♡</i></div>
        <form class="v65-command-form" id="v65CommandForm"><label for="v65CommandInput">CONSOLE</label><div><input id="v65CommandInput" autocomplete="off" placeholder="Say something or type a command..."><button type="submit" aria-label="Send command">➤</button></div><small id="v65CommandStatus">System Ready! Say Something...</small></form>
      </section>
      <section class="v65-right-column">
        <section class="v65-panel"><div class="v65-panel-head"><span>SYSTEM INFO</span><em>LIVE</em></div><div class="v65-server"><div>CPU <strong>—</strong></div><div>RAM <strong>—</strong></div><div>TEMP <strong>N/A</strong></div><div>UPTIME <strong id="v65Uptime">00:00:00</strong></div></div></section>
        <section class="v65-panel"><div class="v65-panel-head"><span>ACTIVITY LOG</span><em>● LIVE</em></div><div class="v65-server v65-log" id="v65Activity"><div>[INFO] System Ready</div><div>[INFO] AI Online</div><div>[INFO] Awaiting Input...</div></div></section>
        <div class="v65-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="v65-globe" aria-hidden="true">🌐</div>
      </section>
    </main>
    <footer class="v65-bottom">
      <button id="v65Settings" type="button">⚙ <span>SETTINGS</span></button>
      <div class="v65-battery">▰ <b id="v65Battery">--%</b></div>
      <div class="v65-network"><i></i><span id="v65Network">NETWORK</span></div>
      <button id="v65Mic" type="button" aria-pressed="false">🎙 <span>MICROPHONE</span></button>
      <div class="v65-clock">◷ <b id="v65Clock">--:--:--</b></div>
    </footer>`;
  document.body.appendChild(shell);
  // Keep the original dashboard in the DOM as a hidden compatibility layer.
  // Existing chat, voice, settings, memory, team and feature modules still depend on its elements.
  // The V6.5 stylesheet hides only its visual layout; never move or delete these controls.
  document.body.classList.add("v65-mode");
  const $=id=>document.getElementById(id);
  const log=(message)=>{const el=$("v65Activity");if(!el)return;const row=document.createElement("div");row.textContent="[INFO] "+message;el.appendChild(row);while(el.children.length>7)el.firstElementChild.remove();};
  const updateClock=()=>{$("v65Clock").textContent=new Date().toLocaleTimeString("en-GB");};
  updateClock();setInterval(updateClock,1000);
  const started=Date.now();setInterval(()=>{$("v65Uptime").textContent=new Date(Date.now()-started).toISOString().slice(11,19);},1000);
  if(navigator.getBattery){navigator.getBattery().then(b=>{const paint=()=>{$("v65Battery").textContent=Math.round(b.level*100)+"%";};paint();b.addEventListener("levelchange",paint);}).catch(()=>{});}
  $("v65Network").textContent=navigator.onLine?"ONLINE":"OFFLINE";
  addEventListener("online",()=>{$("v65Network").textContent="ONLINE";log("Network connected");});
  addEventListener("offline",()=>{$("v65Network").textContent="OFFLINE";log("Network disconnected");});
  $("v65Settings").addEventListener("click",()=>{$("settingsDialog")?.showModal();});
  $("v65Mic").addEventListener("click",()=>{$("hudMicBtn")?.click();});
  const syncMic=()=>{const active=$("hudMicBtn")?.classList.contains("is-on");const speaking=$("hudMicBtn")?.classList.contains("is-speaking");$("v65Mic").classList.toggle("is-on",!!active);$("v65Mic").classList.toggle("is-speaking",!!speaking);$("v65Mic").setAttribute("aria-pressed",String(!!active));$("v65Reactor").classList.toggle("speaking",!!speaking);};
  const micObserver=new MutationObserver(syncMic);if($("hudMicBtn"))micObserver.observe($("hudMicBtn"),{attributes:true,attributeFilter:["class"]});syncMic();
  $("v65CommandForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const value=$("v65CommandInput").value.trim();
    if(!value)return;
    const legacyInput=$("userInput"),legacyForm=$("minhajCommandForm");
    if(legacyInput&&legacyForm){
      legacyInput.value=value;
      $("v65CommandStatus").textContent="Command sent";
      log("Command routed");
      // Reuse ULTRON's existing dispatcher so every visible command reaches
      // YouTube, device actions, feature tools, and the AI fallback consistently.
      legacyForm.requestSubmit();
      return;
    }
    if(window.MinhajAIMain?.answerUser){
      $("v65CommandStatus").textContent="Command sent";
      try{await window.MinhajAIMain.answerUser(value);}
      catch(error){$("v65CommandStatus").textContent=error?.message||"Command failed";log("Command failed");}
    }else{
      $("v65CommandStatus").textContent="Chat engine is not ready";
      log("Chat engine unavailable");
    }
  });
  const editor=$("v65CodeEditor");
  const savedCode=localStorage.getItem("minhaj-v65-code-draft");
  if(savedCode!==null)editor.value=savedCode;
  let textMode=false;
  $("v65TextButton").addEventListener("click",()=>{
    textMode=!textMode;
    editor.dataset.mode=textMode?"text":"code";
    editor.placeholder=textMode?"এখানে সাধারণ ভাষায় ফিচারের বর্ণনা লিখুন…":"এখানে কোড লিখুন…";
    $("v65TextButton").setAttribute("aria-pressed",String(textMode));
    $("v65TextButton").classList.toggle("active",textMode);
    $("v65EditorStatus").textContent=textMode?"TEXT MODE — FEATURE DESCRIPTION":"CODE MODE — EDITOR";
    log(textMode?"Text mode enabled":"Code mode enabled");
    editor.focus();
  });
  $("v65SaveCode").addEventListener("click",()=>{
    try{localStorage.setItem("minhaj-v65-code-draft",editor.value);$("v65EditorStatus").textContent="SAVED ON THIS DEVICE";log("Code draft saved locally");}
    catch(_){$("v65EditorStatus").textContent="SAVE FAILED — STORAGE FULL";}
  });
  $("v65AddFeature").addEventListener("click",async()=>{
    const request=editor.value.trim();
    if(!request){$("v65EditorStatus").textContent="WRITE CODE OR FEATURE DETAILS FIRST";return;}
    if(!window.MinhajFeatureCoder?.propose){$("v65EditorStatus").textContent="FEATURE CODER API NOT CONFIGURED";log("Feature coder unavailable");return;}
    const button=$("v65AddFeature");button.disabled=true;$("v65EditorStatus").textContent="PREPARING FEATURE PROPOSAL…";
    try{
      const result=await window.MinhajFeatureCoder.propose(request);
      $("v65EditorStatus").textContent="PROPOSAL READY — #"+result.id;
      log("Feature proposal prepared: "+result.id);
      const lab=$("featureLabDialog");
      if(lab){lab.showModal();const idea=$("featureAppIdea");if(idea)idea.value=request.slice(0,500);const name=$("featureAppName");if(name&&!name.value)name.value="MINHAJ AI";const status=$("featureLabStatus");if(status)status.textContent=result.summary+" — BOSS-এর review ও approval বাকি।";}
    }catch(error){$("v65EditorStatus").textContent=error.message||"FEATURE PROPOSAL FAILED";log("Feature proposal failed");}
    finally{button.disabled=false;}
  });
  editor.addEventListener("input",()=>{$("v65EditorStatus").textContent="UNSAVED EDITS";});
  log("Legacy dashboard removed; V6.5 console active");
})();