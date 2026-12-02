(function () {
  if (window.MinHajVoiceConversation) return;

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  let recognition = null;
  let listening = false;

  const Voice = {
    start(onResult, onStatus) {
      if (!SpeechRecognition) {
        onStatus?.("এই ব্রাউজারে Voice Recognition সমর্থিত নয়");
        return;
      }

      if (listening) return;

      recognition = new SpeechRecognition();
      recognition.lang = "bn-BD";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        listening = true;
        onStatus?.("শুনছি...");
      };

      recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        onResult?.(text);
      };

      recognition.onerror = (event) => {
        onStatus?.("Voice Error: " + event.error);
      };

      recognition.onend = () => {
        listening = false;
        onStatus?.("শোনা বন্ধ হয়েছে");
      };

      recognition.start();
    },

    stop() {
      if (recognition && listening) {
        recognition.stop();
      }
    },

    isListening() {
      return listening;
    }
  };

  window.MinHajVoiceConversation = Voice;

  console.log("MINHAJ Voice Conversation Loaded");
})();
