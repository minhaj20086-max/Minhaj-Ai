"use strict";
const express = require("express");
const multer = require("multer");

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 40 * 1024 * 1024 } });
const PORT = Number(process.env.PORT || 8080);
const UPSTREAM = String(process.env.ACE_STEP_API_URL || "https://ace-music-ace-step-v1-5.hf.space").replace(/\/+$/, "");
const MODEL = process.env.ACE_STEP_MODEL || "acestep-v15-base";
const API_KEY = process.env.ACE_STEP_API_KEY || "";
const MAX_WAIT_MS = Math.max(60000, Number(process.env.MUSIC_MAX_WAIT_MS || 600000));

app.disable("x-powered-by");
app.use((req, res, next) => {
  const origin = req.headers.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "1mb" }));

function upstreamHeaders(extra = {}) {
  const headers = { ...extra };
  if (API_KEY) headers["X-API-Key"] = API_KEY;
  return headers;
}
function sendError(res, status, message) {
  return res.status(status).json({ ok: false, error: String(message || "অজানা সমস্যা") });
}
function readableError(value, fallback = "অজানা সমস্যা") {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object") {
    for (const key of ["message", "detail", "error", "reason"]) {
      if (value[key] && value[key] !== value) {
        const message = readableError(value[key], "");
        if (message) return message;
      }
    }
    try { return JSON.stringify(value); } catch (_) {}
  }
  return fallback;
}
app.get("/health", (_req, res) => res.json({
  ok: true,
  service: "MYRA Music Gateway",
  engineConfigured: Boolean(UPSTREAM),
  engine: UPSTREAM ? "ACE-Step public ZeroGPU (quota-limited)" : "not-configured"
}));
app.get("/", (_req, res) => res.json({ service: "MYRA Music Gateway", health: "/health", produce: "POST /api/music/produce" }));

app.post("/api/music/produce", upload.single("audio"), async (req, res) => {
  if (!UPSTREAM) return sendError(res, 503, "AI মিউজিক GPU ইঞ্জিন এখনো সংযুক্ত হয়নি। Railway gateway প্রস্তুত; ACE_STEP_API_URL সেট করতে হবে।");
  if (!req.file) return sendError(res, 400, "একটি অডিও ফাইল পাঠাও।");
  const mode = String(req.body.mode || "lego");
  const taskType = mode === "remix" ? "cover" : "complete";
  const instruments = String(req.body.instruments || "piano, guitar, drums, bass, flute").slice(0, 500);
  const style = String(req.body.style || "Bengali melodic pop").slice(0, 500);
  const prompt = [
    "Create a polished musical arrangement for the supplied user-owned vocal recording.",
    "Preserve the original singer's vocal identity and melody as closely as possible.",
    "Add instrumental accompaniment only; do not replace or imitate the singer.",
    "Style: " + style + ". Instruments: " + instruments + ".",
    "Keep the vocal clear and forward in the mix; produce a balanced finished song."
  ].join(" ");
  try {
    const form = new FormData();
    form.append("task_type", taskType);
    form.append("caption", prompt);
    form.append("prompt", prompt);
    form.append("global_caption", prompt);
    form.append("instruction", "Complete the input track with an instrumental accompaniment while keeping the supplied vocal intact as much as possible.");
    form.append("thinking", "true");
    form.append("audio_format", "mp3");
    form.append("vocal_language", "bn");
    form.append("model", MODEL);
    form.append("src_audio", new Blob([req.file.buffer], { type: req.file.mimetype || "audio/mpeg" }), req.file.originalname || "vocal-audio");
    const created = await fetch(UPSTREAM + "/v1/music/generate", {
      method: "POST", headers: upstreamHeaders(), body: form
    });
    const createdText = await created.text();
    let createdJson = {};
    try { createdJson = createdText ? JSON.parse(createdText) : {}; } catch (_) { createdJson = { detail: createdText }; }
    if (!created.ok) {
      const detail = readableError(createdJson.detail || createdJson.error || createdJson.message, createdText || "ফ্রি AI মিউজিক সার্ভার এখন ব্যস্ত বা সীমায় পৌঁছেছে।");
      console.error("ACE-Step create rejected", created.status, detail);
      return sendError(res, 502, "মিউজিক ইঞ্জিন HTTP " + created.status + " দিয়েছে: " + detail);
    }
    const taskId = createdJson?.job_id || createdJson?.data?.job_id || createdJson?.data?.task_id || createdJson?.task_id;
    if (!taskId) return sendError(res, 502, "AI ইঞ্জিন task ID দেয়নি।");
    const startedAt = Date.now();
    let completed = null;
    while (Date.now() - startedAt < MAX_WAIT_MS) {
      await new Promise(resolve => setTimeout(resolve, 4000));
      const poll = await fetch(UPSTREAM + "/v1/jobs/" + encodeURIComponent(taskId), {
        method: "GET", headers: upstreamHeaders()
      });
      const pollJson = await poll.json().catch(() => ({}));
      if (!poll.ok) throw new Error(pollJson.detail || "AI task status পাওয়া যায়নি।");
      if (pollJson.status === "failed" || Number(pollJson?.data?.status) === 2) {
        throw new Error(readableError(pollJson.error || pollJson.detail, "AI মিউজিক তৈরি ব্যর্থ হয়েছে।"));
      }
      if (pollJson.status === "succeeded" || Number(pollJson?.data?.status) === 1) {
        completed = pollJson;
        break;
      }
    }
    if (!completed) return res.status(202).json({ ok: false, pending: true, taskId, message: "গান তৈরির কাজ চলছে। পরে আবার ফলাফল দেখুন।" });
    const result = completed.result || completed.data?.result || {};
    const audioPath = result.first_audio_path || result.audio_paths?.[0] || result.file || result.audio_url || result.audio_path;
    if (!audioPath) return sendError(res, 502, "AI গান তৈরি করেছে, কিন্তু অডিও ফাইলের ঠিকানা পাওয়া যায়নি।");
    const audioUrl = new URL(audioPath, UPSTREAM);
    if (audioUrl.origin !== new URL(UPSTREAM).origin) return sendError(res, 502, "AI ইঞ্জিনের অডিও ঠিকানা নিরাপদ নয়।");
    const audioResponse = await fetch(audioUrl, { headers: upstreamHeaders() });
    if (!audioResponse.ok) return sendError(res, 502, "তৈরি গান ডাউনলোড করা যায়নি।");
    res.setHeader("Content-Type", audioResponse.headers.get("content-type") || "audio/mpeg");
    res.setHeader("Content-Disposition", 'attachment; filename="myra-finished-song.mp3"');
    res.setHeader("Cache-Control", "no-store");
    const bytes = Buffer.from(await audioResponse.arrayBuffer());
    return res.send(bytes);
  } catch (error) {
    console.error("music-production-error", error);
    return sendError(res, 502, readableError(error && error.message, "গান তৈরি করতে সমস্যা হয়েছে।"));
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("MYRA Music Gateway listening on " + PORT));
