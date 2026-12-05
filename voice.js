(function () {
  if (window.MINHAJVoiceLoaded) return;
  window.MINHAJVoiceLoaded = true;

  let enabled = true;
  let audio = null;
  const voiceEvent = name => document.dispatchEvent(new CustomEvent("minhaj:voice-" + name));

  const Voice = {
    enabled: true,
    enable() { enabled = true; this.enabled = true; },
    disable() { enabled = false; this.enabled = false; this.stop(); },

    async playBase64(data, mime) {
      if (!data) throw new Error("ভয়েস অডিও পাওয়া যায়নি।");
      audio = new Audio("data:" + (mime || "audio/mpeg") + ";base64," + data);
      const outputId = localStorage.getItem("minhajAudioOutputDevice");
      if (outputId && typeof audio.setSinkId === "function") {
        try { await audio.setSinkId(outputId); }
        catch (error) { console.warn("Audio output device:", error); }
      }
      const current = audio;
      current.onended = () => { if (audio === current) audio = null; voiceEvent("end"); };
      current.onerror = () => voiceEvent("error");
      await current.play();
      voiceEvent("start");
    },

    async speak(text) {
      if (!enabled || !text) return;
      this.stop();
      const languageMode = localStorage.getItem("minhajLanguageMode") || "bn";
      const gender = "female";
      const payload = {
        text: String(text).slice(0, 3000),
        language: languageMode === "en" ? "en" : "bn",
        gender
      };
      const workerUrl = window.MINHAJGeminiChat?.getWorkerUrl?.() || "https://minhaj-ai.minhaj20086.workers.dev";
      try {
        // Electron makes the server-to-server request in the main process to avoid file:// CORS.
        if (window.minhajDesktop?.speakElevenLabs && workerUrl) {
          const result = await window.minhajDesktop.speakElevenLabs({ ...payload, workerUrl });
          if (!result?.ok) throw new Error(result?.error || "ElevenLabs voice failed");
          await this.playBase64(result.audioBase64, result.audioMimeType || "audio/mpeg");
          return;
        }
        // Browser build calls the same protected Worker endpoint.
        if (workerUrl) {
          const response = await fetch(workerUrl + "/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) throw new Error(data.error || "ElevenLabs voice failed");
          await this.playBase64(data.audioBase64, data.audioMimeType || "audio/mpeg");
          return;
        }
        console.warn("Settings-এ Cloudflare Worker URL সংরক্ষণ করো।");
      } catch (error) {
        console.warn("MINHAJ AI voice:", error);
      }
    },

    stop() {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio = null;
        voiceEvent("end");
      }
      window.speechSynthesis?.cancel();
    }
  };

  window.MINHAJVoice = Voice;
  window.minhajSpeak = text => Voice.speak(text);
  window.minhajStopSpeaking = () => Voice.stop();
})();
