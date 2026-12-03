(function () {
  if (window.MinHajVoiceCommand) return;

  const VoiceCommand = {
    listening: false,

    async execute(command) {
      const text = String(command || "")
        .toLowerCase()
        .trim();

      if (!text) return "কোনো নির্দেশ পাওয়া যায়নি।";

      // Stop voice
      if (
        text.includes("কথা বলা বন্ধ") ||
        text.includes("stop speaking")
      ) {
        window.speechSynthesis?.cancel();
        return "কথা বলা বন্ধ করেছি।";
      }

      // Open Calculator
      if (text.includes("ক্যালকুলেটর")) {
        return this.openApp("calculator");
      }

      // Open Notepad
      if (text.includes("নোটপ্যাড")) {
        return this.openApp("notepad");
      }

      // Open Paint
      if (text.includes("পেইন্ট")) {
        return this.openApp("paint");
      }

      // Open File Explorer
      if (
        text.includes("ফাইল এক্সপ্লোরার") ||
        text.includes("ফাইল ম্যানেজার")
      ) {
        return this.openApp("explorer");
      }

      // Show Memory
      if (
        text.includes("আগের কথা") ||
        text.includes("মেমোরি দেখাও")
      ) {
        if (!window.MinHajMemory) {
          return "মেমোরি ফিচার চালু নেই।";
        }

        return JSON.stringify(
          window.MinHajMemory.getMemories()
        );
      }

      // Show Notes
      if (text.includes("নোট দেখাও")) {
        if (!window.MinHajNotes) {
          return "নোট ফিচার এখনো যুক্ত করা হয়নি।";
        }

        return window.MinHajNotes.getAll();
      }

      // Send other commands to AI
      if (window.MinHajAI?.sendMessage) {
        return await window.MinHajAI.sendMessage(command);
      }

      return "এই কাজটি করার জন্য AI সংযোগ এখনো যুক্ত হয়নি।";
    },

    async openApp(name) {
      if (!window.MinHajComputerControl) {
        return "Computer Control চালু নেই।";
      }

      const result =
        await window.MinHajComputerControl.open(name);

      return result.ok
        ? name + " চালু করা হয়েছে।"
        : "অ্যাপ চালু করা যায়নি: " + (result.error || "");
    }
  };

  window.MinHajVoiceCommand = VoiceCommand;

  console.log("MINHAJ Voice Command Loaded");
})();
