/* =====================================
   MINHAJ AI CHAT + CODING ASSISTANT BRIDGE
   Created by Minhaj Ahmed

   Load order:
   1) coding-assistant.js
   2) ai-chat-bridge.js

   Configure window.MINHAJ_AI_CHAT_ENDPOINT to a backend endpoint.
   The backend must accept POST { message } and return { reply }.
   Keep all provider API keys on the backend, never in this file.
===================================== */
(function (global) {
  "use strict";

  async function ask(message, options) {
    const text = String(message || "").trim();
    if (!text) throw new Error("প্রথমে একটি প্রশ্ন লিখো।");

    const coding = global.MinhajAICoding;
    const isCoding = !!(coding && coding.isCodingRequest(text));
    const prompt = isCoding && typeof coding.getPrompt === "function"
      ? coding.getPrompt(text)
      : text;

    const endpoint = global.MINHAJ_AI_CHAT_ENDPOINT;
    if (!endpoint) {
      return {
        ok: false,
        isCoding,
        prompt,
        reply: "AI Chat Backend এখনো সংযুক্ত করা হয়নি। Backend endpoint সেট করলে MINHAJ AI উত্তর দিতে পারবে।",
        error: "MINHAJ_AI_CHAT_ENDPOINT is not configured"
      };
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: prompt, mode: isCoding ? "coding" : "chat" }),
      signal: options && options.signal
    });

    if (!response.ok) {
      throw new Error("AI সার্ভার সমস্যা: " + (await response.text()));
    }

    const data = await response.json();
    const reply = data.reply || data.response || data.text;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("AI সার্ভার থেকে সঠিক reply পাওয়া যায়নি।");
    }

    return { ok: true, isCoding, reply: reply.trim() };
  }

  global.MinhajAIChat = Object.assign(global.MinhajAIChat || {}, { ask });
})(window);
