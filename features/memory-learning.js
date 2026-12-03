(function () {
  if (window.MINHAJ_LEARNING) return;

  const Memory = window.MINHAJ_MEMORY;

  if (!Memory) {
    console.error("MINHAJ Memory not loaded");
    return;
  }

  function learnFromConversation(userMessage, aiReply) {
    if (!userMessage) return false;

    const message = userMessage.trim();

    // Explicit memory request
    const rememberWords = [
      "মনে রেখো",
      "মনে রাখো",
      "মনে রাখবে",
      "remember this",
      "remember that"
    ];

    const wantsMemory = rememberWords.some(word =>
      message.toLowerCase().includes(word.toLowerCase())
    );

    if (wantsMemory) {
      const detail = message
        .replace(
          /মনে রেখো|মনে রাখো|মনে রাখবে|remember this|remember that/gi,
          ""
        )
        .trim();

      if (detail) {
        Memory.addMemory(detail, "user-requested");
      }
    }

    // Learn user preferences
    const preferenceWords = [
      "আমি পছন্দ করি",
      "আমার পছন্দ",
      "আমি চাই",
      "আমার ভালো লাগে"
    ];

    if (preferenceWords.some(word => message.includes(word))) {
      Memory.addMemory(message, "preference");
    }

    // Save unfinished tasks
    const taskWords = [
      "কাজ বাকি",
      "পরে করব",
      "শেষ করতে হবে",
      "অসমাপ্ত",
      "continue later"
    ];

    if (taskWords.some(word =>
      message.toLowerCase().includes(word.toLowerCase())
    )) {
      Memory.saveTask(
        message,
        aiReply || "",
        "unfinished"
      );
    }

    return true;
  }

  window.MINHAJ_LEARNING = {
    learnFromConversation,
    getMemoryContext() {
      return Memory.getContext();
    }
  };

  console.log("MINHAJ Automatic Learning Ready!");
})();
