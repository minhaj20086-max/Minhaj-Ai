/* MINHAJ AI — secure ElevenLabs TTS proxy.
   Requires Node.js 18+. Keep ELEVENLABS_API_KEY on the server only.
   Environment:
     ELEVENLABS_API_KEY (required)
     ELEVENLABS_VOICE_ID (required default voice)
     MYRA_ELEVENLABS_VOICE_ID (optional)
     MINHAJ_ELEVENLABS_VOICE_ID (optional)
     PORT (optional, default 8787)
     ALLOWED_ORIGIN (optional; set to your dashboard origin)
*/
"use strict";
const http = require("node:http");

const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.ELEVENLABS_API_KEY;
const DEFAULT_VOICE = process.env.ELEVENLABS_VOICE_ID;
const VOICES = {
  myra: process.env.MYRA_ELEVENLABS_VOICE_ID || "uyfkySFC5J00qZ6iLAdh",
  minhaj: process.env.MINHAJ_ELEVENLABS_VOICE_ID || "3OUAuH7CeDSQhCCijs1Y"
};
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Access-Control-Allow-Origin": ALLOWED_ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (req.method !== "POST" || req.url !== "/api/tts") return send(res, 404, JSON.stringify({ error: "Not found" }));
  if (!API_KEY || !DEFAULT_VOICE) return send(res, 503, JSON.stringify({ error: "Server voice credentials are not configured" }));
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) return send(res, 413, JSON.stringify({ error: "Text is too long" }));
    }
    const input = JSON.parse(raw || "{}");
    const text = String(input.text || "").trim();
    const character = input.character === "minhaj" ? "minhaj" : "myra";
    if (!text) return send(res, 400, JSON.stringify({ error: "Text is required" }));
    if (text.length > 4500) return send(res, 413, JSON.stringify({ error: "Text exceeds 4500 characters" }));
    const voiceId = VOICES[character];
    const upstream = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128", {
      method: "POST",
      headers: { "xi-api-key": API_KEY, "Content-Type": "application/json", "Accept": "audio/mpeg" },
      body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" })
    });
    if (!upstream.ok) {
      const detail = await upstream.text();
      return send(res, upstream.status, JSON.stringify({ error: "ElevenLabs request failed", detail: detail.slice(0, 1000) }));
    }
    const audio = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": audio.length, "Access-Control-Allow-Origin": ALLOWED_ORIGIN, "Cache-Control": "no-store" });
    res.end(audio);
  } catch (error) {
    send(res, 500, JSON.stringify({ error: "TTS service error", detail: error.message }));
  }
});
server.listen(PORT, () => console.log("MINHAJ AI ElevenLabs TTS proxy listening on port " + PORT));
