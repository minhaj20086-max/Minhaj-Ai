/* MYRA primary BF/TinySwara Bengali female voice runtime. */
(() => {
  "use strict";
  const endpoint = String(window.MYRA_TTS_ENDPOINT || "").replace(/\/$/, "");
  if (!endpoint || !window.MyraVoiceEngine || window.__myraRemoteVoiceAttached) return;
  window.__myraRemoteVoiceAttached = true;
  let audio = null;
  let objectUrl = null;
  const runtime = {
    async loadVoiceModel({ id }) {
      if (id !== "maya") return { ready: false, reason: "এই BF ইঞ্জিনে আপাতত Maya-ই প্রধান ইনস্টল করা কণ্ঠ; অন্য কণ্ঠের আলাদা model package নেই।" };
      const response = await fetch(endpoint + "/health", { cache: "no-store", signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error("MYRA voice server HTTP " + response.status);
      const data = await response.json();
      if (data.ok !== true || data.voice !== "BF") throw new Error("নারী কণ্ঠের মডেল এখনো প্রস্তুত নয়।");
      return { ready: true, model: { name: "tiny-swara Bengali Female (BF)", voice: "BF", hosted: true } };
    },
    async speak({ text, volume = 0.85 }) {
      let voiceSettings = {};
      try { voiceSettings = JSON.parse(localStorage.getItem("myra_settings_v1") || "{}"); } catch (_) {}
      const profiles = {
        cute:    { pitch_shift: 0.075, pitch_range: 1.08, speed: 0.91 },
        feminine:{ pitch_shift: 0.035, pitch_range: 0.96, speed: 0.88 },
        soft:    { pitch_shift: 0.055, pitch_range: 0.70, speed: 0.88 },
        sweet:   { pitch_shift: 0.020, pitch_range: 0.85, speed: 0.93 },
        clear:   { pitch_shift: 0.000, pitch_range: 1.00, speed: 0.99 },
        bright:  { pitch_shift: 0.085, pitch_range: 1.15, speed: 1.02 },
        warm:    { pitch_shift: -0.055, pitch_range: 0.78, speed: 0.90 },
        gentle:  { pitch_shift: 0.035, pitch_range: 0.62, speed: 0.86 },
        lively:  { pitch_shift: 0.105, pitch_range: 1.25, speed: 1.08 },
        mature:  { pitch_shift: -0.085, pitch_range: 0.92, speed: 0.94 },
        airy:    { pitch_shift: 0.065, pitch_range: 0.58, speed: 0.91 },
        bold:    { pitch_shift: -0.025, pitch_range: 1.18, speed: 1.04 }
      };
      const voiceProfiles = {
        soft16:  { pitch_shift: 0.02, pitch_range: 0.85, speed: 0.93 },
        young18: { pitch_shift: 0.075, pitch_range: 1.02, speed: 0.98 },
        bright20:{ pitch_shift: 0.035, pitch_range: 1.18, speed: 1.04 },
        calm24:  { pitch_shift: -0.025, pitch_range: 0.78, speed: 0.92 }
      };
      // Keep the same BF model; adjust only its delivery for clarity and conversational emotion.
      const baseProfile = profiles[voiceSettings.voicePreset] || voiceProfiles[voiceSettings.voiceProfile] || profiles.clear;
      const emotionProfiles = {
        happy:        { pitch_shift: 0.035, pitch_range: 1.10 },
        playful:      { pitch_shift: 0.055, pitch_range: 1.14 },
        affectionate: { pitch_shift: 0.025, pitch_range: 1.00 },
        sad:          { pitch_shift: -0.035, pitch_range: 0.78 },
        worried:      { pitch_shift: -0.020, pitch_range: 0.88 },
        angry:        { pitch_shift: -0.010, pitch_range: 1.10 },
        tired:        { pitch_shift: -0.025, pitch_range: 0.82 },
        neutral:      { pitch_shift: 0.000, pitch_range: 1.00 }
      };
      const emotion = window.MyraCurrentEmotion || "neutral";
      const emotionProfile = emotionProfiles[emotion] || emotionProfiles.neutral;
      const speed = Math.max(0.75, Math.min(1.05, Number(voiceSettings.speechSpeed) || 0.90));
      const requestBody = JSON.stringify({
        text: String(text || "").slice(0, 1200),
        speed,
        pitch_shift: emotionProfile.pitch_shift,
        pitch_range: emotionProfile.pitch_range
      });
      let response;
      // One short retry for transient server/model failures; never change voice.
      for (let attempt = 0; attempt < 2; attempt++) {
        response = await fetch(endpoint + "/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "audio/wav" },
          body: requestBody,
          signal: AbortSignal.timeout(90000)
        });
        if (response.ok || ![500, 502, 503, 504].includes(response.status) || attempt === 1) break;
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      if (!response.ok) {
        let detail = "HTTP " + response.status;
        try { const data = await response.json(); detail = data.detail || detail; } catch (_) {}
        throw new Error(detail);
      }
      const blob = await response.blob();
      if (!blob.size) throw new Error("ভয়েস ইঞ্জিন কোনো অডিও দেয়নি।");
      // Reuse the app's already-unlocked audio player on Android/WebView.
      // This avoids autoplay rejection after the TTS network request finishes.
      if (window.MyraAudioPlayer?.playBlob) {
        window.MyraAudioPlayer.setVolume?.(volume);
        await window.MyraAudioPlayer.playBlob(blob);
        return { spoken: true };
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      if (audio) { audio.pause(); audio.src = ""; }
      audio = new Audio(objectUrl);
      audio.volume = Math.max(0, Math.min(1, Number(volume) || 0));
      const finished = new Promise((resolve, reject) => {
        audio.addEventListener("ended", resolve, { once: true });
        audio.addEventListener("error", () => reject(new Error("অডিও চালানো যায়নি।")), { once: true });
      });
      await audio.play();
      await finished;
      return { spoken: true };
    },
    async stop() {
      if (audio) { audio.pause(); audio.currentTime = 0; }
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    },
    async getStatus() { return { ready: true, voice: "BF" }; }
  };
  window.MyraVoiceEngine.attachRuntime(runtime).then(() => window.MyraVoiceEngine.loadVoice("maya"))
    .then(status => window.dispatchEvent(new CustomEvent("myra-remote-voice-status", { detail: status })))
    .catch(error => window.dispatchEvent(new CustomEvent("myra-remote-voice-status", { detail: { ready: false, reason: error.message } })));
})();
