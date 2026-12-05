(function(){
  function init(){
    const button=document.getElementById("checkOllamaStatus");
    const status=document.getElementById("ollamaLocalStatus");
    if(!button||!status||!window.minhajDesktop?.ollamaStatus)return;
    async function check(){
      button.disabled=true;status.textContent="Ollama সংযোগ পরীক্ষা হচ্ছে...";
      try{
        const result=await window.minhajDesktop.ollamaStatus();
        if(!result.available)status.textContent="Ollama চালু নেই। Windows-এ Ollama অ্যাপ চালু করো।";
        else if(!result.installed)status.textContent="Ollama চালু আছে, কিন্তু "+result.model+" মডেল ইনস্টল নেই। Terminal-এ: ollama pull "+result.model;
        else status.textContent="Local Backup AI প্রস্তুত · "+result.model+" · "+result.models.length+"টি স্থানীয় মডেল পাওয়া গেছে।";
      }catch(error){status.textContent="Ollama পরীক্ষা করা যায়নি: "+error.message;}
      finally{button.disabled=false;}
    }
    button.addEventListener("click",check);
    check();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();