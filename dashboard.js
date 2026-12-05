(function(){
document.addEventListener("DOMContentLoaded",function(){
 const $=id=>document.getElementById(id);
 const voice=$("voiceView"),notes=$("notesView"),vtab=$("voiceTab"),ntab=$("notesTab");
 function showTab(which){const isVoice=which==="voice";voice.classList.toggle("hidden",!isVoice);notes.classList.toggle("hidden",isVoice);vtab.classList.toggle("active",isVoice);ntab.classList.toggle("active",!isVoice);$("message").placeholder=isVoice?"Type to MINHAJ AI...":"";}
 vtab?.addEventListener("click",()=>showTab("voice"));ntab?.addEventListener("click",()=>showTab("notes"));
 document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".panel-view").forEach(p=>p.classList.add("hidden"));document.querySelectorAll(".nav").forEach(n=>n.classList.remove("active"));}));
 document.querySelectorAll(".idea").forEach(b=>b.addEventListener("click",()=>{showTab("voice");$("message").value=b.dataset.prompt||"";$("message").focus();}));
 document.querySelectorAll(".world-story").forEach(card=>card.addEventListener("click",()=>{showTab("voice");$("message").value=card.dataset.prompt||"আজকের গুরুত্বপূর্ণ আপডেটগুলো বলো।";$("message").focus();}));
 $("worldRefresh")?.addEventListener("click",()=>{const button=$("worldRefresh");button.style.transform="rotate(360deg)";setTimeout(()=>button.style.transform="",550);if(date)date.textContent=new Intl.DateTimeFormat("en-US",{weekday:"long",month:"long",day:"numeric"}).format(new Date());});
 const date=$("worldDate");if(date)date.textContent=new Intl.DateTimeFormat("bn-BD",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
 const gfToggle=$("girlfriendMode"),gfStatus=$("girlfriendModeStatus");
 function syncGirlfriendMode(){const enabled=localStorage.getItem("minhajGirlfriendMode")!=="off";if(gfToggle)gfToggle.checked=enabled;if(gfStatus)gfStatus.textContent=enabled?"চালু আছে — MINHAJ AI এখন GF / প্রেমিকা ভঙ্গিতে কথা বলবে।":"বন্ধ আছে — MINHAJ AI স্বাভাবিক সহকারী হিসেবে কথা বলবে।";}
 syncGirlfriendMode();gfToggle?.addEventListener("change",()=>{localStorage.setItem("minhajGirlfriendMode",gfToggle.checked?"on":"off");syncGirlfriendMode();});
 const observer=new MutationObserver(()=>{const s=$("connectionStatus")?.textContent||"সংযোগ পরীক্ষা হচ্ছে...";const c=$("coreStatus");if(c)c.textContent=s.includes("সংযুক্ত")?"System ready · Gemini connected":"System ready · "+s;});
 const status=$("connectionStatus");if(status)observer.observe(status,{childList:true,subtree:true,characterData:true});
});
})();