(function(){
 if(window.MinHajComputerControl)return;
 const apps={calculator:"Calculator",notepad:"Notepad",explorer:"File Explorer",paint:"Paint"};
 const api={
  async open(name){if(!apps[name])return{ok:false,error:"Unknown app"};if(!window.minhajDesktop)return{ok:false,error:"Windows desktop app প্রয়োজন"};return window.minhajDesktop.openApp(name);},
  async mouse(action,x,y){if(!window.minhajDesktop?.mouse)return{ok:false,error:"Windows desktop app প্রয়োজন"};return window.minhajDesktop.mouse({action,x,y});},
  async key(key){if(!window.minhajDesktop?.pressKey)return{ok:false,error:"Windows desktop app প্রয়োজন"};return window.minhajDesktop.pressKey(key);},
  async type(text){if(!window.minhajDesktop?.typeText)return{ok:false,error:"Windows desktop app প্রয়োজন"};return window.minhajDesktop.typeText(text);},
  async media(action){if(!["play","pause"].includes(action)||!window.minhajDesktop?.controlYouTube)return{ok:false,error:"Media control unavailable"};return window.minhajDesktop.controlYouTube(action);},
  getApps(){return Object.keys(apps);}
 };
 window.MinHajComputerControl=api;
 document.addEventListener("DOMContentLoaded",()=>{
  const status=document.getElementById("computerControlStatus");
  const report=result=>{if(status)status.textContent=result?.ok?"কাজ সম্পন্ন হয়েছে।":(result?.error||"কাজটি করা যায়নি।");};
  document.querySelectorAll("[data-computer-app]").forEach(button=>button.addEventListener("click",async()=>report(await api.open(button.dataset.computerApp))));
  document.querySelectorAll("[data-computer-key]").forEach(button=>button.addEventListener("click",async()=>report(await api.key(button.dataset.computerKey))));
  document.getElementById("computerTypeButton")?.addEventListener("click",async()=>{
   const field=document.getElementById("computerTypeText"),value=field?.value||"";
   if(!value.trim()){if(status)status.textContent="আগে টাইপ করার লেখা দাও।";return;}
   if(!window.confirm("সক্রিয় কম্পিউটার অ্যাপে এই লেখাটি টাইপ করবে?"))return;
   report(await api.type(value));
  });
  document.getElementById("computerMediaPlay")?.addEventListener("click",async()=>report(await api.media("play")));
  document.getElementById("computerMediaPause")?.addEventListener("click",async()=>report(await api.media("pause")));
 });
 console.log("MINHAJ Computer Control Loaded");
})();