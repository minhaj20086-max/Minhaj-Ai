/* =========================================================
   MINHAJ AI - VOICE STUDIO
   Selectable profiles plus user-saved voice presets.
   Uses voices installed in the user's browser/OS.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajVoiceStudio) return;
  const KEY = "minhaj-voice-studio-settings-v3";
  const profiles = [
    { id:"gfGirl1", name:"প্রেমিকা কণ্ঠ ১ — মিষ্টি", lang:"bn-BD", pitch:1.22, rate:.98, volume:1, group:"প্রেমিকা চরিত্রের ৪টি মেয়ের কণ্ঠ" },
    { id:"gfGirl2", name:"প্রেমিকা কণ্ঠ ২ — কোমল", lang:"bn-BD", pitch:1.12, rate:.92, volume:1, group:"প্রেমিকা চরিত্রের ৪টি মেয়ের কণ্ঠ" },
    { id:"gfGirl3", name:"প্রেমিকা কণ্ঠ ৩ — প্রাণবন্ত", lang:"bn-BD", pitch:1.32, rate:1.08, volume:1, group:"প্রেমিকা চরিত্রের ৪টি মেয়ের কণ্ঠ" },
    { id:"gfGirl4", name:"প্রেমিকা কণ্ঠ ৪ — শান্ত", lang:"bn-BD", pitch:1.05, rate:.86, volume:1, group:"প্রেমিকা চরিত্রের ৪টি মেয়ের কণ্ঠ" },
    { id:"normal", name:"স্বাভাবিক কণ্ঠ", lang:"bn-BD", pitch:1.05, rate:1, volume:1, group:"বিশেষ কণ্ঠ" },
    { id:"funny", name:"হাসির কণ্ঠ", lang:"bn-BD", pitch:1.35, rate:1.12, volume:1, group:"বিশেষ কণ্ঠ" },
    { id:"englishTeacher", name:"English Teacher", lang:"en-US", pitch:1, rate:.88, volume:1, group:"বিশেষ কণ্ঠ" }
  ];
  const defaults = { presetId:"gfGirl2", voiceURI:"", lang:"bn-BD", pitch:1.12, rate:.92, volume:1, voiceAssignments:{}, savedVoices:[] };
  const clamp = (n,min,max,fallback) => { n=Number(n); return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback; };
  const read = () => {
    try {
      const v=JSON.parse(localStorage.getItem(KEY)||"{}");
      return {
        ...defaults, ...v,
        presetId:profiles.some(p=>p.id===v.presetId)?v.presetId:defaults.presetId,
        voiceURI:typeof v.voiceURI==="string"?v.voiceURI:"",
        lang:typeof v.lang==="string"?v.lang:"bn-BD",
        pitch:clamp(v.pitch,.9,2,defaults.pitch), rate:clamp(v.rate,.5,2,defaults.rate),
        volume:clamp(v.volume,0,1,defaults.volume),
        voiceAssignments:v.voiceAssignments&&typeof v.voiceAssignments==="object"?v.voiceAssignments:{},
        savedVoices:Array.isArray(v.savedVoices)?v.savedVoices:[]
      };
    } catch (_) { return {...defaults,voiceAssignments:{},savedVoices:[]}; }
  };
  const femaleVoiceURI = value => /\b(female|woman|zira|samantha|victoria|karen|susan|hazel|aria|jenny|tanishaa|aditi|riya|nabanita|raveena|veena|heera|kalpana|lekha|pallavi|sangeeta|swara|siri)\b/i.test(String(value||""));
  let settings=read();
  settings.presetId = profiles.some(p=>p.id===settings.presetId) ? settings.presetId : defaults.presetId;
  settings.voiceURI = femaleVoiceURI(settings.voiceURI) ? settings.voiceURI : "";
  settings.voiceAssignments = Object.fromEntries(Object.entries(settings.voiceAssignments).filter(([id,uri])=>profiles.some(p=>p.id===id)&&(!uri||femaleVoiceURI(uri))));
  settings.savedVoices = settings.savedVoices.filter(v=>profiles.some(p=>p.id===v.presetId)&&(!v.voiceURI||femaleVoiceURI(v.voiceURI)));
  try { localStorage.setItem(KEY,JSON.stringify(settings)); } catch (_) {}
  const persist=()=>{
    try { localStorage.setItem(KEY,JSON.stringify(settings)); } catch (_) {}
    window.dispatchEvent(new CustomEvent("minhaj-ai:voice-settings-changed",{detail:api.getSettings()}));
  };
  const applyProfile=p=>{
    settings.presetId=p.id; settings.voiceURI=settings.voiceAssignments[p.id]||"";
    settings.lang=p.lang; settings.pitch=p.pitch; settings.rate=p.rate; settings.volume=p.volume;
  };
  const api={
    getSettings(){return {...settings,voiceAssignments:{...settings.voiceAssignments},savedVoices:settings.savedVoices.map(v=>({...v}))};},
    getProfiles(){return profiles.map(p=>({...p,selected:p.id===settings.presetId,assignedVoiceURI:settings.voiceAssignments[p.id]||""}));},
    selectProfile(id){const p=profiles.find(x=>x.id===id);if(!p)throw new Error("Unknown voice profile");applyProfile(p);persist();return api.getSettings();},
    setProfileVoice(id,voiceURI){
      if(!profiles.some(p=>p.id===id))throw new Error("Unknown voice profile");
      if(voiceURI&&!api.getAvailableVoices().some(v=>v.voiceURI===voiceURI))throw new Error("MYRA-র জন্য এই কণ্ঠটি অনুমোদিত নয়");
      settings.voiceAssignments[id]=voiceURI||"";
      if(settings.presetId===id)settings.voiceURI=voiceURI||"";
      persist();return api.getProfiles();
    },
    setSettings(next={}){
      settings={...settings,voiceURI:typeof next.voiceURI==="string"?(femaleVoiceURI(next.voiceURI)?next.voiceURI:""):settings.voiceURI,
        lang:typeof next.lang==="string"?next.lang:settings.lang,
        pitch:clamp(next.pitch??settings.pitch,.9,2,settings.pitch),
        rate:clamp(next.rate??settings.rate,.5,2,settings.rate),
        volume:clamp(next.volume??settings.volume,0,1,settings.volume)};
      persist();return api.getSettings();
    },
    // Save the currently selected voice and tuning as a named preset in Settings.
    saveCurrentVoice(name){
      const label=String(name||"").trim().slice(0,40);
      if(!label)throw new Error("কণ্ঠের একটি নাম লিখুন");
      const item={id:(crypto.randomUUID?.()||Date.now().toString(36)),name:label,
        presetId:settings.presetId,voiceURI:settings.voiceURI,lang:settings.lang,
        pitch:settings.pitch,rate:settings.rate,volume:settings.volume,savedAt:new Date().toISOString()};
      settings.savedVoices.unshift(item);settings.savedVoices=settings.savedVoices.slice(0,50);
      persist();return {...item};
    },
    getSavedVoices(){return settings.savedVoices.map(v=>({...v}));},
    loadSavedVoice(id){
      const item=settings.savedVoices.find(v=>v.id===id);
      if(!item)throw new Error("Saved voice not found");
      settings.presetId=profiles.some(p=>p.id===item.presetId)?item.presetId:defaults.presetId;
      settings.voiceURI=femaleVoiceURI(item.voiceURI)?item.voiceURI:"";settings.lang=item.lang||"bn-BD";
      settings.pitch=clamp(item.pitch,.9,2,defaults.pitch);settings.rate=clamp(item.rate,.5,2,1);
      settings.volume=clamp(item.volume,0,1,1);persist();return api.getSettings();
    },
    deleteSavedVoice(id){
      const before=settings.savedVoices.length;
      settings.savedVoices=settings.savedVoices.filter(v=>v.id!==id);
      if(before===settings.savedVoices.length)return false;
      persist();return true;
    },
    getAvailableVoices(){
      if(!("speechSynthesis"in window))return [];
      return window.speechSynthesis.getVoices().filter(v=>femaleVoiceURI(v.name+" "+v.voiceURI)).map(v=>({name:v.name,lang:v.lang,voiceURI:v.voiceURI,default:v.default}));
    },
    applyToUtterance(u){
      if(!u||typeof u!=="object")throw new Error("A SpeechSynthesisUtterance is required");
      const native=("speechSynthesis"in window)?window.speechSynthesis.getVoices():[];
      const voice=native.find(v=>v.voiceURI===settings.voiceURI&&femaleVoiceURI(v.name+" "+v.voiceURI));if(voice)u.voice=voice;
      u.lang=settings.lang||"bn-BD";u.pitch=settings.pitch;u.rate=settings.rate;u.volume=settings.volume;return u;
    },
    speak(text){
      if(!("speechSynthesis"in window))return {ok:false,reason:"Speech synthesis is not supported in this browser."};
      const u=new SpeechSynthesisUtterance(String(text||""));api.applyToUtterance(u);window.speechSynthesis.speak(u);return {ok:true};
    },
    stop(){if("speechSynthesis"in window)window.speechSynthesis.cancel();},
    reset(){settings={...defaults,voiceAssignments:{},savedVoices:[]};persist();return api.getSettings();}
  };
  if("speechSynthesis"in window)window.speechSynthesis.addEventListener?.("voiceschanged",()=>window.dispatchEvent(new CustomEvent("minhaj-ai:voices-ready",{detail:api.getAvailableVoices()})));
  window.MinhajVoiceStudio=api;
  console.info("MINHAJ AI Voice Studio ready. Named voice presets can be saved in Settings.");
})();