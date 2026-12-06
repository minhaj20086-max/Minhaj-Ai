(() => {
 "use strict";
 const $=id=>document.getElementById(id);
 const clock=$("clock");
 function tick(){if(clock)clock.textContent=new Date().toLocaleTimeString("en-GB",{hour12:false});}
 tick();setInterval(tick,1000);
 const reply=$("reply"),history=$("chatHistory"),status=$("status"),wave=$("voiceAnimation");
 window.addMessage=(message,role="assistant")=>{
  if(role==="assistant"&&reply)reply.textContent=String(message);
  if(history){const item=document.createElement("div");item.className="chat-item";const who=document.createElement("strong");who.textContent=role==="user"?"USER COMMAND":"J.A.R.V.I.S RESPONSE";const body=document.createElement("span");body.textContent=String(message);item.append(who,body);history.append(item);history.scrollTop=history.scrollHeight;}
 };
 $("sendBtn")?.addEventListener("click",()=>window.MinhajAIMain?.sendMessage());
 $("voiceBtn")?.addEventListener("click",()=>{const ok=window.MinhajAIMain?.startListening();if(ok){$("voiceState").textContent="LISTENING";wave?.classList.add("active");}});
 $("myraAvatar")?.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();window.MinhajAIMain?.startListening();}});
 document.querySelectorAll("[data-command]").forEach(btn=>btn.addEventListener("click",()=>{const input=$("userInput");if(input){input.value=btn.dataset.command;window.MinhajAIMain?.sendMessage();}}));
 $("settingsBtn")?.addEventListener("click",()=>{const enabled=window.MyraMemory?.isEnabled?.();if(enabled){window.MyraMemory.disable();status.textContent="LOCAL MEMORY DISABLED";}else{window.MyraMemory?.enable?.();status.textContent="LOCAL MEMORY ENABLED";}});
 setInterval(()=>{const cpu=12+Math.floor(Math.random()*28),mem=38+Math.floor(Math.random()*12);$("cpuValue").textContent=cpu+"%";$("cpuMeter").style.width=cpu+"%";$("memValue").textContent=mem+"%";$("memMeter").style.width=mem+"%";},4000);
 window.addEventListener("load",()=>{if(status)status.textContent="SYSTEM READY — AWAITING COMMAND";});
})();