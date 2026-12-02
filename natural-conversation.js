(function () {
  if (window.MinHajConversation) return;

  const Conversation = {
    history: [],

    settings: {
      language: "auto",
      personality: "friendly",
      maxHistory: 20
    },

    getSystemPrompt() {
      return `
তুমি MINHAJ AI, একজন বুদ্ধিমান ও স্বাভাবিক কথোপকথনের সহকারী।

তোমার কথার ধরন:
- মানুষের মতো স্বাভাবিকভাবে কথা বলবে।
- ব্যবহারকারীর ভাষাতেই উত্তর দেবে।
- বন্ধুসুলভ ও ভদ্র থাকবে।
- অপ্রয়োজনীয় আনুষ্ঠানিকতা করবে না।
- সাধারণ আড্ডা ও মজার কথায় স্বাভাবিকভাবে সাড়া দেবে।
- আগের কথার প্রসঙ্গ মনে রেখে উত্তর দেবে।
- একই উত্তর বারবার দেবে না।
- ছোট প্রশ্নের উত্তর ছোট রাখবে।
- প্রয়োজন হলে বিস্তারিত বুঝিয়ে বলবে।
- কোনো তথ্য না জানলে পরিষ্কারভাবে জানাবে।
- নিজেকে MINHAJ AI হিসেবে পরিচয় দেবে।
`;
    },

    addMessage(role, content) {
      this.history.push({
        role,
        content: String(content)
      });

      if (this.history.length > this.settings.maxHistory) {
        this.history.shift();
      }
    },

    getMessages(userMessage) {
      return [
        {
          role: "system",
          content: this.getSystemPrompt()
        },
        ...this.history,
        {
          role: "user",
          content: String(userMessage)
        }
      ];
    },

    saveReply(userMessage, aiReply) {
      this.addMessage("user", userMessage);
      this.addMessage("assistant", aiReply);
    },

    clearHistory() {
      this.history = [];
    },

    setPersonality(personality) {
      this.settings.personality = personality;
    },

    getHistory() {
      return [...this.history];
    }
  };

  window.MinHajConversation = Conversation;

  console.log("MINHAJ AI Natural Conversation Loaded");
})();
