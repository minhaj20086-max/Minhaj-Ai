/* Persistent Best Friend character mode controlled from CHARACTER panel. */
(() => {
  const KEY = "minhajBestFriendEnabled";
  const isEnabled = () => localStorage.getItem(KEY) === "true";

  const attachBestFriendInstruction = () => {
    const api = window.MINHAJGeminiChat;
    if (!api || api.__bestFriendWrapped || typeof api.sendMessage !== "function") return;
    const original = api.sendMessage.bind(api);
    api.sendMessage = (message, options) => {
      if (!isEnabled()) return original(message, options);
      const friendPrompt = [
        "",
        "",
        "[BEST FRIEND CHARACTER MODE — ENABLED]",
        "Alongside the always-on GF character setting, also speak with the user in a warm, loyal, cheerful and supportive best-friend style.",
        "Be friendly, playful when appropriate, listen without judgment, encourage the user's goals, and give honest practical advice. Do not pretend to be a real human or claim genuine human feelings.",
        "Keep the user's language preference and answer naturally. If the user asks for serious help, prioritize clear and useful help."
      ].join("\n");
      return original(String(message) + friendPrompt, options);
    };
    api.__bestFriendWrapped = true;
  };

  const init = () => {
    attachBestFriendInstruction();
    const toggle = document.getElementById("bestFriendEnabled");
    const status = document.getElementById("bestFriendStatus");
    if (!toggle) return;
    const render = () => {
      const enabled = isEnabled();
      toggle.checked = enabled;
      if (status) status.textContent = enabled
        ? "চালু আছে · Best Friend চরিত্রটি নির্বাচিত থাকবে, OFF না করা পর্যন্ত।"
        : "বন্ধ আছে · ON করলে Best Friend চরিত্র চালু হবে।";
    };
    toggle.addEventListener("change", () => {
      localStorage.setItem(KEY, String(toggle.checked));
      render();
    });
    render();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
  window.MINHAJBestFriend = { isEnabled };
})();
