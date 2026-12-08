/* MINHAJ AI — secure ElevenLabs TTS and AI chat proxy.
   Requires Node.js 18+. Keep all provider keys on the server only.
*/
"use strict";

const http = require("node:http");
const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.ELEVENLABS_API_KEY;
const AI_API_KEY = process.env.AI_API_KEY;
const AI_API_URL = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
const AI_MODEL = process.env.AI_MODEL || "gpt-4o-mini";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const CLOUDFLARE_MODEL = process.env.CLOUDFLARE_MODEL || "@cf/zai-org/glm-4.7-flash";
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const AI_PROVIDER = String(process.env.AI_PROVIDER || (GEMINI_API_KEY ? "gemini" : "openai")).toLowerCase();
const VOICES = {
  myra: process.env.MYRA_ELEVENLABS_VOICE_ID || "uyfkySFC5J00qZ6iLAdh",
  minhaj: process.env.MINHAJ_ELEVENLABS_VOICE_ID || "3OUAuH7CeDSQhCCijs1Y"
};
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const GITHUB_BUILD_TOKEN = process.env.GITHUB_BUILD_TOKEN;
const GITHUB_BUILD_REPO = process.env.GITHUB_BUILD_REPO || "minhaj20086-max/Minhaj-Ai";
const GITHUB_BUILD_WORKFLOW = process.env.GITHUB_BUILD_WORKFLOW || "build-windows.yml";
let lastBuildDispatchAt = 0;
const chatRateLimits = new Map();

function chatRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const entry = chatRateLimits.get(ip);
  if (!entry || now - entry.startedAt >= windowMs) {
    chatRateLimits.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > 15;
}

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

async function requestCloudflare(message, systemPrompt) {
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN) {
    throw new Error("CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are not configured on the server");
  }
  const url = "https://api.cloudflare.com/client/v4/accounts/" +
    encodeURIComponent(CLOUDFLARE_ACCOUNT_ID) + "/ai/v1/chat/completions";
  const upstream = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + CLOUDFLARE_API_TOKEN,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: CLOUDFLARE_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.7
    }),
    signal: AbortSignal.timeout(60000)
  });
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("Cloudflare Workers AI error:", upstream.status, detail.slice(0, 600));
    throw new Error("Cloudflare Workers AI request failed (" + upstream.status + ")");
  }
  const data = await upstream.json();
  const reply = data.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) throw new Error("Cloudflare Workers AI returned no text");
  return reply.trim();
}

async function requestGemini(message, systemPrompt) {
  if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured on the server");
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
    encodeURIComponent(GEMINI_MODEL) + ":generateContent?key=" + encodeURIComponent(GEMINI_API_KEY);
  const upstream = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { temperature: 0.7 }
    }),
    signal: AbortSignal.timeout(60000)
  });
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("Gemini provider error:", upstream.status, detail.slice(0, 600));
    throw new Error("Gemini provider request failed (" + upstream.status + ")");
  }
  const data = await upstream.json();
  const reply = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("").trim();
  if (!reply) throw new Error("Gemini returned no text");
  return reply;
}

async function requestGroq(message, systemPrompt) {
  if (!GROQ_API_KEY) throw new Error("GROQ_API_KEY is not configured on the server");
  const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.7
    }),
    signal: AbortSignal.timeout(60000)
  });
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("Groq provider error:", upstream.status, detail.slice(0, 600));
    throw new Error("Groq provider request failed (" + upstream.status + ")");
  }
  const data = await upstream.json();
  const reply = data.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) throw new Error("Groq returned no text");
  return reply.trim();
}

async function requestLegacyAI(message, systemPrompt) {
  if (!AI_API_KEY) throw new Error("No AI provider is configured: add Cloudflare, Gemini, or Groq credentials");
  const upstream = await fetch(AI_API_URL, {
    method: "POST",
    headers: { "Authorization": "Bearer " + AI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.7
    }),
    signal: AbortSignal.timeout(60000)
  });
  if (!upstream.ok) {
    const detail = await upstream.text();
    console.error("Legacy AI provider error:", upstream.status, detail.slice(0, 600));
    throw new Error("Legacy AI provider request failed (" + upstream.status + ")");
  }
  const data = await upstream.json();
  const reply = data.choices?.[0]?.message?.content || data.output_text || data.reply;
  if (typeof reply !== "string" || !reply.trim()) throw new Error("Legacy AI provider returned no text");
  return reply.trim();
}

