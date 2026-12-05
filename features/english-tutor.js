/* English tutor mode controlled from CHARACTER panel. */
(() => {
  const KEY = "minhajEnglishTutorEnabled";
  const isEnabled = () => localStorage.getItem(KEY) === "true";

  const attachTutorInstruction = () => {
    const api = window.MINHAJGeminiChat;
    if (!api || api.__englishTutorWrapped || typeof api.sendMessage !== "function") return;
    const original = api.sendMessage.bind(api);
    api.sendMessage = (message, options) => {
      if (!isEnabled()) return original(message, options);
      const lessonPrompt = [
        "",
        "",
        "[ENGLISH TEACHER MODE — ENABLED]",
        "You are the user's friendly, patient English teacher. Teach from absolute beginner level and continue progressively.",
        "Explain briefly in simple Bengali, but teach useful English words and sentences. In each lesson:",
        "1) teach 3 useful words with Bengali meanings and easy pronunciation hints;",
        "2) explain one tiny grammar point;",
        "3) give 2 natural everyday example sentences;",
        "4) ask exactly one short practice question and wait for the user's answer.",
        "When the user answers, gently correct mistakes, show the natural sentence, explain the correction in Bengali, and continue step by step.",
        "Keep lessons short, encouraging, practical, and suitable for a beginner. Do not overwhelm the learner. If the user asks a normal unrelated question, answer it normally but gently offer to resume the lesson."
      ].join("\n");
      return original(String(message) + lessonPrompt, options);
    };
    api.__englishTutorWrapped = true;
  };

  const init = () => {
    attachTutorInstruction();
    const toggle = document.getElementById("englishTutorEnabled");
    const status = document.getElementById("englishTutorStatus");
    if (!toggle) return;
    const render = () => {
      const enabled = isEnabled();
      toggle.checked = enabled;
      if (status) status.textContent = enabled
        ? "চালু আছে · এখন থেকে Myra ধাপে ধাপে ইংরেজি শেখাবে।"
        : "বন্ধ আছে · চালু করলে Myra ইংরেজি শেখাবে।";
    };
    toggle.addEventListener("change", () => {
      localStorage.setItem(KEY, String(toggle.checked));
      render();
    });
    render();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
  window.MINHAJEnglishTutor = { isEnabled };
})();
