/* MYRA Voice Engine — in-app model runtime interface.
 * No remote TTS provider, API key, system TTS, or browser voice is called here.
 * A trained voice package/runtime can be attached later without replacing the
 * currently active MYRA voice.
 */
(() => {
  "use strict";
  if (window.MyraVoiceEngine) return;

  let runtime = null;
  let modelInfo = null;
  let loading = false;
  let lastError = "";
  const voiceStyles = Object.freeze({
    cute:{id:"cute",label:"কিউট ও মিষ্টি",speed:0.92,pitch:0.035,warmth:0.82,softness:0.92,expression:"gentle"},
    soft:{id:"soft",label:"নরম ও কোমল",speed:0.89,pitch:0.015,warmth:0.90,softness:1,expression:"calm"},
    sweet:{id:"sweet",label:"মিষ্টি ও স্বাভাবিক",speed:0.93,pitch:0.025,warmth:0.88,softness:0.94,expression:"friendly"},
    shy:{id:"shy",label:"লাজুক ও আদুরে",speed:0.90,pitch:0.045,warmth:0.86,softness:0.96,expression:"shy"},
    bright:{id:"bright",label:"হাসিখুশি ও প্রাণবন্ত",speed:0.98,pitch:0.055,warmth:0.78,softness:0.82,expression:"cheerful"},
    calm:{id:"calm",label:"শান্ত ও স্নিগ্ধ",speed:0.88,pitch:0.005,warmth:0.94,softness:0.98,expression:"calm"},
    clear:{id:"clear",label:"পরিষ্কার ও স্পষ্ট",speed:0.94,pitch:0.010,warmth:0.80,softness:0.80,expression:"clear"},
    warm:{id:"warm",label:"স্নেহময় ও উষ্ণ",speed:0.90,pitch:0.020,warmth:1,softness:0.96,expression:"tender"},
    lively:{id:"lively",label:"দুষ্টুমি-মাখা কিউট",speed:0.97,pitch:0.050,warmth:0.82,softness:0.86,expression:"playful"},
    mature:{id:"mature",label:"কোমল ও পরিণত",speed:0.91,pitch:-0.015,warmth:0.96,softness:0.90,expression:"warm"}
  });
  let selectedStyle = "cute";
  function selectVoiceStyle(id) {
    selectedStyle = voiceStyles[id] ? id : "cute";
    return voiceStyles[selectedStyle];
  }

  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));

  async function attachRuntime(adapter) {
    if (!adapter || typeof adapter.loadModel !== "function" ||
        typeof adapter.speak !== "function") {
      throw new TypeError("ভয়েস মডেল রানটাইমে loadModel ও speak ফাংশন থাকতে হবে।");
    }
    runtime = adapter;
    modelInfo = null;
    lastError = "";
    return getStatus();
  }

  async function loadModel(manifest) {
    if (!runtime) {
      lastError = "MYRA-র জন্য প্রশিক্ষিত ভয়েস মডেল ও ইন-অ্যাপ রানটাইম এখনো যোগ করা হয়নি।";
      return { ready: false, reason: lastError };
    }
    loading = true;
    lastError = "";
    try {
      const result = await runtime.loadModel(manifest);
      if (result?.ready !== true) throw new Error(result?.reason || "ভয়েস মডেল প্রস্তুত হয়নি।");
      modelInfo = result.model || manifest || { name: "MYRA custom voice" };
      return { ready: true, model: modelInfo };
    } catch (error) {
      lastError = error?.message || "ভয়েস মডেল লোড করা যায়নি।";
      return { ready: false, reason: lastError };
    } finally {
      loading = false;
    }
  }

  async function speak(text, volume = 0.85) {
    const phrase = String(text || "").trim();
    if (!phrase) return { spoken: false, reason: "কথার টেক্সট খালি।" };
    if (!runtime || !modelInfo) {
      return { spoken: false, reason: "নতুন কণ্ঠের মডেল এখনো প্রস্তুত নয়; বর্তমান MYRA ভয়েস চালু থাকবে।" };
    }
    try {
      const result = await runtime.speak({ text: phrase, volume: clamp(volume), voiceStyle: voiceStyles[selectedStyle] });
      return { spoken: result?.spoken === true, reason: result?.reason || "" };
    } catch (error) {
      lastError = error?.message || "নতুন ভয়েস চালানো যায়নি।";
      return { spoken: false, reason: lastError };
    }
  }

  async function stop() {
    if (runtime?.stop) await runtime.stop();
  }

  async function getStatus() {
    let runtimeStatus = null;
    try {
      if (runtime?.getStatus) runtimeStatus = await runtime.getStatus();
    } catch (error) {
      lastError = error?.message || "রানটাইম পরীক্ষা করা যায়নি।";
    }
    return {
      engine: "MYRA In-App Voice Engine",
      available: true,
      runtimeAttached: !!runtime,
      modelLoaded: !!modelInfo,
      ready: !!runtime && !!modelInfo && runtimeStatus?.ready !== false,
      loading,
      model: modelInfo,\n      selectedVoiceStyle: voiceStyles[selectedStyle],\n      availableVoiceStyles: Object.values(voiceStyles),
      reason: lastError || (!runtime
        ? "ইঞ্জিনের সংযোগ তৈরি। তোমার কণ্ঠের নমুনা থেকে প্রস্তুত করা ভয়েস মডেল পরে যোগ করতে হবে।"
        : !modelInfo ? "ভয়েস মডেল লোড করা বাকি।" : ""),
      runtime: runtimeStatus
    };
  }

  window.MyraVoiceEngine = Object.freeze({ attachRuntime, loadModel, speak, stop, getStatus, selectVoiceStyle });
  window.dispatchEvent(new CustomEvent("myra-voice-engine-ready"));
})();
