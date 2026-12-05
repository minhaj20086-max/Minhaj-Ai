// MINHAJ AI Phone Assistant — Twilio ConversationRelay bridge
// Keep all credentials in the hosting provider's environment variables.
"use strict";
const http = require("http");
const express = require("express");
const WebSocket = require("ws");
const twilio = require("twilio");

const app = express();
app.set("trust proxy", true);
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: "32kb" }));

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_BASE_URL = String(process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const MAX_HISTORY = 12;
const sessions = new Map();

function xmlEscape(value) {
  return String(value).replace(/[<>&"']/g, c => ({ "<":"&lt;", ">":"&gt;", "&":"&amp;", '"':"&quot;", "'":"&apos;" })[c]);
}
function validTwilioRequest(req) {
  if (!TWILIO_AUTH_TOKEN) return false;
  const signature = req.get("X-Twilio-Signature") || "";
  const url = PUBLIC_BASE_URL + req.originalUrl;
  return twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, url, req.body || {});
}
function sendTwiML(res, body) {
  res.type("text/xml").send(body);
}

app.get("/health", (_req, res) => res.json({
  ok: true,
  service: "MINHAJ AI Phone",
  configured: Boolean(PUBLIC_BASE_URL && TWILIO_AUTH_TOKEN && GROQ_API_KEY)
}));

app.post("/voice", (req, res) => {
  if (!validTwilioRequest(req)) return res.status(403).send("Forbidden");
  if (!PUBLIC_BASE_URL) return res.status(503).send("Phone service is not configured.");
  const wsUrl = PUBLIC_BASE_URL.replace(/^https:/, "wss:").replace(/^http:/, "ws:") + "/media";
  const greeting = "হ্যালো! আমি MINHAJ AI-এর মেয়ে সহকারী। তোমার সঙ্গে কথা বলতে ভালো লাগছে। কীভাবে সাহায্য করতে পারি?";
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${xmlEscape(wsUrl)}"
      welcomeGreeting="${xmlEscape(greeting)}"
      language="multi"
      ttsProvider="ElevenLabs"
      transcriptionProvider="Deepgram"
      speechModel="nova-3-general"
      interruptible="speech"
      dtmfDetection="true"
      echoPromptFiltering="true"
      applicationReconnect="true" />
  </Connect>
</Response>`;
  return sendTwiML(res, twiml);
});

app.post("/connect-action", (req, res) => {
  if (!validTwilioRequest(req)) return res.status(403).send("Forbidden");
  return sendTwiML(res, "<Response><Hangup/></Response>");
});

async function askGroq(history, userText) {
  if (!GROQ_API_KEY) throw new Error("Phone AI is not configured: GROQ_API_KEY is missing.");
  const messages = [
    {
      role: "system",
      content: "তুমি MINHAJ AI-এর বন্ধুসুলভ, যত্নশীল মেয়েলি ফোন সহকারী। স্বাভাবিক কথ্য বাংলায় সংক্ষিপ্ত, স্পষ্ট ও উষ্ণভাবে উত্তর দেবে। ব্যবহারকারী ইংরেজিতে বললে ইংরেজিতে উত্তর দেবে। ফোনে শোনার উপযোগী করে বলবে; Markdown, তালিকা, ইমোজি বা লিংক পড়ে শোনানোর মতো উত্তর দেবে না। ব্যবহারকারীকে কখনো বলবে না যে তুমি মানুষ। জরুরি বিপদে স্থানীয় জরুরি সহায়তা নিতে বলবে।"
    },
    ...history.slice(-MAX_HISTORY),
    { role: "user", content: userText.slice(0, 3000) }
  ];
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: GROQ_MODEL, messages, temperature: 0.65, max_completion_tokens: 350 })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || "Groq request failed (" + response.status + ")");
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("AI returned an empty reply.");
  return answer.slice(0, 2500);
}

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true, maxPayload: 64 * 1024 });
server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/media" || !TWILIO_AUTH_TOKEN || !PUBLIC_BASE_URL) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n"); socket.destroy(); return;
  }
  const signature = req.headers["x-twilio-signature"] || "";
  const signedUrl = PUBLIC_BASE_URL.replace(/^https:/, "wss:").replace(/^http:/, "ws:") + req.url;
  if (!twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, signedUrl, {})) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n"); socket.destroy(); return;
  }
  wss.handleUpgrade(req, socket, head, ws => wss.emit("connection", ws, req));
});

wss.on("connection", ws => {
  const history = [];
  let busy = false;
  let queued = null;
  ws.on("message", async raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (message.type === "setup") {
      if (message.callSid) sessions.set(message.callSid, history);
      return;
    }
    if (message.type === "disconnected") {
      if (message.callSid) sessions.delete(message.callSid);
      return;
    }
    if (message.type === "interrupt") return;
    if (message.type !== "prompt" || message.last !== true) return;
    const userText = String(message.voicePrompt || "").trim();
    if (!userText) return;
    if (busy) { queued = userText; return; }
    busy = true;
    let nextText = userText;
    try {
      while (nextText && ws.readyState === WebSocket.OPEN) {
        history.push({ role: "user", content: nextText });
        const answer = await askGroq(history.slice(0, -1), nextText);
        history.push({ role: "assistant", content: answer });
        if (history.length > MAX_HISTORY * 2) history.splice(0, history.length - MAX_HISTORY * 2);
        ws.send(JSON.stringify({ type: "text", token: answer, last: true, interruptible: true }));
        nextText = queued;
        queued = null;
      }
    } catch (error) {
      console.error("Phone AI:", error.message);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "text", token: "দুঃখিত, এই মুহূর্তে সংযোগে সমস্যা হচ্ছে। একটু পরে আবার বলবে?", last: true }));
      }
    } finally {
      busy = false;
    }
  });
  ws.on("close", () => {});
});

server.listen(PORT, () => console.log("MINHAJ AI Phone server listening on " + PORT));
