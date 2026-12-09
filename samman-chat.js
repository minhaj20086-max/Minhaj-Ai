/* সম্মান — standalone chat module; isolated IDs avoid MINHAJ command input conflicts. */
(() => {
  "use strict";
  const form = document.getElementById("samman-form");
  const input = document.getElementById("samman-user-input");
  const messages = document.getElementById("samman-messages");
  if (!form || !input || !messages || form.dataset.bound === "yes") return;
  form.dataset.bound = "yes";

  function getSammanReply(inputText) {
    const text = String(inputText || "").trim().toLowerCase();
    if (["bye", "বিদায়", "যাই", "আসি"].includes(text)) {
      return "সম্মান: ভালো থাকবেন! আবার দেখা হবে।";
    }
    if (text.includes("সালাম") || text.includes("হ্যালো") || text.includes("hi") || text.includes("কেমন আছেন")) {
      return "সম্মান: ওয়ালাইকুম আসসালাম! আমি ভালো আছি। আপনি কেমন আছেন?";
    }
    if (text.includes("নাম কি") || text.includes("তুমি কে") || text.includes("কে আপনি")) {
      return "সম্মান: আমি সম্মান। আপনার সাথে কথা বলার জন্য এখানে আছি।";
    }
    return 'সম্মান: আপনি লিখেছেন "' + String(inputText).trim() + '" — বিষয়টি নিয়ে আরও কথা বলা যেতে পারে।';
  }

  function appendMessage(className, text) {
    const message = document.createElement("div");
    message.className = "samman-msg " + className;
    message.textContent = text;
    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    appendMessage("samman-user", "আপনি: " + text);
    appendMessage("samman-bot", getSammanReply(text));
    input.value = "";
    input.focus();
  });
})();
