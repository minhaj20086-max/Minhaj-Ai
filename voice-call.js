/* =====================================
   MINHAJ AI - VOICE CALL ASSISTANT
   Created by Minhaj Ahmed
===================================== */

(function () {
  "use strict";

  const MinhajAIVoiceCall = {
    name: "Minhaj AI Voice Call Assistant",
    version: "1.0.0",

    isCalling: false,
    isMuted: false,
    recognition: null,
    onTranscript: null,

    isSupported() {
      return !!(
        window.SpeechRecognition ||
        window.webkitSpeechRecognition
      );
    },

    async start(onTranscript) {
      if (this.isCalling) return;

      const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

      if (!SpeechRecognition) {
        throw new Error(
          "এই ব্রাউজারে Voice Recognition সাপোর্ট নেই।"
        );
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("এই ব্রাউজারে মাইক্রোফোন অ্যাক্সেস পাওয়া যাচ্ছে না।");
      }

      // Microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });
      stream.getTracks().forEach((track) => track.stop());

      this.recognition = new SpeechRecognition();
      this.recognition.lang = "bn-BD";
      this.recognition.continuous = true;
      this.recognition.interimResults = false;

      this.onTranscript = onTranscript;
      this.isCalling = true;
      this.isMuted = false;

      this.recognition.onresult = (event) => {
        if (this.isMuted) return;

        const last = event.results[event.results.length - 1];
        if (last.isFinal) {
          const text = last[0].transcript.trim();
          if (text && this.onTranscript) {
            this.onTranscript(text);
          }
        }
      };

      this.recognition.onerror = (event) => {
        console.warn("MINHAJ AI Voice Error:", event.error);
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) this.stop();
      };

      this.recognition.onend = () => {
        if (this.isCalling && !this.isMuted && this.recognition) {
          try {
            this.recognition.start();
          } catch (error) {
            console.warn(error);
          }
        }
      };

      try {
        this.recognition.start();
      } catch (error) {
        this.isCalling = false;
        this.isMuted = false;
        this.recognition = null;
        this.onTranscript = null;
        throw error;
      }
      return "MINHAJ AI Voice Chat Started!";
    },

    mute() {
      this.isMuted = true;
      if (this.recognition) this.recognition.stop();
      return "Microphone muted";
    },

    unmute() {
      if (!this.isCalling) return;
      this.isMuted = false;
      if (this.recognition) {
        try {
          this.recognition.start();
        } catch (error) {
          console.warn(error);
        }
      }
      return "Microphone unmuted";
    },

    stop() {
      this.isCalling = false;
      this.isMuted = false;

      if (this.recognition) {
        this.recognition.onend = null;
        this.recognition.stop();
        this.recognition = null;
      }

      this.onTranscript = null;
      return "Minhaj AI Voice Call Ended!";
    },

    getStatus() {
      return {
        calling: this.isCalling,
        muted: this.isMuted,
        supported: this.isSupported()
      };
    }
  };

  window.MinhajAIVoiceCall = MinhajAIVoiceCall;
  console.log("MINHAJ AI VOICE CALL ASSISTANT READY! 🎙️");
})();
