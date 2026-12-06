/* MINHAJ AI — secure ElevenLabs TTS proxy.
   Requires Node.js 18+. Keep ELEVENLABS_API_KEY on the server only.
   Render start command: node elevenlabs-tts-server.js
   Environment:
     ELEVENLABS_API_KEY (required)
     MYRA_ELEVENLABS_VOICE_ID (optional)
     MINHAJ_ELEVENLABS_VOICE_ID (optional)
     PORT (provided by Render)
     ALLOWED_ORIGIN (optional; defaults to * for the Electron file:// app)
*/
"use strict";

const http = require("node:http");
const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.ELEVENLABS_API_KEY;
// OpenAI-compatible chat provider settings. Set AI_API_KEY in Render; never in frontend.
const AI_API_KEY = process.env.AI_API_KEY;
const AI_API_URL = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
const AI_MODEL = process.env.AI_MODEL || "gpt-4o-mini";
const VOICES = {
  myra: process.env.MYRA_ELEVENLABS_VOICE_ID || "uyfkySFC5J00qZ6iLAdh",
  minhaj: process.env.MINHAJ_ELEVENLABS_VOICE_ID || "3OUAuH7CeDSQhCCijs1Y"
};
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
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

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, JSON.stringify({ ok: true, service: "minhaj-ai", ttsConfigured: Boolean(API_KEY), chatConfigured: Boolean(AI_API_KEY) }));
  }
  if (req.method === "POST" && req.url === "/api/chat") {
    const clientIp = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
    if (chatRateLimited(clientIp)) return send(res, 429, JSON.stringify({ error: "Too many chat requests. Try again in one minute." }));
    if (!AI_API_KEY) return send(res, 503, JSON.stringify({ error: "AI_API_KEY is not configured on the server" }));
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
      const upstream = await fetch(AI_API_URL, {
        method: "POST",
        headers: { "Authorization": "Bearer " + AI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [
            { role: "system", content: "তুমি MINHAJ AI। BOSS-কে বাংলায় সহজ, সম্মানজনক ও বাস্তবসম্মতভাবে সাহায্য করবে। দেওয়া শেয়ার্ড মেমোরি ও টিমের ভূমিকা প্রাসঙ্গিক হলে ব্যবহার করবে। নিজেকে আলাদা বাহ্যিক AI সিস্টেম বলে দাবি করবে না।" },
            { role: "user", content: message }
          ],
          temperature: 0.7
        }),
        signal: AbortSignal.timeout(60000)
      });
      if (!upstream.ok) {
        const detail = await upstream.text();
        console.error("AI provider error:", upstream.status, detail.slice(0, 600));
        return send(res, 502, JSON.stringify({ error: "AI provider request failed", upstreamStatus: upstream.status }));
      }
      const data = await upstream.json();
      const reply = data.choices?.[0]?.message?.content || data.output_text || data.reply;
      if (typeof reply !== "string" || !reply.trim()) return send(res, 502, JSON.stringify({ error: "AI provider returned no text" }));
      return send(res, 200, JSON.stringify({ reply: reply.trim() }));
    } catch (error) {
      console.error("AI chat error:", error.message);
      return send(res, 500, JSON.stringify({ error: "AI chat service error" }));
    }
  }
  if (req.method !== "POST" || req.url !== "/api/tts") {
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
  console.log("MINHAJ AI ElevenLabs TTS proxy listening on port " + PORT);
});