async function requestAI(message) {
  const systemPrompt = "তুমি MINHAJ AI। BOSS-কে বাংলায় সহজ, সম্মানজনক ও বাস্তবসম্মতভাবে সাহায্য করবে। দেওয়া শেয়ার্ড মেমোরি ও টিমের ভূমিকা প্রাসঙ্গিক হলে ব্যবহার করবে। নিজেকে আলাদা বাহ্যিক AI সিস্টেম বলে দাবি করবে না।";
  const providers = [
    { name: "Cloudflare Workers AI", enabled: Boolean(CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN), run: () => requestCloudflare(message, systemPrompt) },
    { name: "Gemini", enabled: Boolean(GEMINI_API_KEY), run: () => requestGemini(message, systemPrompt) },
    { name: "Groq", enabled: Boolean(GROQ_API_KEY), run: () => requestGroq(message, systemPrompt) },
    { name: "Legacy AI", enabled: Boolean(AI_API_KEY), run: () => requestLegacyAI(message, systemPrompt) }
  ];
  const errors = [];
  for (const provider of providers) {
    if (!provider.enabled) continue;
    try {
      const reply = await provider.run();
      console.log("MINHAJ AI chat provider:", provider.name);
      return reply;
    } catch (error) {
      errors.push(provider.name + ": " + error.message);
      console.error(provider.name + " failed; trying next provider:", error.message);
    }
  }
  throw new Error(errors.length ? "All configured AI providers failed: " + errors.join(" | ") : "No AI provider is configured on the server");
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method === "GET" && pathname === "/health") {
    const chatConfigured = Boolean((CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN) || GEMINI_API_KEY || GROQ_API_KEY || AI_API_KEY);
    return send(res, 200, JSON.stringify({
      ok: true,
      service: "minhaj-ai",
      ttsConfigured: Boolean(API_KEY),
      chatConfigured,
      chatProvider: "cloudflare > gemini > groq > legacy",
      cloudflareConfigured: Boolean(CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN),
      cloudflareModel: CLOUDFLARE_MODEL
    }));
  }
  if (req.method === "POST" && pathname === "/api/build/windows") {
    const now = Date.now();
    if (now - lastBuildDispatchAt < 10 * 60 * 1000) {
      return send(res, 429, JSON.stringify({ error: "নিরাপত্তার জন্য ১০ মিনিটে একবার Windows Build চালানো যাবে।" }));
    }
    if (!GITHUB_BUILD_TOKEN) {
      return send(res, 503, JSON.stringify({ error: "Server-এ GITHUB_BUILD_TOKEN সেট করা হয়নি। GitHub Actions write permission প্রয়োজন।" }));
    }
    try {
      const upstream = await fetch("https://api.github.com/repos/" + GITHUB_BUILD_REPO + "/actions/workflows/" + encodeURIComponent(GITHUB_BUILD_WORKFLOW) + "/dispatches", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + GITHUB_BUILD_TOKEN,
          "Accept": "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
          "User-Agent": "MINHAJ-AI-Build-Controller"
        },
        body: JSON.stringify({ ref: "main" }),
        signal: AbortSignal.timeout(20000)
      });
      if (!upstream.ok) {
        const detail = await upstream.text();
        console.error("GitHub build dispatch failed:", upstream.status, detail.slice(0, 500));
        return send(res, 502, JSON.stringify({ error: "GitHub Build চালু করতে পারেনি (" + upstream.status + ")। Token permission ও workflow নাম যাচাই করুন।" }));
      }
      lastBuildDispatchAt = now;
      return send(res, 202, JSON.stringify({ ok: true, message: "Windows Build GitHub Actions-এ পাঠানো হয়েছে। Build শেষ হতে কয়েক মিনিট লাগতে পারে।", workflow: GITHUB_BUILD_WORKFLOW, repository: GITHUB_BUILD_REPO }));
    } catch (error) {
      console.error("GitHub build dispatch error:", error.message);
      return send(res, 502, JSON.stringify({ error: "GitHub Build request পাঠানো যায়নি।" }));
    }
  }
  if (req.method === "POST" && pathname === "/api/upgrade/plan") {
    try {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 12000) return send(res, 413, JSON.stringify({ error: "Request is too large" }));
      }
      const input = JSON.parse(raw || "{}");
      const request = String(input.request || "").trim();
      if (!request) return send(res, 400, JSON.stringify({ error: "Feature request is required" }));
      if (request.length > 5000) return send(res, 413, JSON.stringify({ error: "Feature request exceeds 5000 characters" }));
      const prompt = [
        "তুমি MINHAJ AI-এর নিরাপদ Feature Upgrade Planner।",
        "BOSS-এর অনুরোধ অনুযায়ী বিদ্যমান Windows Electron সফটওয়্যারের জন্য বাস্তবসম্মত পরিকল্পনা তৈরি করো।",
        "তুমি কোনো কোড deploy, commit, execute বা বাস্তবে ফাইল পরিবর্তন করতে পারো না। কখনো এমন দাবি করবে না।",
        "বর্তমান UI ও পুরোনো ফিচার অক্ষত রাখাকে অগ্রাধিকার দাও।",
        "API key, password, ব্যক্তিগত তথ্য চাইবে না। অজানা সক্ষমতা বা বিনামূল্যের API নিশ্চিত বলে বলবে না।",
        "বাংলায় এই শিরোনামগুলোসহ উত্তর দাও: ফিচারের নাম, কী করবে, কী কী ফাইল/অংশ বদলাতে হতে পারে, প্রয়োজনীয় API/খরচ, ঝুঁকি, পরীক্ষা, BOSS-এর অনুমতি।",
        "যদি তথ্য অপর্যাপ্ত হয়, আগে সর্বোচ্চ ২টি সংক্ষিপ্ত প্রশ্ন করো।",
        "BOSS-এর অনুরোধ: " + request
      ].join("\\n");
      const reply = await requestAI(prompt);
      return send(res, 200, JSON.stringify({ reply }));
    } catch (error) {
      console.error("Upgrade planning error:", error.message);
      const status = error.message.includes("not configured") ? 503 : 502;
      return send(res, status, JSON.stringify({ error: error.message }));
    }
  }
  if (req.method === "POST" && pathname === "/api/chat") {
    const clientIp = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
    if (chatRateLimited(clientIp)) return send(res, 429, JSON.stringify({ error: "Too many chat requests. Try again in one minute." }));
    try {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 40000) return send(res, 413, JSON.stringify({ error: "Request is too large" }));
      }
      const input = JSON.parse(raw || "{}");
      const message = String(input.message || "").trim();
      if (!message) return send(res, 400, JSON.stringify({ error: "Message is required" }));
      if (message.length > 30000) return send(res, 413, JSON.stringify({ error: "Message exceeds 30000 characters" }));
      const reply = await requestAI(message);
      return send(res, 200, JSON.stringify({ reply }));
    } catch (error) {
      console.error("AI chat error:", error.message);
      const status = error.message.includes("not configured") ? 503 : 502;
      return send(res, status, JSON.stringify({ error: error.message }));
    }
  }
  if (req.method !== "POST" || pathname !== "/api/tts") {
    return send(res, 404, JSON.stringify({ error: "Not found" }));
  }
  if (!API_KEY) return send(res, 503, JSON.stringify({ error: "ELEVENLABS_API_KEY is not configured on the server" }));

  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) return send(res, 413, JSON.stringify({ error: "Request is too large" }));
    }
    const input = JSON.parse(raw || "{}");
    const text = String(input.text || "").trim();
    const character = input.character === "minhaj" ? "minhaj" : "myra";
    if (!text) return send(res, 400, JSON.stringify({ error: "Text is required" }));
    if (text.length > 4500) return send(res, 413, JSON.stringify({ error: "Text exceeds 4500 characters" }));
    const voiceId = VOICES[character];
    const upstream = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: { "xi-api-key": API_KEY, "Content-Type": "application/json", "Accept": "audio/mpeg" },
        body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
        signal: AbortSignal.timeout(60000)
      }
    );
    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error("ElevenLabs upstream error:", upstream.status, detail.slice(0, 500));
      return send(res, 502, JSON.stringify({ error: "ElevenLabs request failed", upstreamStatus: upstream.status }));
    }
    const audio = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, {
      "Content-Type": "audio/mpeg",
      "Content-Length": audio.length,
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(audio);
  } catch (error) {
    console.error("TTS service error:", error.message);
    send(res, 500, JSON.stringify({ error: "TTS service error" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("MINHAJ AI TTS and AI chat proxy listening on port " + PORT);
});
