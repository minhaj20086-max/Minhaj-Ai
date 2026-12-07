/* MINHAJ AI — Memory Review Center
 * Local-only review, export, validated restore and explicit clear.
 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const memory = () => window.MyraMemory;
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  const isObject = value => value && typeof value === "object" && !Array.isArray(value);
  function status(message) { const node=$("memoryCenterStatus"); if(node) node.textContent=message; }
  function currentData() {
    const api=memory();
    if (!api) throw new Error("MYRA memory module পাওয়া যায়নি।");
    const data=api.getAll();
    if (!isObject(data)) throw new Error("বর্তমান মেমরি পড়া যাচ্ছে না।");
    return data;
  }
  function render() {
    const data=currentData();
    const summary=$("memoryCenterSummary");
    if (!summary) return;
    const activity=Array.isArray(data.activity)?data.activity:[];
    const facts=Array.isArray(data.importantFacts)?data.importantFacts:[];
    summary.replaceChildren();
    const rows=[
      ["প্রোফাইল তথ্য",Object.keys(isObject(data.profile)?data.profile:{}).length],
      ["পছন্দ/সেটিংস",Object.keys(isObject(data.preferences)?data.preferences:{}).length],
      ["গুরুত্বপূর্ণ তথ্য",facts.length],
      ["কথোপকথন/কাজের লগ",activity.length],
      ["শেষ আপডেট",data.updatedAt?new Date(data.updatedAt).toLocaleString():"এখনো নেই"]
    ];
    rows.forEach(([label,value])=>{
      const row=document.createElement("div"); row.className="memory-center-row";
      const name=document.createElement("span"); name.textContent=label;
      const val=document.createElement("b"); val.textContent=String(value);
      row.append(name,val); summary.append(row);
    });
    const enabled=memory().isEnabled();
    const toggle=$("memoryCenterToggle");
    if(toggle){toggle.textContent=enabled?"MEMORY ON":"MEMORY OFF";toggle.setAttribute("aria-pressed",String(enabled));}
  }
  function downloadBackup() {
    try {
      const payload={format:"minhaj-memory-backup",version:1,exportedAt:new Date().toISOString(),memory:currentData()};
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a"); a.href=url; a.download="minhaj-memory-backup.json";
      document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      status("মেমরির ব্যাকআপ ডাউনলোড শুরু হয়েছে।");
    } catch(error) { status(error.message || "ব্যাকআপ তৈরি করা যায়নি।"); }
  }
  function validateBackup(payload) {
    if (!isObject(payload) || payload.format!=="minhaj-memory-backup" || payload.version!==1 || !isObject(payload.memory)) {
      throw new Error("এটি MINHAJ Memory Backup v1 ফাইল নয়।");
    }
    const data=payload.memory;
    if (!isObject(data.profile) || !isObject(data.preferences) || !Array.isArray(data.importantFacts) || !Array.isArray(data.activity)) {
      throw new Error("ব্যাকআপের গঠন সঠিক নয়; বর্তমান মেমরি অপরিবর্তিত রাখা হয়েছে।");
    }
    if (data.importantFacts.length>1000 || data.activity.length>10000) throw new Error("ব্যাকআপে অনুমোদিত সীমার চেয়ে বেশি তথ্য আছে।");
    const facts=data.importantFacts.map(x=>String(x).slice(0,2000));
    const activity=data.activity.map(entry=>{
      if(!isObject(entry)) throw new Error("ব্যাকআপে ভুল activity entry আছে।");
      return {
        id:String(entry.id||"").slice(0,100),
        source:String(entry.source||"").slice(0,120),
        speaker:String(entry.speaker||"").slice(0,120),
        kind:String(entry.kind||"conversation").slice(0,80),
        content:String(entry.content||"").slice(0,5000),
        createdAt:String(entry.createdAt||"").slice(0,60)
      };
    });
    return {
      profile:Object.fromEntries(Object.entries(data.profile).slice(0,100)),
      preferences:Object.fromEntries(Object.entries(data.preferences).slice(0,200)),
      importantFacts:facts,
      activity:activity.slice(-600),
      updatedAt:new Date().toISOString()
    };
  }
  async function restoreBackup(file) {
    if(!file) return;
    if(file.size>MAX_IMPORT_BYTES){status("ফাইল ২ MB-এর বেশি; restore বাতিল।");return;}
    try {
      const payload=JSON.parse(await file.text());
      const restored=validateBackup(payload);
      const count=restored.activity.length+restored.importantFacts.length;
      const accepted=window.confirm("ব্যাকআপ থেকে "+count+"টি লগ/তথ্য ফিরিয়ে আনা হবে। বর্তমান মেমরি প্রতিস্থাপিত হবে। আগে বর্তমান মেমরির Backup Export করে নাও। চালিয়ে যাবে?");
      if(!accepted){status("Restore বাতিল হয়েছে; বর্তমান মেমরি অপরিবর্তিত।");return;}
      const api=memory();
      const wasEnabled=api.isEnabled();
      if(!wasEnabled) api.enable();
      const ok=api.save(restored);
      if(!ok) throw new Error("মেমরি সংরক্ষণ করা যায়নি।");
      if(!wasEnabled) api.disable();
      render(); status("ব্যাকআপ restore হয়েছে।");
    } catch(error) { status(error.message || "ব্যাকআপ পড়া যায়নি।"); }
    finally { const input=$("memoryBackupFile"); if(input) input.value=""; }
  }
  function clearMemory() {
    const accepted=window.confirm("সতর্কতা: এই ডিভাইসের MYRA shared memory মুছে যাবে। আগে Backup Export করেছ কি? এই কাজ ফিরিয়ে আনা যাবে না।");
    if(!accepted){status("মেমরি মোছা হয়নি।");return;}
    if(memory().clear()){render();status("এই ডিভাইসের MYRA memory মুছে ফেলা হয়েছে।");}
    else status("মেমরি মোছা যায়নি।");
  }
  function init() {
    $("memoryCenterOpen")?.addEventListener("click",()=>{render();$("memoryCenterDialog")?.showModal();});
    $("memoryCenterClose")?.addEventListener("click",()=>$("memoryCenterDialog")?.close());
    $("memoryCenterRefresh")?.addEventListener("click",()=>{render();status("মেমরি তালিকা আপডেট হয়েছে।");});
    $("memoryCenterExport")?.addEventListener("click",downloadBackup);
    $("memoryBackupFile")?.addEventListener("change",event=>restoreBackup(event.target.files?.[0]));
    $("memoryCenterClear")?.addEventListener("click",clearMemory);
    $("memoryCenterToggle")?.addEventListener("click",()=>{
      const api=memory();
      if(api.isEnabled()) api.disable(); else api.enable();
      render(); status("Memory "+(api.isEnabled()?"চালু":"বন্ধ")+" করা হয়েছে।");
    });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true}); else init();
})();
