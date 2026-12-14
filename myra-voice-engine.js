/* MYRA Bengali Female Voice Engine — local model registry.
 * Ten independent Bengali female voice slots are defined here. Each slot needs its own
 * trained model package before it can produce a genuinely distinct voice.
 * No cloud TTS, external provider, system TTS, or silent fallback is used.
 */
(() => {
  "use strict";
  if (window.MyraVoiceEngine) return;

  // All ten female voice profiles were removed at the user's request.
  const voices = Object.freeze([]);

  let runtime = null;
  let loadedModels = new Map();
  let selectedVoiceId = null;
  let loading = false;
  let lastError = "";
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  const getVoice = id => voices.find(v => v.id === id) || null;

  function selectVoice(id) {
    const voice = getVoice(id);
    if (!voice) return null;
    selectedVoiceId = voice.id;
    return voice;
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
    if (!voice) return {ready:false,reason:"কোনো নারী voice profile সংরক্ষিত নেই।"};
    if (loadedModels.has(voice.id)) return {ready:true,voice:voice,model:loadedModels.get(voice.id)};
    if (!runtime || typeof runtime.loadVoiceModel !== "function") {
      lastError = voice.name+"-এর আলাদা প্রশিক্ষিত model package এবং native loader এখনো যুক্ত হয়নি।";
      return {ready:false,voice:voice,reason:lastError};
    }
    loading = true;
    try {
      const result = await runtime.loadVoiceModel({id:voice.id,modelId:voice.modelId,language:"bn",gender:"female",style:voice.style,emotionProfile:null});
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
    if(!voice) return {spoken:false,reason:"কোনো নারী voice profile সংরক্ষিত নেই।"};
    if(!runtime || !loadedModels.has(voice.id)) {
      return {spoken:false,voice:voice,reason:voice.name+"-এর আলাদা voice model এখনো ইনস্টল হয়নি। কোনো পুরোনো ভয়েস সক্রিয় নেই।"};
    }
    try {
      const result=await runtime.speak({text:phrase,volume:clamp(volume),voiceId:voice.id,model:loadedModels.get(voice.id),language:"bn",gender:"female",style:voice.style,emotionProfile:null});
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
      ready:!!runtime && !!selectedVoiceId && loadedModels.has(selectedVoiceId),
      loading,
      selectedVoice:getVoice(selectedVoiceId),
      voices:voices.map(v=>({...v,installed:loadedModels.has(v.id)})),
      installedVoiceCount:loadedModels.size,
      totalVoiceCount:voices.length,
      reason:lastError || "১০টি বাংলা নারী কণ্ঠের profile slot তৈরি। প্রতিটি কণ্ঠ বাস্তবে চালাতে তার নিজস্ব trained model package ও runtime প্রয়োজন।",
      runtime:runtimeStatus
    };
  }

  window.MyraVoiceEngine=Object.freeze({attachRuntime,loadVoice,speak,stop,getStatus,selectVoice,getVoices:()=>voices});
  window.dispatchEvent(new CustomEvent("myra-voice-engine-ready"));
})();
