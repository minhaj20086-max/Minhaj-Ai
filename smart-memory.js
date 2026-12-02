(function () {
  if (window.MinHajMemory) return;

  const STORAGE_KEY = "minhaj_ai_smart_memory_v1";
  const MAX_MESSAGES = 100;

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

      return saved && typeof saved === "object"
        ? {
            memories: Array.isArray(saved.memories) ? saved.memories : [],
            conversations: Array.isArray(saved.conversations)
              ? saved.conversations
              : []
          }
        : { memories: [], conversations: [] };
    } catch {
      return { memories: [], conversations: [] };
    }
  }

  let data = loadData();

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  const Memory = {
    // গুরুত্বপূর্ণ তথ্য বা পছন্দ সংরক্ষণ
    remember(text, category = "general") {
      const value = String(text || "").trim();
      if (!value) return false;

      const existing = data.memories.find(
        item => item.text.toLowerCase() === value.toLowerCase()
      );

      if (existing) {
        existing.category = category;
        existing.updatedAt = new Date().toISOString();
      } else {
        data.memories.push({
          id: Date.now().toString(),
          text: value,
          category,
          createdAt: new Date().toISOString()
        });
      }

      saveData();
      return true;
    },

    // কথোপকথন সংরক্ষণ
    saveTurn(userMessage, aiReply) {
      if (!userMessage || !aiReply) return false;

      data.conversations.push({
        user: String(userMessage),
        assistant: String(aiReply),
        date: new Date().toISOString()
      });

      if (data.conversations.length > MAX_MESSAGES) {
        data.conversations = data.conversations.slice(-MAX_MESSAGES);
      }

      saveData();
      return true;
    },

    // সংরক্ষিত তথ্য দেখা
    getMemories() {
      return [...data.memories];
    },

    // আগের কথোপকথন দেখা
    getHistory(limit = 20) {
      return data.conversations.slice(-limit);
    },

    // AI-কে দেওয়ার জন্য Memory Context
    buildContext() {
      const memories = data.memories
        .map(item => "- " + item.text)
        .join("\n");

      const history = data.conversations
        .slice(-10)
        .map(item =>
          "ব্যবহারকারী: " + item.user +
          "\nMINHAJ AI: " + item.assistant
        )
        .join("\n\n");

      return `
ব্যবহারকারীর সংরক্ষিত তথ্য:
${memories || "এখনো কোনো তথ্য সংরক্ষিত নেই।"}

সাম্প্রতিক কথোপকথন:
${history || "আগের কথোপকথন নেই।"}

এই তথ্য প্রাসঙ্গিক হলে উত্তর দেওয়ার সময় ব্যবহার করবে।
      `.trim();
    },

    // নির্দিষ্ট তথ্য মুছে ফেলা
    forget(id) {
      data.memories = data.memories.filter(item => item.id !== id);
      saveData();
    },

    // সব Memory মুছে ফেলা
    clearAll() {
      data = { memories: [], conversations: [] };
      saveData();
    },

    // মোট কত তথ্য সংরক্ষিত আছে
    getStats() {
      return {
        memories: data.memories.length,
        conversations: data.conversations.length
      };
    }
  };

  window.MinHajMemory = Memory;

  console.log("MINHAJ AI Smart Memory Loaded");
})();
