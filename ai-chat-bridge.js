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
    // Detect requests to WRITE lyrics, not requests to search/play existing songs.
    const isSongwriting = !isCoding && /((গান|লিরিক্স|lyrics|song).{0,35}(লিখ|লেখ|রচ|তৈরি|বানাও|write|compos))|((লিখে|লিখে দাও|লিখে দিবে|রচনা কর|write|compose|create).{0,35}(গান|লিরিক্স|lyrics|song))/i.test(text);
    const songwritingPrompt = isSongwriting ? [
      "তুমি MYRA, BOSS-এর সৃজনশীল বাংলা গীতিকার। BOSS গান লিখতে বলেছেন—সরাসরি সম্পূর্ণ মৌলিক গানের কথা লিখবে; অকারণে আগে প্রশ্ন করবে না।",
      "BOSS নির্দিষ্ট ভাষা না বললে সাবলীল, স্বাভাবিক বাংলায় লিখবে। অনুরোধে দেওয়া বিষয়, গল্প, অনুভূতি, সম্পর্ক, শব্দ ও পছন্দকে অগ্রাধিকার দেবে।",
      "উত্তরের বিন্যাস: গানের শিরোনাম; ধরন/মুড ও আনুমানিক BPM; মুখড়া/কোরাস; অন্তরা ১; অন্তরা ২; প্রয়োজনে প্রি-কোরাস/ব্রিজ; শেষাংশ। গানের দৈর্ঘ্য অনুযায়ী স্বাভাবিক ও গাওয়ার উপযোগী লাইন লিখবে।",
      "ছন্দ, অন্ত্যমিল, আবেগ, সহজে মনে রাখার মতো কোরাস এবং গাওয়ার স্বাভাবিক প্রবাহ বজায় রাখবে। একই লাইন অকারণে বারবার লিখবে না।",
      "অনুরোধে প্রেম, বিরহ, কষ্ট, আনন্দ, দেশ, বন্ধুত্ব বা অন্য বিষয় থাকলে সেই আবহ ফুটিয়ে তুলবে। কোনো নির্দিষ্ট শিল্পীর গান হুবহু নকল বা বিদ্যমান গানের লিরিক্স পুনরুৎপাদন করবে না; নিজস্ব মৌলিক লেখা দেবে।",
      "শেষে সংক্ষেপে সুর/মেলোডি, তাল, বাদ্যযন্ত্র ও কণ্ঠের ধরন সম্পর্কে প্রস্তাব দেবে। BOSS শুধু লিরিক্স চাইলে অপ্রয়োজনীয় production plan দেবে না।",
      "শুধু গান লিখে দিলে অডিও তৈরি বা গান গাওয়া হয়েছে বলে দাবি করবে না।",
      "BOSS-এর আসল অনুরোধ: " + text
    ].join("\n") : prompt;

    // One shared context for every AI module: main chat, both teams, advisors,
    // meeting rooms and ROOM 03. Avoid appending the same memory twice.
    // Bound historical memory so the Worker never receives oversized prompts.
    let sharedMemory = String(global.MyraMemory?.getPrompt?.() || "").slice(-10000);
    try {
      const recalled = await global.MyraMemoryV2?.recall?.(text, 6);
      if (recalled?.length) sharedMemory += "\\n\\nপ্রাসঙ্গিক পুরোনো স্মৃতি (অর্থের মিল অনুযায়ী): " + JSON.stringify(recalled.map(x => ({ kind:x.kind, content:String(x.content||"").slice(0,500), at:x.createdAt })));
    } catch (memoryError) { console.warn("[MYRA] memory recall unavailable:", memoryError); }
    sharedMemory = sharedMemory.slice(-14000);
    const selectedLanguage = global.MyraSettings?.get?.().language || "bn";
    const languagePrompt = selectedLanguage === "syl"
      ? "ভাষার নিয়ম: BOSS-এর সঙ্গে স্বাভাবিক সিলেটি কথ্য ভাষায় কথা বলবে। প্রচলিত সিলেটি শব্দ ও বাক্যগঠন ব্যবহার করবে; কৃত্রিম বা অতিরঞ্জিত উপভাষা নয়। উত্তর বাংলা লিপিতে লিখবে।"
      : selectedLanguage === "en"
        ? "Language rule: Reply in clear, natural English unless BOSS asks for another language."
        : "ভাষার নিয়ম: প্রমিত, স্বাভাবিক ও সহজবোধ্য বাংলা ব্যবহার করবে। বাংলা বানান, কার-ফলা, যুক্তাক্ষর, বিরামচিহ্ন ও বাক্যগঠন শুদ্ধ রাখবে। অপ্রয়োজনীয় ইংরেজি মেশাবে না; প্রয়োজনীয় ইংরেজি শব্দের প্রচলিত বানান ব্যবহার করবে। কথ্য উত্তর সংক্ষিপ্ত, সম্পূর্ণ ও স্বাভাবিক হবে।";
    const pronunciationPrompt = [
      "উচ্চারণ ও ভাষার মান: বাংলা শব্দের প্রচলিত শুদ্ধ উচ্চারণ মাথায় রেখে বাক্য লিখবে। বানান দেখে অস্বাভাবিকভাবে অক্ষর-অক্ষর পড়ার মতো লেখা তৈরি করবে না। সংখ্যা, সময়, সংক্ষিপ্ত রূপ ও ইংরেজি নাম এমনভাবে লিখবে যাতে TTS সহজে স্বাভাবিকভাবে বলতে পারে।",
      "একই উত্তরে বাংলা, সিলেটি ও ইংরেজি অকারণে মিশাবে না। ব্যবহারকারী যে ভাষায় কথা বলছেন বা Settings-এ যে ভাষা নির্বাচিত, সেটিই অনুসরণ করবে। ব্যবহারকারী ভাষা বদলালে সঙ্গে সঙ্গে বদলাবে।",
      "BOSS-কে 'BOSS' বলবে; অক্ষর ধরে 'বি-ও-এস-এস' লিখবে না।"
    ].join("\n");
    const activePrompt = languagePrompt + "\n" + pronunciationPrompt + "\n" + songwritingPrompt;
    let finalPrompt = sharedMemory && !activePrompt.includes("MYRA-র শেয়ার্ড মেমোরি")
      ? activePrompt + "\\n\\n" + sharedMemory + "\\n\\nনেটওয়ার্ক নিয়ম: আগের কথোপকথন ও কাজকে সব টিমের যৌথ প্রেক্ষাপট হিসেবে ধরো। BOSS-এর নির্দেশ, সিদ্ধান্ত ও পছন্দ মনে রেখে নিজের নির্দিষ্ট দায়িত্ব অনুযায়ী উত্তর দাও। অন্য সদস্যের কাজ সম্পর্কে তথ্য থাকলে তা ব্যবহার করে সমন্বয় করো; তবে বাস্তবে আলাদা AI-র সঙ্গে সরাসরি যোগাযোগ হয়েছে বলে দাবি করবে না।"
      : activePrompt;
    // Keep the request below the backend's 30,000-character limit.
    if (finalPrompt.length > 28000) {
      const memoryBudget = Math.max(0, 28000 - activePrompt.length - 500);
      sharedMemory = sharedMemory.slice(-memoryBudget);
      finalPrompt = sharedMemory ? activePrompt + "\\n\\n" + sharedMemory : activePrompt;
    }
    if (finalPrompt.length > 28000) {
      finalPrompt = activePrompt.slice(0, 8000) + "\\n\\nBOSS-এর বর্তমান অনুরোধ (শেষ অংশ অগ্রাধিকার):\\n" + text.slice(-19000);
    }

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
        isSongwriting,
        prompt: activePrompt,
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
        body: JSON.stringify({ message: finalPrompt, mode: isCoding ? "coding" : (isSongwriting ? "songwriting" : "chat"), fast: !isCoding && !isSongwriting && !(options && options.fast === false) }),
        // Prevent a stalled upstream provider from leaving MYRA waiting forever.
        signal: (options && options.signal) || AbortSignal.timeout(90000)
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
    return { ok: true, isCoding, isSongwriting, reply: reply.trim() };
  }

  // Run up to two independent questions at the same time. Promise.all preserves
  // the user's question order while allowing both provider requests to overlap.
  async function askMany(messages, options) {
    const questions = Array.isArray(messages)
      ? messages.map(value => String(value || "").trim()).filter(Boolean).slice(0, 2)
      : [];
    if (!questions.length) throw new Error("প্রথমে প্রশ্ন লিখো।");
    const results = await Promise.all(questions.map(message => ask(message, options)));
    return results.map(result => result.reply);
  }

  global.MinhajAIChat = Object.assign(global.MinhajAIChat || {}, { ask, askMany });
})(window);
