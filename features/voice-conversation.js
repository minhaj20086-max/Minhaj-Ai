(function () {
  if (window.MinHajVoiceConversation) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let stopping = false;
  let resultCallback = null;
  let statusCallback = null;

  const Voice = {
    start(onResult, onStatus) {
      if (!SpeechRecognition) {
        onStatus?.("এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়। Chrome ব্যবহার করে দেখো।");
        return;
      }
      if (listening) return;
      const mode = localStorage.getItem("minhajLanguageMode") === "en" ? "en" : "bn";
      resultCallback = onResult;
      statusCallback = onStatus;
      stopping = false;
      recognition = new SpeechRecognition();
      recognition.lang = mode === "en" ? "en-US" : "bn-BD";
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.onstart = () => {
        listening = true;
        statusCallback?.(mode === "en" ? "Listening..." : "শুনছি...");
      };
      recognition.onresult = event => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            const transcript = event.results[i][0]?.transcript?.trim();
            if (transcript) resultCallback?.(transcript);
          }
        }
      };
      recognition.onerror = event => {
        if (event.error !== "aborted" && event.error !== "no-speech") {
          statusCallback?.("মাইক্রোফোন সমস্যা: " + event.error);
        }
      };
      recognition.onend = () => {
        listening = false;
        const wasStopping = stopping;
        stopping = false;
        recognition = null;
        statusCallback?.(wasStopping ? (mode === "en" ? "Stopped listening" : "শোনা বন্ধ হয়েছে") : (mode === "en" ? "Listening stopped by browser" : "ব্রাউজার শোনা বন্ধ করেছে"));
      };
      try {
        recognition.start();
      } catch (error) {
        listening = false;
        recognition = null;
        statusCallback?.("মাইক্রোফোন চালু করা যায়নি: " + error.message);
      }
    },
    stop() {
      if (recognition && listening) {
        stopping = true;
        recognition.stop();
      }
    },
    isListening() {
      return listening;
    }
  };

  window.MinHajVoiceConversation = Voice;
})();