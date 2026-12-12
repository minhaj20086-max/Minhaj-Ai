/* MYRA online Bengali female voice runtime. Existing voice remains the fallback. */
(() => {
  "use strict";
  const endpoint = String(window.MYRA_TTS_ENDPOINT || "").replace(/\/$/, "");
  if (!endpoint || !window.MyraVoiceEngine || window.__myraRemoteVoiceAttached) return;
  window.__myraRemoteVoiceAttached = true;
  let audio = null;
  let objectUrl = null;
  const runtime = {
    async loadModel() {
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
        soft: { pitch_shift: 0.04, pitch_range: 0.75 },
        sweet: { pitch_shift: 0.02, pitch_range: 0.85 },
        clear: { pitch_shift: 0.00, pitch_range: 0.95 }
      };
      const profile = profiles[voiceSettings.voicePreset] || profiles.sweet;
      const speed = Math.max(0.75, Math.min(1.15, Number(voiceSettings.speechSpeed) || 0.93));
      const response = await fetch(endpoint + "/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "audio/wav" },
        body: JSON.stringify({
          text: String(text || "").slice(0, 1200),
          speed,
          pitch_shift: profile.pitch_shift,
          pitch_range: profile.pitch_range
        }),
        signal: AbortSignal.timeout(90000)
      });
      if (!response.ok) {
        let detail = "HTTP " + response.status;
        try { const data = await response.json(); detail = data.detail || detail; } catch (_) {}
        throw new Error(detail);
      }
      const blob = await response.blob();
      if (!blob.size) throw new Error("ভয়েস ইঞ্জিন কোনো অডিও দেয়নি।");
      // Reuse the app's already-unlocked audio player on Android/WebView.
      // This avoids autoplay rejection after the TTS network request finishes.
      if (window.MinhajElevenLabs?.playBlob) {
        window.MinhajElevenLabs.setVolume?.(volume);
        await window.MinhajElevenLabs.playBlob(blob);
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
  window.MyraVoiceEngine.attachRuntime(runtime).then(() => window.MyraVoiceEngine.loadModel())
    .then(status => window.dispatchEvent(new CustomEvent("myra-remote-voice-status", { detail: status })))
    .catch(error => window.dispatchEvent(new CustomEvent("myra-remote-voice-status", { detail: { ready: false, reason: error.message } })));
})();
