/* Gemini image chat + consent-based IndexedDB image library. */
(() => {
  if (window.MINHAJImageChat) return;
  const DB = "minhaj-image-memory", STORE = "images";
  let pending = null;
  function openDB() {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open(DB,1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE,{keyPath:"id"}); };
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
  }
  async function put(item) { const db=await openDB(); return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(item);tx.oncomplete=()=>resolve(item);tx.onerror=()=>reject(tx.error);}); }
  async function all() { const db=await openDB(); return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);}); }
  async function remove(id) { const db=await openDB(); return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);}); }
  async function fileToImage(file) {
    if (!file || !file.type?.startsWith("image/")) throw new Error("একটি বৈধ ছবি নির্বাচন করো।");
    const bitmap=await createImageBitmap(file), max=1600, scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas"); canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("ছবিটি প্রস্তুত করা যায়নি।")),"image/jpeg",0.82));
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=()=>reject(r.error||new Error("ছবি পড়া যায়নি।"));r.readAsDataURL(blob);});
    const previewUrl=URL.createObjectURL(blob); return {mimeType:"image/jpeg",data,previewUrl,name:file.name||"image.jpg"};
  }
  async function saveImage(image, description, source="chat") {
    if (!localStorage.getItem("minhajImageMemoryConsent")) return false;
    await put({id:crypto.randomUUID(),mimeType:image.mimeType,data:image.data,description:String(description||"ছবি").slice(0,1200),name:image.name||"image.jpg",source,createdAt:new Date().toISOString()});
    window.MINHAJ_MEMORY?.addMemory("ছবি সংরক্ষিত: "+String(description||"ছবি").slice(0,300),"image");
    window.MINHAJ_CLOUD_MEMORY?.sync?.().catch(()=>{});
    return true;
  }
  async function saveProfilePhoto(image,name) {
    // This path is called only after the dedicated profile-photo consent checkbox is checked.
    if (!image || !image.data) return false;
    const description = "ব্যবহারকারীর দেওয়া প্রোফাইল ছবি (" + String(name || "ব্যবহারকারী").slice(0,50) + ")";
    await put({id:crypto.randomUUID(),mimeType:image.mimeType,data:image.data,description,name:image.name||"profile.jpg",source:"profile",createdAt:new Date().toISOString()});
    window.MINHAJ_MEMORY?.addMemory("প্রোফাইল ছবি সংরক্ষিত হয়েছে।","image");
    window.MINHAJ_CLOUD_MEMORY?.sync?.().catch(()=>{});
    return true;
  }
  function attachUI() {
    const input=document.getElementById("chatImageInput"),button=document.getElementById("attachImageBtn"),preview=document.getElementById("attachmentPreview"),row=document.getElementById("attachmentRow"),send=document.getElementById("sendBtn");
    if(!input||!button)return;
    button.onclick=()=>input.click();
    input.onchange=async()=>{const f=input.files?.[0];if(!f)return;if(!f.type.startsWith("image/")){alert("একটি ছবি নির্বাচন করো।");input.value="";return;}if(f.size>8*1024*1024){alert("ছবিটি ৮ MB-এর কম দাও।");input.value="";return;}try{if(pending?.previewUrl)URL.revokeObjectURL(pending.previewUrl);pending=await fileToImage(f);preview.src=pending.previewUrl;preview.classList.remove("hidden");row?.classList.remove("hidden");send.disabled=false;}catch(error){alert("ছবি খোলা যায়নি: "+error.message);input.value="";}};
    document.getElementById("removeAttachmentBtn").onclick=()=>{if(pending?.previewUrl)URL.revokeObjectURL(pending.previewUrl);pending=null;input.value="";preview.src="";preview.classList.add("hidden");row?.classList.add("hidden");};
  }
  function renderLibrary() {
    const host=document.getElementById("savedImages"); if(!host)return;
    all().then(items=>{host.replaceChildren();if(!items.length){host.textContent="এখনো কোনো ছবি সংরক্ষিত নেই।";return;}
      items.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).forEach(item=>{const card=document.createElement("article");card.className="memory-item";
        const img=document.createElement("img");img.src="data:"+item.mimeType+";base64,"+item.data;img.alt=item.description;img.className="saved-memory-image";
        const p=document.createElement("p");p.textContent=item.description;const del=document.createElement("button");del.className="danger small";del.textContent="ছবি মুছুন";del.onclick=async()=>{del.disabled=true;try{await remove(item.id);renderLibrary();}catch(error){del.disabled=false;alert("ছবি মুছতে সমস্যা হয়েছে: "+error.message);}};
        card.append(img,p,del);host.append(card);});
    }).catch(e=>{host.textContent="ছবি লাইব্রেরি খোলা যায়নি: "+e.message;});
  }
  window.MINHAJImageChat={fileToImage,getPending:()=>pending,clearPending(){if(pending?.previewUrl)URL.revokeObjectURL(pending.previewUrl);pending=null;const p=document.getElementById("attachmentPreview");if(p){p.src="";p.classList.add("hidden");}document.getElementById("attachmentRow")?.classList.add("hidden");const i=document.getElementById("chatImageInput");if(i)i.value="";},saveImage,saveProfilePhoto,renderLibrary};
  document.addEventListener("DOMContentLoaded",()=>{attachUI();const consent=document.getElementById("imageMemoryConsent"),settingsConsent=document.getElementById("imageMemorySettings");[consent,settingsConsent].filter(Boolean).forEach(control=>{control.checked=localStorage.getItem("minhajImageMemoryConsent")==="true";control.onchange=()=>{localStorage.setItem("minhajImageMemoryConsent",String(control.checked));if(consent)consent.checked=control.checked;if(settingsConsent)settingsConsent.checked=control.checked;};});renderLibrary();});
})();
