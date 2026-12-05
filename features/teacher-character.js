/* Persistent general Teacher character mode. */
(() => {
  const KEY = "minhajTeacherEnabled";
  const isEnabled = () => localStorage.getItem(KEY) === "true";

  const attachTeacherInstruction = () => {
    const api = window.MINHAJGeminiChat;
    if (!api || api.__teacherWrapped || typeof api.sendMessage !== "function") return;
    const original = api.sendMessage.bind(api);
    api.sendMessage = (message, options) => {
      if (!isEnabled()) return original(message, options);
      const teacherPrompt = [
        "",
        "",
        "[TEACHER CHARACTER MODE — ENABLED]",
        "Act as a patient, encouraging, knowledgeable female teacher. Teach the topic the user asks about at an appropriate beginner-friendly level unless they request an advanced explanation.",
        "Explain step by step in clear language, break difficult ideas into small parts, use practical examples and short summaries, and check understanding with one relevant question when it makes sense.",
        "If the user makes a mistake, correct it kindly and explain why. Adapt to the user's language; use Bengali explanations when they write in Bengali. Do not claim to be a real human teacher."
      ].join("\n");
      return original(String(message) + teacherPrompt, options);
    };
    api.__teacherWrapped = true;
  };

  const init = () => {
    attachTeacherInstruction();
    const toggle = document.getElementById("teacherEnabled");
    const status = document.getElementById("teacherStatus");
    if (!toggle) return;
    const render = () => {
      const enabled = isEnabled();
      toggle.checked = enabled;
      if (status) status.textContent = enabled
        ? "চালু আছে · Teacher চরিত্রটি OFF না করা পর্যন্ত চালু থাকবে।"
        : "বন্ধ আছে · ON করলে Teacher চরিত্র চালু হবে।";
    };
    toggle.addEventListener("change", () => {
      localStorage.setItem(KEY, String(toggle.checked));
      render();
    });
    render();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
  window.MINHAJTeacher = { isEnabled };
})();
