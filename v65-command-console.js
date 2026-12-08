/* MINHAJ AI V6.5 visual console. All original feature modules and DOM remain intact. */
(() => {
  "use strict";
  if (document.getElementById("v65Console")) return;
  const shell=document.createElement("section");
  shell.id="v65Console";shell.className="v65-shell";shell.hidden=true;
  shell.innerHTML=`
    <header class="v65-top">
      <div class="v65-brand">M.I.N.H.A.J V6.5<small>UNIVERSAL COGNITIVE OS & CORE ACCELERATOR</small></div>
      <div class="v65-session">LOCAL SESSION · <b>READY</b></div>
      <button class="v65-exit" id="v65Exit" type="button">EXIT ↗</button>
    </header>
    <main class="v65-grid">
      <section class="v65-panel"><div class="v65-panel-head"><span>PROGRAMMING CONSOLE</span><em>LIVE</em></div>
        <pre class="v65-code" id="v65Code">import core.system
from minhaj import assistant

class MINHAJ:
    def initialize(self):
        self.core = "ACTIVE"
        self.memory = "LOCAL"
        self.voice = "MYRA"
        self.security = "ENABLED"

    def listen(self, command):
        return self.assistant.process(command)

<span class="dim"># Existing features stay connected</span>
<span class="dim"># Awaiting BOSS command...</span></pre>
      </section>
      <section class="v65-panel v65-center">
        <div class="v65-title">M.I.N.H.A.J V6.5</div><div class="v65-subtitle">UNIVERSAL COGNITIVE OS & CORE ACCELERATOR</div>
        <div class="v65-reactor" aria-label="Animated MINHAJ AI core"><i class="v65-ring"></i><i class="v65-ring r2"></i><i class="v65-ring r3"></i><div class="v65-core"></div></div>
        <div class="v65-readouts"><div>CORE ENGINE<b>OPERATIONAL</b>MEMORY BANK · LOCAL</div><div style="text-align:right">VOICE MODULE<b>MYRA · FEMALE</b>SESSION · ACTIVE</div></div>
        <div class="v65-progress"><i></i></div>
      </section>
      <section class="v65-panel"><div class="v65-panel-head"><span>SECURE SYSTEM CONSOLE</span><em>LOCAL</em></div>
        <div class="v65-server"><div>CORE LINK : <strong>CONNECTED</strong></div><div>MEMORY : <strong>LOCAL STORAGE</strong></div><div>VOICE : <strong>MYRA</strong></div><div>NETWORK : <strong id="v65Network">CHECKING</strong></div><div class="v65-access">LOCAL INTERFACE READY</div><div>COMMAND CHANNEL</div><div id="v65CommandStatus">Waiting for your command...</div></div>
        <div class="v65-console-actions"><button id="v65Voice" type="button">VOICE COMMAND</button><button id="v65Settings" type="button">SYSTEM SETTINGS</button><button id="v65Features" type="button">FEATURE LAB</button></div>
      </section>
    </main>
    <footer class="v65-bottom"><nav class="v65-tabs" aria-label="Console shortcuts">
      <button type="button" data-v65-action="programming">⚒ PROGRAMMING CONSOLE</button>
      <button type="button" data-v65-action="coding">▣ CODING CONSOLE</button>
      <button type="button" data-v65-action="tasks">◈ TASK CONSOLE</button>
    </nav><div class="v65-power">▰ POWER &nbsp; · &nbsp; SYSTEM ONLINE</div></footer>`;
  document.body.appendChild(shell);
  const original=document.querySelector(".app");
  function enter(){document.body.classList.add("v65-mode");shell.hidden=false;const net=document.getElementById("v65Network");if(net)net.textContent=navigator.onLine?"ONLINE":"OFFLINE";}
  function exit(){shell.hidden=true;document.body.classList.remove("v65-mode");}
  document.getElementById("v65Exit").addEventListener("click",exit);
  document.getElementById("v65Voice").addEventListener("click",()=>document.getElementById("voiceCommandBtn")?.click());
  document.getElementById("v65Settings").addEventListener("click",()=>document.getElementById("settingsBtn")?.click());
  document.getElementById("v65Features").addEventListener("click",()=>document.getElementById("featureLabDialog")?.showModal());
  shell.querySelectorAll("[data-v65-action]").forEach(btn=>btn.addEventListener("click",()=>{
    const action=btn.dataset.v65Action;
    if(action==="coding") document.getElementById("featureLabDialog")?.showModal();
    else if(action==="tasks"){exit();document.getElementById("userInput")?.focus();}
    else {const status=document.getElementById("v65CommandStatus");if(status)status.textContent="Programming console ready — use COMMANDER BOX for commands.";}
  }));
  window.addEventListener("online",()=>{const n=document.getElementById("v65Network");if(n)n.textContent="ONLINE";});
  window.addEventListener("offline",()=>{const n=document.getElementById("v65Network");if(n)n.textContent="OFFLINE";});
  // New console is the landing screen; EXIT returns to the unchanged original dashboard.
  enter();
})();
