(function () {
  if (window.MinHajSmartChat) return;

  const Chat = {
    ready: false,

    init() {
      if (!window.MinHajMemory) {
        console.error("Smart Memory not loaded");
        return false;
      }

      this.ready = true;
      console.log("MINHAJ Smart Chat Ready");
      return true;
    },

    getMemoryContext() {
      return window.MinHajMemory.buildContext();
    },

    saveConversation(userMessage, aiReply) {
      if (!this.ready) return false;

      return window.MinHajMemory.saveTurn(
        userMessage,
        aiReply
      );
    },

    getMessages() {
      return window.MinHajMemory.getHistory(20);
    },

    remember(text, category = "preference") {
      return window.MinHajMemory.remember(
        text,
        category
      );
    },

    getStats() {
      return window.MinHajMemory.getStats();
    }
  };

  window.MinHajSmartChat = Chat;

  Chat.init();
})();
