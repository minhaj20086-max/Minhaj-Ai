/* MINHAJ AI · local user media library */
(function(){
"use strict";
function formatSize(n){if(n<1024)return n+" B";if(n<1048576)return(n/1024).toFixed(1)+" KB";return(n/1048576).toFixed(1)+" MB";}
async function refresh(){
 const list=document.getElementById("userMediaList"),status=document.getElementById("userMediaStatus");if(!list||!window.minhajDesktop?.listUserMedia)return;
 const result=await window.minhajDesktop.listUserMedia();if(!result.ok){status.textContent=result.error||"ফাইল তালিকা পাওয়া যায়নি।";return;}
 list.replaceChildren();
 if(!result.items.length){status.textContent="এখনো কোনো ছবি বা ভয়েস রেকর্ডিং যোগ করা হয়নি।";return;}
 status.textContent=result.items.length+"টি ফাইল তোমার কম্পিউটারে সংরক্ষিত আছে।";
 for(const item of result.items){
  const row=document.createElement("div");row.className="memory-item";
  const label=document.createElement("span");label.textContent=(item.kind==="photo"?"🖼️ ":"🎙️ ")+item.name+" · "+formatSize(item.size);
  const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent="মুছুন";
  remove.addEventListener("click",async()=>{const r=await window.minhajDesktop.removeUserMedia(item.id);if(!r.ok){status.textContent=r.error||"মুছতে পারিনি।";return;}await refresh();});
  row.append(label,remove);list.append(row);
 }
}
async function upload(kind){
 const status=document.getElementById("userMediaStatus");status.textContent="কম্পিউটার থেকে ফাইল বেছে নাও…";
 const result=await window.minhajDesktop.uploadUserMedia(kind);
 if(!result.ok){status.textContent=result.error||"আপলোড করা যায়নি।";return;}
 if(result.cancelled){status.textContent="ফাইল নির্বাচন বাতিল করা হয়েছে।";return;}
 status.textContent=result.items.length+"টি ফাইল যোগ হয়েছে।";await refresh();
}
function init(){
 const card=document.getElementById("userMediaLibraryCard");if(!card||card.dataset.ready)return;card.dataset.ready="1";
 card.querySelector("#uploadBoyPhotos").addEventListener("click",()=>upload("photo"));
 card.querySelector("#uploadVoiceRecordings").addEventListener("click",()=>upload("voice"));
 refresh();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
