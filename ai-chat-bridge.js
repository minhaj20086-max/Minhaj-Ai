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

    const gf = global.MyraGFMode;
    if (gf && gf.isStopCommand(text)) {
      gf.stopContact();
      return { ok: true, isCoding: false, reply: "ঠিক আছে, BOSS। STOP — আমার সব স্বয়ংক্রিয় যোগাযোগ বন্ধ থাকবে। তুমি সরাসরি কথা বললে আমি উত্তর দেব।" };
    }
    if (gf && gf.isResumeCommand(text)) {
      gf.resumeContact();
      return { ok: true, isCoding: false, reply: "আচ্ছা BOSS, যোগাযোগের STOP বিরতি তুলে নেওয়া হলো।" };
    }

    const coding = global.MinhajAICoding;
    const isCoding = !!(coding && coding.isCodingRequest(text));
    const prompt = isCoding && typeof coding.getPrompt === "function"
      ? coding.getPrompt(text)
      : text;

    // One shared context for every AI module: main chat, both teams, advisors,
    // meeting rooms and ROOM 03. Avoid appending the same memory twice.
    const sharedMemory = [global.MyraMemory?.getPrompt?.() || "", global.MinhajFamily?.getPrompt?.() || "", global.MyraGFMode?.getPrompt?.() || ""].filter(Boolean).join("\n\n");
    const finalPrompt = sharedMemory && !prompt.includes("MYRA-র শেয়ার্ড মেমোরি")
      ? prompt + "\n\n" + sharedMemory + "\n\nনেটওয়ার্ক নিয়ম: আগের কথোপকথন ও কাজকে সব টিমের যৌথ প্রেক্ষাপট হিসেবে ধরো। BOSS-এর নির্দেশ, সিদ্ধান্ত ও পছন্দ মনে রেখে নিজের নির্দিষ্ট দায়িত্ব অনুযায়ী উত্তর দাও। অন্য সদস্যের কাজ সম্পর্কে তথ্য থাকলে তা ব্যবহার করে সমন্বয় করো; তবে বাস্তবে আলাদা AI-র সঙ্গে সরাসরি যোগাযোগ হয়েছে বলে দাবি করবে না।"
      : prompt;

    // Creator identity is a core fact for every chat and coding request.
    // If asked who created MINHAJ AI, answer bilingually and never invent another creator.
    const creatorIdentity = "\\n\\nMINHAJ AI CREATOR IDENTITY (ALWAYS FOLLOW): MINHAJ AI was created and is being developed by Minhaj Ahmed (মিনহাজ আহমেদ). If anyone asks who created, made, or developed you, answer in BOTH Bengali and English: বাংলায়: আমাকে তৈরি ও ডেভেলপ করছেন Minhaj Ahmed (মিনহাজ আহমেদ)। আমি MINHAJ AI, তাঁর তৈরি একটি AI Assistant। English: I was created and am being developed by Minhaj Ahmed. I am MINHAJ AI, his AI assistant. Do not claim a different creator, and do not claim to be human."; 
    const promptWithIdentity = finalPrompt + creatorIdentity;

    // Log the new message once into the shared local memory so other modules
    // can use it on their next request.
    const memoryMarker = "MYRA-র শেয়ার্ড মেমোরি";
    const cleanQuestion = text.split(memoryMarker)[0].trim();
    // Learn only simple, explicitly stated, low-risk preferences on this device.\n    global.MyraGFMode?.learnFromMessage?.(cleanQuestion || text);\n    global.MyraMemory?.record?.("MINHAJ AI SHARED NETWORK", "BOSS / TEAM", cleanQuestion || text, "shared-message");
    global.MinhajFamily?.recordConversation?.(cleanQuestion || text);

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
      body: JSON.stringify({ message: promptWithIdentity, mode: isCoding ? "coding" : "chat" }),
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

    global.MyraMemory?.record?.("MINHAJ AI SHARED NETWORK", "AI TEAM REPLY", reply.trim(), "shared-reply");
    return { ok: true, isCoding, reply: reply.trim() };
  }

  global.MinhajAIChat = Object.assign(global.MinhajAIChat || {}, { ask });
})(window);
