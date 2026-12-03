(function () {
  if (window.MINHAJGeminiChat) return;

  const GeminiChat = {
    async sendMessage(message) {
      if (!message || !message.trim()) {
        throw new Error("Message is empty");
      }

      const memory = window.MINHAJ_MEMORY;
      const memoryContext = memory
        ? memory.getContext()
        : "";

      const response = await fetch(
        "/.netlify/functions/gemini-chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: message,
            memory: memoryContext
          })
        }
      );

      if (!response.ok) {
        throw new Error("Gemini API request failed");
      }

      const data = await response.json();

      if (!data.reply) {
        throw new Error("Gemini returned no reply");
      }

      if (window.MINHAJ_MEMORY) {
        window.MINHAJ_MEMORY.addMemory(
          "Conversation: " + message,
          "conversation"
        );
      }

      return data.reply;
    }
  };

  window.MINHAJGeminiChat = GeminiChat;

  console.log("MINHAJ Gemini Chat Ready");
})();
