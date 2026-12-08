(function(){
"use strict";
const input=document.getElementById("myraWhatsAppEndpoint"),status=document.getElementById("myraWhatsAppStatus");
const save=document.getElementById("myraWhatsAppSave"),off=document.getElementById("myraWhatsAppDisable"),access=document.getElementById("myraWhatsAppAccess");
if(!input||!status||!save||!off||!access)return;
const plugin=()=>window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.MyraCommander;
input.value=localStorage.getItem("myra_whatsapp_worker_url")||"";
save.addEventListener("click",async()=>{
 const base=input.value.trim().replace(/\/+$/,"");
 if(!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(base)){status.textContent="সঠিক HTTPS Cloudflare Worker URL লিখুন।";return;}
 const p=plugin();if(!p||!p.configureWhatsAppAssistant){status.textContent="Android APK ইনস্টল করতে হবে।";return;}
 try{await p.configureWhatsAppAssistant({endpoint:base+"/api/chat",enabled:true});localStorage.setItem("myra_whatsapp_worker_url",base);status.textContent="AI auto-reply চালু। এবার Notification Access অনুমতি দিন।";}
 catch(e){status.textContent="সেটআপ ব্যর্থ: "+(e.message||e);}
});
off.addEventListener("click",async()=>{const p=plugin();if(!p)return;try{await p.configureWhatsAppAssistant({endpoint:(input.value.trim().replace(/\/+$/,"")||"https://disabled.invalid")+"/api/chat",enabled:false});status.textContent="MYRA auto-reply বন্ধ।";}catch(e){status.textContent="বন্ধ করা যায়নি: "+(e.message||e);}});
access.addEventListener("click",async()=>{const p=plugin();if(!p||!p.openWhatsAppNotificationAccess){status.textContent="Android APK থেকে অনুমতি দিন।";return;}try{await p.openWhatsAppNotificationAccess();status.textContent="Settings-এ MYRA WhatsApp Assistant চালু করুন।";}catch(e){status.textContent="Settings খোলা যায়নি: "+(e.message||e);}});
})();