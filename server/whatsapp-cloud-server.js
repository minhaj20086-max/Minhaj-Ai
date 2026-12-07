/* MINHAJ AI WhatsApp Business Cloud API webhook
 * Node.js 20+; no third-party runtime dependencies.
 * Secrets are read only from server environment variables.
 */
"use strict";
const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const {
  META_VERIFY_TOKEN,
  META_APP_SECRET,
  WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID,
  WHATSAPP_API_VERSION = "v23.0",
  MYRA_OWNER_PHONE,
  MYRA_PERMISSION_TEMPLATE,
  MYRA_AI_REPLY_URL,
  PORT = "8787",
  CONSENT_STORE_PATH = path.join(__dirname, "whatsapp-consent.json")
} = process.env;

const required = ["META_VERIFY_TOKEN", "META_APP_SECRET", "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID", "MYRA_OWNER_PHONE"];
for (const key of required) {
  if (!process.env[key]) console.warn("[MYRA WhatsApp] Missing environment variable:", key);
}
const owner = (MYRA_OWNER_PHONE || "").replace(/\D/g, "");
let consent = { owner, messages: false, calls: false, updatedAt: null };
let lastOwnerMessageAt = 0;

async function loadConsent() {
  try {
    const saved = JSON.parse(await fs.readFile(CONSENT_STORE_PATH, "utf8"));
    if (saved && saved.owner === owner) consent = { ...consent, ...saved };
  } catch (e) {
    if (e.code !== "ENOENT") console.error("Consent store read failed:", e.message);
  }
}
async function saveConsent() {
  consent.updatedAt = new Date().toISOString();
  await fs.mkdir(path.dirname(CONSENT_STORE_PATH), { recursive: true });
  await fs.writeFile(CONSENT_STORE_PATH, JSON.stringify(consent, null, 2), { mode: 0o600 });
  try { await fs.chmod(CONSENT_STORE_PATH, 0o600); } catch {}
}
function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
function verifySignature(raw, signature) {
  if (!META_APP_SECRET || !signature || !signature.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", META_APP_SECRET).update(raw).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function graphPost(endpoint, body) {
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) throw new Error("WhatsApp Cloud API credentials are not configured.");
  const response = await fetch("https://graph.facebook.com/" + WHATSAPP_API_VERSION + "/" + endpoint, {
    method: "POST",
    headers: { authorization: "Bearer " + WHATSAPP_ACCESS_TOKEN, "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Meta API " + response.status + ": " + JSON.stringify(data).slice(0, 1000));
  return data;
}
async function sendText(to, body) {
  return graphPost(WHATSAPP_PHONE_NUMBER_ID + "/messages", {
    messaging_product: "whatsapp", recipient_type: "individual", to, type: "text",
    text: { preview_url: false, body: String(body).slice(0, 4096) }
  });
}
async function sendPermissionRequest() {
  if (!owner || !MYRA_PERMISSION_TEMPLATE) throw new Error("Set MYRA_OWNER_PHONE and approved MYRA_PERMISSION_TEMPLATE first.");
  return graphPost(WHATSAPP_PHONE_NUMBER_ID + "/messages", {
    messaging_product: "whatsapp", to: owner, type: "template",
    template: { name: MYRA_PERMISSION_TEMPLATE, language: { code: "bn" } }
  });
}
function normalizeCommand(text) {
  return String(text || "").trim().toLowerCase().replace(/[.!?।]/g, "").replace(/\s+/g, " ");
}
async function handleOwnerMessage(message) {
  const from = String(message.from || "").replace(/\D/g, "");
  if (!owner || from !== owner) return;
  lastOwnerMessageAt = Date.now();
  const text = message.text?.body || message.button?.text || message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || "";
  const cmd = normalizeCommand(text);

  if (["stop", "বন্ধ", "বন্ধ করো", "সব বন্ধ"].includes(cmd)) {
    consent.messages = false; consent.calls = false; await saveConsent();
    await sendText(owner, "ঠিক আছে। MYRA-র সব WhatsApp স্বয়ংক্রিয় মেসেজ ও কল বন্ধ করা হয়েছে। আবার চালু করতে আলাদাভাবে অনুমতি দাও।");
    return;
  }
  if (["অনুমতি মেসেজ", "অনুমতি মেসেজের", "allow messages", "messages allow"].includes(cmd)) {
    consent.messages = true; await saveConsent();
    await sendText(owner, "ধন্যবাদ! তোমার WhatsApp মেসেজের উত্তর দেওয়ার অনুমতি চালু হয়েছে। কলের অনুমতি আলাদা। বন্ধ করতে STOP লিখো।");
    return;
  }
  if (["অনুমতি কল", "allow calls", "calls allow"].includes(cmd)) {
    await sendText(owner, "তোমার ইচ্ছা বুঝেছি। কিন্তু শুধু এই মেসেজ Meta-এর WhatsApp Calling permission নয়। Meta Calling API-তে আলাদা call-permission request এবং তোমার platform confirmation পাওয়ার পরই কল চালু হবে। এই সার্ভারে calling/WebRTC এখনো সংযুক্ত হয়নি।");
    return;
  }
  if (["অনুমতি দুটো", "দুটোর অনুমতি", "allow both", "allow all"].includes(cmd)) {
    consent.messages = true; await saveConsent();
    await sendText(owner, "মেসেজের অনুমতি চালু হয়েছে। কলের ইচ্ছাও বুঝেছি, তবে Meta-এর আলাদা Calling permission confirmation এবং WebRTC media setup ছাড়া কল চালু হবে না। বন্ধ করতে STOP লিখো।");
    return;
  }

  if (!consent.messages) {
    await sendText(owner, "আমি এখনো মেসেজের উত্তর দেওয়ার অনুমতি পাইনি। চালু করতে লিখো: অনুমতি মেসেজ। কলের জন্য লিখো: অনুমতি কল। দুটো একসঙ্গে: অনুমতি দুটো।");
    return;
  }
  if (!MYRA_AI_REPLY_URL) {
    await sendText(owner, "তোমার অনুমতি আছে, কিন্তু MYRA AI উত্তর সার্ভার এখনো সংযুক্ত হয়নি।");
    return;
  }
  const aiResponse = await fetch(MYRA_AI_REPLY_URL, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: String(text).slice(0, 4000), channel: "whatsapp", from: owner }),
    signal: AbortSignal.timeout(25000)
  });
  if (!aiResponse.ok) throw new Error("MYRA AI backend returned HTTP " + aiResponse.status);
  const ai = await aiResponse.json();
  const reply = ai.reply || ai.response || ai.text;
  if (typeof reply !== "string" || !reply.trim()) throw new Error("MYRA AI backend returned no reply text.");
  await sendText(owner, reply.trim());
}

