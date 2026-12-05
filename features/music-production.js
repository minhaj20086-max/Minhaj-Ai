/* MINHAJ AI · Music Production handoff. Direct MCP tool execution is not enabled yet. */
(function(){
"use strict";
if(window.MINHAJMusicProduction)return;
const providers={vocuno:{name:"Vocuno"},veena:{name:"Veena Studio"}};
async function open(provider){
 if(!providers[provider])return{ok:false,error:"অজানা Music Provider"};
 if(!window.minhajDesktop?.openMusicProvider)return{ok:false,error:"Desktop bridge পাওয়া যায়নি।"};
 return window.minhajDesktop.openMusicProvider(provider);
}
function mount(){
 const settings=document.getElementById("panel-settings");
 if(!settings||document.getElementById("musicProductionCard"))return;
 const card=document.createElement("div");card.className="settings-card";card.id="musicProductionCard";
 card.innerHTML='<h3>🎵 Music Production · Vocuno + Veena</h3><p class="muted">নিজের কণ্ঠের রেকর্ডিং দিয়ে গান তৈরি, instrumental, arrangement, mixing ও mastering-এর জন্য স্টুডিও খুলুন।</p><p class="hint">MINHAJ AI কাজের brief তৈরি করে স্টুডিও খুলে দিতে পারে। এই সংস্করণে অডিও ফাইল স্বয়ংক্রিয় upload বা MCP tool চালানো এখনো সক্রিয় নয়—স্টুডিওতে নিজে sign in করে recording upload করুন।</p><div><button type="button" class="secondary" id="openVocunoStudio">Open Vocuno</button> <button type="button" class="secondary" id="openVeenaStudio">Open Veena Studio</button></div><p class="hint" id="musicProviderStatus" aria-live="polite">প্রতিটি সার্ভিসে আলাদা account authorization লাগতে পারে।</p>';
 const anchor=settings.querySelector(".settings-card");if(anchor)anchor.after(card);else settings.appendChild(card);
 [["openVocunoStudio","vocuno"],["openVeenaStudio","veena"]].forEach(([id,key])=>card.querySelector("#"+id).addEventListener("click",async()=>{
  const status=card.querySelector("#musicProviderStatus");status.textContent=providers[key].name+" খোলা হচ্ছে…";
  const result=await open(key);status.textContent=result.ok?providers[key].name+" খোলা হয়েছে। এবার sign in করে নিজের audio recording upload করো।":(result.error||"খোলা যায়নি।");
 }));
}
window.MINHAJMusicProduction={providers,open,mount};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
