/* MYRA Bengali Female Voice Engine — local model registry.
 * Eleven independent Bengali female voice slots are defined here. Each slot needs its own
 * trained model package before it can produce a genuinely distinct voice.
 * No cloud TTS, external provider, system TTS, or silent fallback is used.
 */
(() => {
  "use strict";
  if (window.MyraVoiceEngine) return;

  const voices = Object.freeze([
    {id:"maya",name:"Maya",label:"মায়া — মিষ্টি ও নরম",style:"warm, gentle, cute"},
    {id:"mimi",name:"Mimi",label:"মিমি — কিউট ও হাসিখুশি",style:"bright, playful"},
    {id:"tuli",name:"Tuli",label:"তুলি — শান্ত ও কোমল",style:"soft, calm"},
    {id:"nira",name:"Nira",label:"নীরা — পরিষ্কার ও স্বাভাবিক",style:"clear, natural"},
    {id:"riya",name:"Riya",label:"রিয়া — প্রাণবন্ত ও বন্ধুসুলভ",style:"lively, friendly"},
    {id:"meghla",name:"Meghla",label:"মেঘলা — স্নিগ্ধ ও ধীর",style:"airy, slow"},
    {id:"jui",name:"Jui",label:"জুঁই — আদুরে ও মোলায়েম",style:"tender, sweet"},
    {id:"isha",name:"Isha",label:"ইশা — আত্মবিশ্বাসী ও স্পষ্ট",style:"confident, clear"},
    {id:"sneha",name:"Sneha",label:"স্নেহা — উষ্ণ ও আন্তরিক",style:"warm, expressive"},
    {id:"tara",name:"Tara",label:"তারা — মিষ্টি ও প্রাণবন্ত",style:"cute, energetic"},
    {id:"mayabi",name:"Mayabi",label:"মায়াবী — আবেগময় ও মায়াময়",style:"enchanting, emotionally expressive, gentle, intimate, soft Bengali female",emotionProfile:{happy:"warm and softly bright",sad:"tender and heartfelt",affectionate:"gentle and intimate",abiman:"subtle hurt with restrained emotion",calm:"slow, soothing and clear"}}
  ].map(v => Object.freeze({...v, modelId:"bn-female-"+v.id, installed:false})));

  let runtime = null;
  let loadedModels = new Map();
  let selectedVoiceId = "mayabi";
  let loading = false;
  let lastError = "";
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  const getVoice = id => voices.find(v => v.id === id) || voices[0];

  function selectVoice(id) {
    selectedVoiceId = getVoice(id).id;
    return getVoice(selectedVoiceId);
  }

  async function attachRuntime(adapter) {
    if (!adapter || typeof adapter.speak !== "function") {
      throw new TypeError("Voice runtime-এ speak ফাংশন প্রয়োজন।");
    }
    runtime = adapter;
    lastError = "";
    return getStatus();
  }

  async function loadVoice(id) {
    const voice = getVoice(id);
    if (loadedModels.has(voice.id)) return {ready:true,voice:voice,model:loadedModels.get(voice.id)};
    if (!runtime || typeof runtime.loadVoiceModel !== "function") {
      lastError = voice.name+"-এর আলাদা প্রশিক্ষিত model package এবং native loader এখনো যুক্ত হয়নি।";
      return {ready:false,voice:voice,reason:lastError};
    }
    loading = true;
    try {
      const result = await runtime.loadVoiceModel({id:voice.id,modelId:voice.modelId,language:"bn",gender:"female",style:voice.style,emotionProfile:voice.emotionProfile||null});
      if (result?.ready !== true) throw new Error(result?.reason || "Voice model প্রস্তুত হয়নি।");
      loadedModels.set(voice.id,result.model || {id:voice.modelId});
      return {ready:true,voice:voice,model:loadedModels.get(voice.id)};
    } catch (error) {
      lastError = error?.message || "Voice model load করা যায়নি।";
      return {ready:false,voice:voice,reason:lastError};
    } finally {
      loading = false;
    }
  }

  async function speak(text, volume=0.85) {
    const phrase=String(text||"").trim();
    if(!phrase) return {spoken:false,reason:"কথার টেক্সট খালি।"};
    const voice=getVoice(selectedVoiceId);
    if(!runtime || !loadedModels.has(voice.id)) {
      return {spoken:false,voice:voice,reason:voice.name+"-এর আলাদা voice model এখনো ইনস্টল হয়নি। কোনো পুরোনো ভয়েস সক্রিয় নেই।"};
    }
    try {
      const result=await runtime.speak({text:phrase,volume:clamp(volume),voiceId:voice.id,model:loadedModels.get(voice.id),language:"bn",gender:"female",style:voice.style,emotionProfile:voice.emotionProfile||null});
      return {spoken:result?.spoken===true,voice:voice,reason:result?.reason||""};
    } catch(error) {
      lastError=error?.message||"নির্বাচিত কণ্ঠ চালানো যায়নি।";
      return {spoken:false,voice:voice,reason:lastError};
    }
  }

  async function stop(){if(runtime?.stop) await runtime.stop();}
  async function getStatus(){
    let runtimeStatus=null;
    try{if(runtime?.getStatus) runtimeStatus=await runtime.getStatus();}
    catch(error){lastError=error?.message||"Runtime status পাওয়া যায়নি।";}
    return {
      engine:"MYRA Bengali Female Multi-Voice Engine",
      runtimeAttached:!!runtime,
      ready:!!runtime && loadedModels.has(selectedVoiceId),
      loading,
      selectedVoice:getVoice(selectedVoiceId),
      voices:voices.map(v=>({...v,installed:loadedModels.has(v.id)})),
      installedVoiceCount:loadedModels.size,
      totalVoiceCount:voices.length,
      reason:lastError || "১১টি বাংলা নারী কণ্ঠের profile slot তৈরি। প্রতিটি কণ্ঠ বাস্তবে চালাতে তার নিজস্ব trained model package ও runtime প্রয়োজন।",
      runtime:runtimeStatus
    };
  }

  window.MyraVoiceEngine=Object.freeze({attachRuntime,loadVoice,speak,stop,getStatus,selectVoice,getVoices:()=>voices});
  window.dispatchEvent(new CustomEvent("myra-voice-engine-ready"));
})();
