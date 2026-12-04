(function () {
  if (window.MINHAJVoiceLoaded) return;
  window.MINHAJVoiceLoaded = true;

  let enabled = true;
  let audio = null;

  const Voice = {
    enabled: true,
    enable() { enabled = true; this.enabled = true; },
    disable() { enabled = false; this.enabled = false; this.stop(); },

    async playBase64(data, mime) {
      audio = new Audio("data:" + (mime || "audio/wav") + ";base64," + data);
      const outputId = localStorage.getItem("minhajAudioOutputDevice");
      if (outputId && typeof audio.setSinkId === "function") {
        try { await audio.setSinkId(outputId); }
        catch (error) { console.warn("Audio output device:", error); }
      }
      await audio.play();
      audio.onended = () => { audio = null; };
    },

    async speak(text) {
      if (!enabled || !text) return;
      this.stop();

      const languageMode = localStorage.getItem("minhajLanguageMode") || "bn";
      const gender = localStorage.getItem("minhajCharacterGender") || "female";
      const payload = {
        text: String(text).slice(0, 3000),
        language: languageMode === "en" ? "en" : "bn",
        gender
      };
      const workerUrl = window.MINHAJGeminiChat?.getWorkerUrl?.();

      try {
        // Female voice uses ElevenLabs through the Cloudflare Worker.
        if (gender !== "male" && workerUrl) {
          const response = await fetch(workerUrl + "/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok || !data.ok) throw new Error(data.error || "ElevenLabs voice failed");
          await this.playBase64(data.audioBase64, data.audioMimeType || "audio/mpeg");
          return;
        }

        // Male desktop voice continues to use the existing Gemini TTS.
        if (window.minhajDesktop?.speak) {
          const result = await window.minhajDesktop.speak(payload);
          if (!result?.ok) throw new Error(result?.error || "Desktop voice failed");
          await this.playBase64(result.audioBase64, "audio/wav");
          return;
        }

        if (workerUrl) {
          const response = await fetch(workerUrl + "/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok || !data.ok) throw new Error(data.error || "TTS failed");
          await this.playBase64(data.audioBase64, data.audioMimeType || "audio/wav");
          return;
        }

        console.warn("Settings-এ Worker URL দাও।");
      } catch (error) {
        console.warn("Voice:", error);
      }
    },

    stop() {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio = null;
      }
      window.speechSynthesis?.cancel();
    }
  };

  window.MINHAJVoice = Voice;
  window.minhajSpeak = text => Voice.speak(text);
  window.minhajStopSpeaking = () => Voice.stop();
})();