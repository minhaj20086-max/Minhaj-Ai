(function () {
  const Memory = window.MINHAJ_MEMORY;

  if (!Memory) {
    console.error("MINHAJ Memory system not found!");
    return;
  }

  // কথোপকথন থেকে গুরুত্বপূর্ণ তথ্য মনে রাখা
  function learnFromConversation(userMessage, aiReply) {
    if (!userMessage) return;

    const message = userMessage.trim();

    // ব্যবহারকারী স্পষ্টভাবে মনে রাখতে বললে
    const rememberWords = [
      "মনে রেখো",
      "মনে রাখবে",
      "মনে রাখো",
      "remember this",
      "remember that"
    ];

    const wantsMemory = rememberWords.some(word =>
      message.toLowerCase().includes(word.toLowerCase())
    );

    if (wantsMemory) {
      const detail = message
        .replace(/মনে রেখো|মনে রাখবে|মনে রাখো|remember this|remember that/gi, "")
        .trim();

      if (detail) {
        Memory.addMemory(detail, "user-requested");
      }
    }

    // গুরুত্বপূর্ণ পছন্দ ও কাজের তথ্য
    const preferenceWords = [
      "আমার পছন্দ",
      "আমি পছন্দ করি",
      "আমি চাই",
      "আমার ভালো লাগে"
    ];

    if (preferenceWords.some(word => message.includes(word))) {
      Memory.addMemory(message, "preference");
    }

    // অসমাপ্ত কাজ শনাক্ত করা
    const taskWords = [
      "কাজ বাকি",
      "পরে করব",
      "শেষ করতে হবে",
      "অসমাপ্ত",
      "continue later"
    ];

    if (taskWords.some(word => message.toLowerCase().includes(word))) {
      Memory.saveTask(
        message,
        aiReply || "",
        "unfinished"
      );
    }
  }

  // AI-কে আগের স্মৃতি দেওয়া
  function getMemoryContext() {
    return Memory.getContext();
  }

  window.MINHAJ_LEARNING = {
    learnFromConversation,
    getMemoryContext
  };

  console.log("MINHAJ Automatic Memory Learning Ready!");
})();
