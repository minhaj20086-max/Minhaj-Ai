/* MYRA Local Voice Engine — local-device inference only.
   Talks only to the loopback companion process. No cloud TTS/API provider is called.
*/
(() => {
  "use strict";
  if (window.MyraLocalVoice) return;
  const ENDPOINT = "http://127.0.0.1:8765/tts";
  let activeAudio = null;
  let activeUrl = null;
  const volume = () => Math.max(0, Math.min(1, Number(window.MyraSettings?.get?.().volume ?? 0.8)));
  const api = {
    async status() {
      try {
        const response = await fetch("http://127.0.0.1:8765/health", {
          method: "GET", cache: "no-store", signal: AbortSignal.timeout(2500)
        });
        if (!response.ok) return { ready:false, reason:"local-engine-unavailable" };
        return await response.json();
      } catch (_) { return { ready:false, reason:"local-engine-not-running" }; }
    },
    async speak(text) {
      const message = String(text || "").trim();
      if (!message) return false;
      api.stop();
      const response = await fetch(ENDPOINT, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({text:message}),
        cache:"no-store",
        signal:AbortSignal.timeout(180000)
      });
      if (!response.ok) {
        let detail = "স্থানীয় MYRA Voice Engine-এ সমস্যা হয়েছে";
        try { detail = (await response.json()).detail || detail; } catch (_) {}
        throw new Error(detail);
      }
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith("audio/")) throw new Error("MYRA Local Engine অডিও তৈরি করতে পারেনি");
      activeUrl = URL.createObjectURL(blob);
      activeAudio = new Audio(activeUrl);
      activeAudio.volume = volume();
      const orb = document.getElementById("voiceAnimation") || document.querySelector(".core-orb");
      activeAudio.onplay = () => {
        orb?.classList.add("active");
        window.dispatchEvent(new CustomEvent("minhaj-assistant-status",{detail:{message:"MYRA নিজের Local বাংলা Voice Engine-এ কথা বলছে"}}));
      };
      const cleanup = () => {
        orb?.classList.remove("active");
        if (activeUrl) URL.revokeObjectURL(activeUrl);
        activeAudio = null; activeUrl = null;
      };
      activeAudio.onended = cleanup;
      activeAudio.onerror = cleanup;
      await activeAudio.play();
      return true;
    },
    stop() {
      if (activeAudio) { activeAudio.pause(); activeAudio.currentTime = 0; }
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeAudio = null; activeUrl = null;
      (document.getElementById("voiceAnimation") || document.querySelector(".core-orb"))?.classList.remove("active");
    }
  };
  window.MyraLocalVoice = api;
  console.info("MYRA Local Bengali Voice Engine client ready (loopback only).");
})();