(function () {
  if (window.MINHAJGeminiChat) return;

  const STORAGE_KEY = "minhaj_english_speaking_settings";

  const GeminiChat = {
    speakingMode: false,
    level: "Beginner",

    settings: {
      mode: false,
      level: "Beginner"
    },

    init() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
          this.settings = JSON.parse(saved);
          this.speakingMode = !!this.settings.mode;
          this.level = this.settings.level || "Beginner";
        }
      } catch (error) {
        console.error("English settings load error:", error);
      }
    },

    saveSettings() {
      this.settings = {
        mode: this.speakingMode,
        level: this.level
      };

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(this.settings)
      );
    },

    setSpeakingMode(enabled) {
      this.speakingMode = !!enabled;
      this.saveSettings();

      const memory = window.MINHAJ_MEMORY;

      if (memory) {
        memory.addMemory(
          "English Speaking Partner mode: " +
          (enabled ? "Enabled" : "Disabled"),
          "learning"
        );
      }

      return this.speakingMode;
    },

    setLevel(level) {
      const allowed = [
        "Beginner",
        "Intermediate",
        "Advanced"
      ];

      if (!allowed.includes(level)) {
        throw new Error("Invalid English level");
      }

      this.level = level;
      this.saveSettings();

      const memory = window.MINHAJ_MEMORY;

      if (memory) {
        memory.addMemory(
          "English speaking level: " + level,
          "learning"
        );
      }

      return this.level;
    },

    getSpeakingSettings() {
      return {
        enabled: this.speakingMode,
        level: this.level
      };
    },

    buildSpeakingPrompt(message) {
      return `
You are MINHAJ AI, a friendly English speaking partner.

The student's English level is: ${this.level}.

Your tasks:
1. Talk naturally with the student in English.
2. Ask one simple follow-up question at a time.
3. Correct grammar and vocabulary mistakes gently.
4. Show the corrected English sentence.
5. Explain important mistakes in Bengali.
6. Teach useful new English words with Bengali meanings.
7. Encourage the student to speak more.
8. Adjust your difficulty to the student's level.

For Beginner:
Use short and simple English sentences.

For Intermediate:
Use everyday conversations and slightly advanced vocabulary.

For Advanced:
Use fluent, natural and challenging conversations.

Use this response format when corrections are needed:

Your sentence:
Correct sentence:
বাংলায় ব্যাখ্যা:
New word:
Meaning:

Then continue the conversation in English.

Student says:
${message}
`;
    },

    async sendMessage(message, options = {}) {
      if (!message || !message.trim()) {
        throw new Error("Message is empty");
      }

      const memory = window.MINHAJ_MEMORY;

      const memoryContext = memory
        ? memory.getContext()
        : "";

      const speakingMode =
        options.speakingMode !== undefined
          ? options.speakingMode
          : this.speakingMode;

      const level = options.level || this.level;

      const requestMessage = speakingMode
        ? this.buildSpeakingPrompt(message)
        : message;

      const response = await fetch(
        "/.netlify/functions/gemini-chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: requestMessage,
            memory: memoryContext,
            mode: speakingMode
              ? "english-speaking"
              : "normal",
            level: level
          })
        }
      );

      if (!response.ok) {
        throw new Error(
          "Gemini API request failed: " + response.status
        );
      }

      const data = await response.json();

      if (!data.reply) {
        throw new Error("Gemini returned no reply");
      }

      // Save useful learning progress, not every message.
      if (memory && speakingMode) {
        memory.addMemory(
          "Practiced English at " + level + " level.",
          "learning"
        );
      }

      return data.reply;
    }
  };

  GeminiChat.init();

  window.MINHAJGeminiChat = GeminiChat;

  console.log("MINHAJ Gemini Chat + English Partner Ready");
})();