async function readBody(req, limit = 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error("Payload too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") return json(res, 200, { ok: true, service: "MINHAJ AI WhatsApp webhook", messagesConsent: !!consent.messages, callsConsent: !!consent.calls });
  if (req.method === "GET" && url.pathname === "/webhook") {
    if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === META_VERIFY_TOKEN && META_VERIFY_TOKEN) {
      res.writeHead(200, { "content-type": "text/plain" }); return res.end(url.searchParams.get("hub.challenge") || "");
    }
    return json(res, 403, { error: "Webhook verification failed" });
  }
  if (req.method === "POST" && url.pathname === "/webhook") {
    let raw;
    try { raw = await readBody(req); } catch { return json(res, 413, { error: "Payload too large" }); }
    if (!verifySignature(raw, req.headers["x-hub-signature-256"])) return json(res, 401, { error: "Invalid webhook signature" });
    let payload;
    try { payload = JSON.parse(raw.toString("utf8")); } catch { return json(res, 400, { error: "Invalid JSON" }); }
    // Acknowledge quickly; process each message asynchronously after signature validation.
    json(res, 200, { received: true });
    (async () => {
      for (const entry of payload.entry || []) for (const change of entry.changes || []) {
        const value = change.value || {};
        for (const message of value.messages || []) await handleOwnerMessage(message);
        // Calling events are received here for future WebRTC signaling integration.
        // No audio session is established by this message-only starter.
        if (change.field === "calls" && consent.calls) console.log("[MYRA WhatsApp] Calling webhook event received; WebRTC media handler is not configured.");
      }
    })().catch(err => console.error("[MYRA WhatsApp] webhook processing failed:", err.message));
    return;
  }
  if (req.method === "POST" && url.pathname === "/admin/request-permission") {
    // Local/admin-only endpoint: protect with a long random key; never expose it in renderer.
    const key = process.env.MYRA_ADMIN_KEY;
    if (!key || req.headers.authorization !== "Bearer " + key) return json(res, 401, { error: "Unauthorized" });
    try { const result = await sendPermissionRequest(); return json(res, 200, { ok: true, result }); }
    catch (e) { return json(res, 502, { error: e.message }); }
  }
  return json(res, 404, { error: "Not found" });
});
loadConsent().then(() => {
  server.listen(Number(PORT), "0.0.0.0", () => console.log("[MYRA WhatsApp] listening on", PORT));
}).catch(err => { console.error(err); process.exit(1); });

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
