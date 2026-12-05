(function(){
function init(){
 const settings=document.getElementById("panel-settings");
 const ollamaCard=document.getElementById("ollamaLocalCard");
 if(ollamaCard){
  const note=document.createElement("p");note.className="hint";
  note.textContent="Ollama ঐচ্ছিক। এটি ইনস্টল না থাকলেও নিচের No-Download Offline Assistant সাধারণ সহায়তা দেবে।";
  ollamaCard.appendChild(note);
 }
 if(settings&&!document.getElementById("offlineAssistantCard")){
  const card=document.createElement("div");card.className="settings-card";card.id="offlineAssistantCard";
  card.innerHTML='<h3>⚡ No-Download Offline Assistant</h3><p class="muted">কোনো API Key, Ollama ইনস্টল বা AI মডেল ডাউনলোড ছাড়াই সাধারণ সহায়তা ও সীমিত নিয়মভিত্তিক উত্তর। অনলাইন AI ব্যর্থ হলে স্বয়ংক্রিয়ভাবে চালু হয়।</p><p class="hint" id="offlineAssistantStatus" aria-live="polite">Offline Assistant প্রস্তুত · Rule-based mode</p><p class="hint">সীমাবদ্ধতা: এটি ChatGPT-এর মতো পূর্ণাঙ্গ AI নয়। নতুন তথ্য, ওয়েব সার্চ, গভীর বিশ্লেষণ, বাস্তব কোড তৈরি এবং বাহ্যিক সার্ভিসের জন্য ইন্টারনেট/অনলাইন AI প্রয়োজন।</p>';
  const ollama= document.getElementById("ollamaLocalCard");
  if(ollama&&ollama.parentNode)ollama.parentNode.insertBefore(card,ollama.nextSibling);else settings.appendChild(card);
 }
 const button=document.getElementById("checkOllamaStatus"),status=document.getElementById("ollamaLocalStatus");
 if(!button||!status||!window.minhajDesktop?.ollamaStatus)return;
 async function check(){
  button.disabled=true;status.textContent="Ollama সংযোগ পরীক্ষা হচ্ছে...";
  try{const result=await window.minhajDesktop.ollamaStatus();
   if(!result.available)status.textContent="Ollama চালু নেই। No-Download Offline Assistant তবুও কাজ করবে।";
   else if(!result.installed)status.textContent="Ollama চালু আছে, কিন্তু "+result.model+" মডেল ইনস্টল নেই। Offline Assistant ব্যবহার করা যাবে।";
   else status.textContent="Local Backup AI প্রস্তুত · "+result.model+" · "+result.models.length+"টি স্থানীয় মডেল পাওয়া গেছে।";
  }catch(error){status.textContent="Ollama পরীক্ষা করা যায়নি: "+error.message;}
  finally{button.disabled=false;}
 }
 button.addEventListener("click",check);check();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();