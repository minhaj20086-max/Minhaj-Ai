/* MINHAJ AI · attach a locally stored photo or voice recording to the next chat turn */
(function(){
"use strict";
let selected=null;
function status(message){const node=document.getElementById("mediaChatStatus");if(node)node.textContent=message;}
async function attach(){
 const bridge=window.minhajDesktop;if(!bridge?.listUserMedia||!bridge?.analyzeUserMedia){status("Desktop media analysis unavailable.");return;}
 const result=await bridge.listUserMedia();if(!result.ok||!result.items.length){status("আগে Settings → My Media থেকে ছবি বা ভয়েস আপলোড করো।");return;}
 const items=result.items;const menu=items.map((item,index)=>(index+1)+". "+(item.kind==="photo"?"🖼️ ":"🎙️ ")+item.name+" ("+(item.size/1048576).toFixed(1)+" MB)").join("\n");
 const answer=window.prompt("AI-কে যে ছবি বা ভয়েসটি দিতে চাও তার নম্বর লেখো:\n"+menu);
 if(answer===null)return;const index=Number.parseInt(answer,10)-1;
 if(!Number.isInteger(index)||index<0||index>=items.length){status("সঠিক নম্বর নির্বাচন করা হয়নি।");return;}
 selected=items[index];status("সংযুক্ত: "+selected.name+" · পরের বার্তা পাঠালে AI বিশ্লেষণ করবে।");
}
async function analyze(question){
 if(!selected)return null;const item=selected;selected=null;status("AI "+(item.kind==="photo"?"ছবি দেখছে":"ভয়েস শুনছে")+"…");
 const result=await window.minhajDesktop.analyzeUserMedia({id:item.id,question});
 if(!result.ok)throw new Error(result.error||"ফাইল বিশ্লেষণ করা যায়নি।");
 status("বিশ্লেষণ সম্পন্ন: "+item.name);return "সংযুক্ত "+(item.kind==="photo"?"ছবি":"ভয়েস")+" ("+item.name+") সম্পর্কে AI বিশ্লেষণ:\n"+result.reply;
}
function init(){const button=document.getElementById("attachMediaBtn");if(!button||button.dataset.ready)return;button.dataset.ready="1";button.addEventListener("click",attach);const composer=document.querySelector(".composer");if(composer&&!document.getElementById("mediaChatStatus")){const p=document.createElement("p");p.id="mediaChatStatus";p.className="hint";p.setAttribute("aria-live","polite");composer.appendChild(p);}}
window.MINHAJMediaChat={attach,analyze,getSelected:()=>selected};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
