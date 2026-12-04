(function () {
  if (window.MINHAJSmartChat) return;

  const Chat = {
    ready: false,
    history: [],

    init() {
      if (!window.MINHAJ_MEMORY) {
        console.error("MINHAJ Memory not loaded");
        return false;
      }

      this.history = this.getMessages(500);
      this.ready = true;
      console.log("MINHAJ Smart Chat Ready");
      return true;
    },

    getMemoryContext() {
      if (!this.ready) return "";

      return this.getMessages().map(item =>
        `User: ${item.user}\nAI: ${item.ai}`
      ).join("\n");
    },

    saveConversation(userMessage, aiReply) {
      if (!this.ready || !userMessage) return false;

      const turn = {
        user: userMessage,
        ai: aiReply || "",
        date: new Date().toISOString()
      };

      this.history.push(turn);

      try {
        localStorage.setItem(
          "minhaj_ai_chat_history",
          JSON.stringify(this.history.slice(-500))
        );
      } catch (error) {
        console.error("Chat history save error:", error);
      }

      // Automatic Memory Learning
      if (window.MINHAJ_LEARNING) {
        window.MINHAJ_LEARNING.learnFromConversation(
          userMessage,
          aiReply
        );
      }

      return true;
    },

    getMessages(limit = 20) {
      try {
        const saved = JSON.parse(
          localStorage.getItem("minhaj_ai_chat_history") || "[]"
        );

        return Array.isArray(saved)
          ? saved.slice(-limit)
          : [];
      } catch (error) {
        console.error("Chat history read error:", error);
        return [];
      }
    },

    remember(text, category = "preference") {
      if (!this.ready || !text) return false;

      return window.MINHAJ_MEMORY.addMemory(
        text,
        category
      );
    },

    getStats() {
      if (!this.ready) return null;

      return {
        conversations: this.getMessages(100).length,
        memory: window.MINHAJ_MEMORY.getContext()
      };
    }
  };

  window.MINHAJSmartChat = Chat;

  Chat.init();
})();
