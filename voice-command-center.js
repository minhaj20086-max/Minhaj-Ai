/* MINHAJ AI Voice Command Center
 * Browser voice-command router. Connect feature callbacks with register().
 */
(() => {
  "use strict";

  const MinhajAIVoiceCommandCenter = {
    recognition: null,
    listening: false,
    commands: {},
    features: [
      { name: "dashboard", title: "ড্যাশবোর্ড", words: ["ড্যাশবোর্ড", "dashboard", "হোম", "home"] },
      { name: "voice", title: "ভয়েস অ্যাসিস্ট্যান্ট", words: ["ভয়েস", "কথা বলো", "voice", "assistant"] },
      { name: "music", title: "মিউজিক প্লেয়ার", words: ["গান", "মিউজিক", "music", "গান চালাও"] },
      { name: "settings", title: "সেটিংস", words: ["সেটিংস", "settings", "সেটিং"] },
      { name: "memory", title: "মেমোরি", words: ["মেমোরি", "memory", "ফাইল"] },
      { name: "help", title: "সাহায্য", words: ["সাহায্য", "হেল্প", "help", "কমান্ড"] }
    ],

    init() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.lang = "bn-BD";
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.onstart = () => {
          this.listening = true;
          this.status("শুনছি, বলো কী করতে হবে।");
        };
        this.recognition.onend = () => {
          this.listening = false;
          this.emitStatus();
        };
        this.recognition.onerror = (event) => {
          this.listening = false;
          this.status("ভয়েস ইনপুটে সমস্যা হয়েছে: " + (event.error || "unknown"));
        };
        this.recognition.onresult = (event) => {
          const text = event.results[event.results.length - 1][0].transcript;
          this.handle(text);
        };
      }
      this.emitStatus();
      return this;
    },

    status(message) {
      const detail = { message, listening: this.listening, supported: !!this.recognition };
      window.dispatchEvent(new CustomEvent("minhaj-ai:voice-command-status", { detail }));
      const node = document.querySelector("[data-minhaj-voice-status]");
      if (node) node.textContent = message;
    },

    emitStatus() {
      window.dispatchEvent(new CustomEvent("minhaj-ai:voice-command-state", {
        detail: { listening: this.listening, supported: !!this.recognition }
      }));
    },

    start() {
      if (!this.recognition) {
        this.status("এই ব্রাউজারে ভয়েস কমান্ড সমর্থিত নয়। Chrome বা Edge ব্যবহার করো।");
        return false;
      }
      if (!this.listening) {
        try { this.recognition.start(); }
        catch (error) { this.status("ভয়েস চালু করা যায়নি: " + error.message); return false; }
      }
      return true;
    },

    stop() {
      if (this.recognition && this.listening) this.recognition.stop();
    },

    register(featureName, callback) {
      if (typeof callback !== "function") throw new TypeError("callback must be a function");
      this.commands[featureName] = callback;
    },

    handle(commandText) {
      const text = String(commandText || "").trim().toLocaleLowerCase("bn-BD");
      if (!text) {
        this.status("কোনো কমান্ড পাওয়া যায়নি। আবার বলো।");
        return;
      }

      if (text.includes("বন্ধ") || text.includes("থামো") || text.includes("stop")) {
        this.stop();
        this.status("ভয়েস কমান্ড বন্ধ করা হয়েছে।");
        return;
      }

      // Find requested feature
      const feature = this.features.find(item =>
        item.words.some(word => text.includes(word))
      );

      if (feature) {
        this.launch(feature);
        return;
      }

      this.status("কমান্ডটি বুঝতে পারিনি। আবার বলো।");
    },

    launch(feature) {
      this.status(feature.title + " চালু করার চেষ্টা করছি।");

      const callback = this.commands[feature.name];
      if (callback) callback();

      // Notify MINHAJ AI's main application
      window.dispatchEvent(
        new CustomEvent("minhaj-ai:launch-feature", {
          detail: { name: feature.name, title: feature.title }
        })
      );

      // Optional integration with the main app
      if (typeof window.MinhajAIFeatureLauncher === "function") {
        window.MinhajAIFeatureLauncher(feature.name);
      }
    }
  };

  window.MinhajAIVoiceCommandCenter = MinhajAIVoiceCommandCenter.init();
  console.log("🎙️ MINHAJ AI Voice Command Center Loaded!");
})();
