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

    // One shared context for every AI module: main chat, both teams, advisors,
    // meeting rooms and ROOM 03. Avoid appending the same memory twice.
    const sharedMemory = global.MyraMemory?.getPrompt?.(text) || "";
    const qualityRules = "MYRA-র উত্তর দেওয়ার নিয়ম: প্রশ্নের উদ্দেশ্য আগে বোঝো; প্রাসঙ্গিক স্মৃতি ও বর্তমান কথোপকথন মিলিয়ে নাও; প্রয়োজন হলে ধাপে ধাপে অভ্যন্তরীণভাবে যাচাই করে সবচেয়ে কার্যকর উত্তর দাও, কিন্তু গোপন চিন্তার খসড়া প্রকাশ করবে না। সরাসরি, পরিষ্কার, স্বাভাবিক ও বন্ধুসুলভ ভাষায় উত্তর দাও। অপ্রয়োজনীয় পুনরাবৃত্তি, দীর্ঘ ভূমিকা ও একই প্রশ্ন আবার করা এড়িয়ে চলো। তথ্য নিশ্চিত না হলে তা স্পষ্ট বলো; অনুমানকে সত্য হিসেবে বলো না। কাজের অনুরোধে আগে নিরাপদ ও বাস্তবসম্মত পরবর্তী পদক্ষেপ নির্ধারণ করো; অনুমতি ছাড়া ফাইল, সেটিংস বা বাইরের কাজ পরিবর্তন হয়েছে বলে দাবি করো না। ব্যবহারকারীর ভাষা ও পছন্দ অনুসরণ করো।";
    const finalPrompt = [prompt, sharedMemory && !prompt.includes("MYRA-র শেয়ার্ড মেমোরি") ? sharedMemory : "", qualityRules].filter(Boolean).join("\n\n");

    // Log the new message once into the shared local memory so other modules
    // can use it on their next request.
    const memoryMarker = "MYRA-র শেয়ার্ড মেমোরি";
    const cleanQuestion = text.split(memoryMarker)[0].trim();
    global.MyraMemory?.record?.("MINHAJ AI SHARED NETWORK", "BOSS / TEAM", cleanQuestion || text, "shared-message");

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

    // Keep the same processing ambience active for team/room requests that
    // call this shared bridge directly, not only the main dashboard chat.
    const processingSound = global.MinhajUISounds;
    processingSound?.startProcessing?.();
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: finalPrompt, mode: isCoding ? "coding" : "chat" }),
        signal: options && options.signal
      });
    } finally {
      processingSound?.stopProcessing?.();
    }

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
