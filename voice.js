(function () {
  if (window.MINHAJVoiceLoaded) return;
  window.MINHAJVoiceLoaded = true;

  const VOICE_STORAGE_KEY = "minhajVoiceOutputEnabled";
  let enabled = true;
  try { enabled = localStorage.getItem(VOICE_STORAGE_KEY) !== "false"; } catch (_) { enabled = true; }
  let audio = null;
  const voiceEvent = name => document.dispatchEvent(new CustomEvent("minhaj:voice-" + name));

  function chooseLocalVoice(languageMode) {
    const voices = window.speechSynthesis?.getVoices?.() || [];
    if (!voices.length) return null;
    const language = languageMode === "en" ? "en" : "bn";
    const candidates = voices.filter(v => (v.lang || "").toLowerCase().startsWith(language));
    const pool = candidates.length ? candidates : voices;
    // Voice gender metadata is not standardized. Prefer clearly female-labelled voices,
    // then Bengali voices; the actual voice available depends on Windows/browser installs.
    const female = pool.find(v => /female|woman|zira|heera|susan|samantha|karen|aria|jenny|google.*(female|বাংলা)/i.test(v.name || ""));
    if (female) return female;
    if (candidates.length) return candidates.find(v => /bn-bd/i.test(v.lang || "")) || candidates[0];
    return voices.find(v => /female|woman|zira|heera|susan|samantha|karen|aria|jenny/i.test(v.name || "")) || voices[0];
  }

  const Voice = {
    enabled,
    enable() {
      enabled = true;
      this.enabled = true;
      try { localStorage.setItem(VOICE_STORAGE_KEY, "true"); } catch (_) {}
    },
    disable() {
      enabled = false;
      this.enabled = false;
      try { localStorage.setItem(VOICE_STORAGE_KEY, "false"); } catch (_) {}
      this.stop();
    },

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

    speak(text) {
      if (!enabled || !text) return;
      this.stop();
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        console.warn("এই কম্পিউটারে built-in speech synthesis পাওয়া যায়নি।");
        voiceEvent("error");
        return;
      }
      const languageMode = localStorage.getItem("minhajLanguageMode") || "bn";
      const utterance = new SpeechSynthesisUtterance(String(text).slice(0, 3000));
      utterance.lang = languageMode === "en" ? "en-US" : "bn-BD";
      utterance.rate = 0.96;
      utterance.pitch = 1.08;
      const voice = chooseLocalVoice(languageMode);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || utterance.lang;
      }
      utterance.onstart = () => voiceEvent("start");
      utterance.onend = () => voiceEvent("end");
      utterance.onerror = event => {
        console.warn("MINHAJ local voice:", event.error);
        voiceEvent("error");
      };
      window.speechSynthesis.speak(utterance);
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
  if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => {
    // Refreshing the voice list makes newly installed Windows voices available.
    window.speechSynthesis.getVoices();
  };
})();
