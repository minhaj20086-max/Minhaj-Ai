const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
const DEFAULT_CHAT_MODEL = "gemini-2.5-flash";
const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const MAX_BODY_BYTES = 25 * 1024 * 1024;

function json(data, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin"
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  // Electron main-process requests have no browser Origin header; browser origins remain allow-listed.
  if (!origin) return "";
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",").map(value => value.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : null;
}

async function readJson(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY_BYTES) throw new Error("Request body is too large.");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    throw new Error("Request body is too large.");
  }
  try { return JSON.parse(raw); }
  catch { throw new Error("Request must contain valid JSON."); }
}

async function callGemini(model, apiKey, payload) {
  const response = await fetch(API_BASE + encodeURIComponent(model) + ":generateContent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || "Gemini request failed.";
    throw new Error(message.slice(0, 500));
  }
  return data;
}

function pcmToWavBase64(base64, mimeType) {
  const binary = atob(base64);
  const pcm = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) pcm[i] = binary.charCodeAt(i);
  if (/audio\/L16/i.test(mimeType || "")) {
    for (let i = 0; i + 1 < pcm.length; i += 2) {
      const value = pcm[i]; pcm[i] = pcm[i + 1]; pcm[i + 1] = value;
    }
  }
  const rate = Number((mimeType || "").match(/rate=(\d+)/i)?.[1] || 24000);
  const wav = new ArrayBuffer(44 + pcm.length);
  const view = new DataView(wav);
  const write = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, "RIFF"); view.setUint32(4, 36 + pcm.length, true);
  write(8, "WAVE"); write(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, "data"); view.setUint32(40, pcm.length, true);
  new Uint8Array(wav, 44).set(pcm);
  let result = "";
  const bytes = new Uint8Array(wav);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    result += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(result);
}


async function authenticate(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !env.GOOGLE_CLIENT_ID) throw new Error("Google Login configuration is missing.");
  const response = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token));
  if (!response.ok) throw new Error("Google Login token invalid বা মেয়াদ শেষ। আবার Login করো।");
  const info = await response.json();
  if (info.aud !== env.GOOGLE_CLIENT_ID || String(info.email_verified) !== "true" || !info.sub) {
    throw new Error("Google account যাচাই করা যায়নি।");
  }
  return { sub: info.sub, email: String(info.email || "").slice(0, 254) };
}

async function cloudMemory(request, env, origin) {
  if (!env.DB) return json({ error: "Cloudflare D1 binding DB সেট করা হয়নি।" }, 503, origin);
  const user = await authenticate(request, env);
  if (request.method === "GET") {
    const row = await env.DB.prepare("SELECT memory_json, updated_at FROM user_memory WHERE google_sub = ?").bind(user.sub).first();
    let memory = {};
    if (row?.memory_json) { try { memory = JSON.parse(row.memory_json); } catch { memory = {}; } }
    return json({ ok: true, memory, updatedAt: row?.updated_at || null, email: user.email }, 200, origin);
  }
  if (request.method === "PUT") {
    const body = await readJson(request);
    if (!body.memory || typeof body.memory !== "object" || JSON.stringify(body.memory).length > 80000) {
      return json({ error: "Memory data invalid or too large." }, 400, origin);
    }
    await env.DB.prepare("INSERT INTO user_memory (google_sub, email, memory_json, updated_at) VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email, memory_json=excluded.memory_json, updated_at=excluded.updated_at")
      .bind(user.sub, user.email, JSON.stringify(body.memory)).run();
    return json({ ok: true }, 200, origin);
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM user_memory WHERE google_sub = ?").bind(user.sub).run();
    return json({ ok: true }, 200, origin);
  }
  return json({ error: "Method not allowed." }, 405, origin);
}

async function chat(body, env, user) {
  const message = String(body.message || "").trim();
  if (!message || message.length > 12000) {
    return { error: "বার্তাটি খালি অথবা ১২,০০০ অক্ষরের বেশি।" , status: 400 };
  }
  let memoryData = body.memory || {};
  if (user && env.DB) {
    const row = await env.DB.prepare("SELECT memory_json FROM user_memory WHERE google_sub = ?").bind(user.sub).first();
    if (row?.memory_json) { try { memoryData = JSON.parse(row.memory_json); } catch { memoryData = {}; } }
  }
  const memory = JSON.stringify(memoryData).slice(0, 12000);
  const system = String(body.systemPrompt || "তুমি MINHAJ AI, বন্ধুসুলভ বাংলা সহকারী।").slice(0, 5000);
  const history = Array.isArray(body.history) ? body.history.slice(-16) : [];
  const contents = history
    .filter(item => item && ["user", "model"].includes(item.role) && typeof item.content === "string")
    .map(item => ({ role: item.role, parts: [{ text: item.content.slice(0, 6000) }] }));
  contents.push({ role: "user", parts: [{ text: message }] });
  const data = await callGemini(env.GEMINI_CHAT_MODEL || DEFAULT_CHAT_MODEL, env.GEMINI_API_KEY, {
    systemInstruction: {
      parts: [{ text: system + "\n\nব্যবহারকারীর স্মৃতি (প্রাসঙ্গিক হলে ব্যবহার করবে):\n" + memory }]
    },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
  });
  const reply = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("").trim();
  if (!reply) throw new Error("Gemini কোনো উত্তর দেয়নি।");
  return { reply };
}

async function speak(body, env) {
  const text = String(body.text || "").trim();
  if (!text || text.length > 3000) {
    return { error: "লেখা খালি অথবা ৩,০০০ অক্ষরের বেশি।", status: 400 };
  }
  const language = body.language === "en" ? "en" : "bn";
  const gender = body.gender === "male" ? "male" : "female";

  // User-selected ElevenLabs voices: Nanachan for female, BuntyFunny Best friend for male.
  if (env.ELEVENLABS_API_KEY) {
    const voiceId = gender === "female"
      ? "FZkK3TvQ0pjyDmT8fzIW"
      : "uyfkySFC5J00qZ6iLAdh";
    const response = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: {
          "xi-api-key": env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          language_code: language,
          voice_settings: {
            stability: 0.48,
            similarity_boost: 0.82,
            style: 0.25,
            use_speaker_boost: true
          }
        })
      }
    );
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(("ElevenLabs voice failed (" + response.status + "): " + detail).slice(0, 450));
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return { audioBase64: btoa(binary), audioMimeType: "audio/mpeg" };
  }

  // Gemini TTS is the fallback if the ElevenLabs secret is absent.
  if (!env.GEMINI_API_KEY) throw new Error("Server Gemini API key is not configured.");
  const instruction = language === "en"
    ? "Speak naturally in English with a warm, friendly " + (gender === "male" ? "masculine" : "feminine") + " voice. Read exactly as written:\\n"
    : "Speak naturally in Bengali with a warm, friendly " + (gender === "male" ? "masculine" : "feminine") + " voice. Read exactly as written:\\n";
  const voiceName = gender === "male" ? "Puck" : "Kore";
  const data = await callGemini(env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL, env.GEMINI_API_KEY, {
    contents: [{ parts: [{ text: instruction + text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
    }
  });
  const audio = data.candidates?.[0]?.content?.parts?.find(part => part.inlineData?.data)?.inlineData;
  if (!audio) throw new Error("Gemini অডিও দেয়নি।");
  return { audioBase64: pcmToWavBase64(audio.data, audio.mimeType), audioMimeType: "audio/wav" };
}

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request, env);
    if (origin === null) return json({ error: "Origin not allowed. Configure ALLOWED_ORIGINS in Worker settings." }, 403);
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    }});
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "MINHAJ AI Gemini API", elevenLabsConfigured: Boolean(env.ELEVENLABS_API_KEY), geminiConfigured: Boolean(env.GEMINI_API_KEY) }, 200, origin);
    }
    if (url.pathname === "/api/memory") {
      try { return await cloudMemory(request, env, origin); }
      catch (error) {
        const message = String(error?.message || "Authentication failed").slice(0, 300);
        return json({ error: message }, /Google Login|token invalid|যাচাই করা যায়নি/i.test(message) ? 401 : 500, origin);
      }
    }
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
    try {
      const body = await readJson(request);

      if (url.pathname === "/api/analyze-media") {
        if (!env.GEMINI_API_KEY) return json({ error: "Server Gemini API key is not configured." }, 503, origin);
        const mimeType = String(body.mimeType || "");
        const kind = body.kind === "photo" ? "photo" : "voice";
        const allowed = kind === "photo" ? /^image\/(jpeg|png|webp|gif)$/ : /^audio\/(mpeg|wav|mp4|ogg|aac|flac|webm)$/;
        const encoded = String(body.data || "");
        if (!allowed.test(mimeType) || !encoded || encoded.length > 24 * 1024 * 1024) return json({ error: "ফাইলের ধরন বা সাইজ সমর্থিত নয়। সর্বোচ্চ ১৮ MB ব্যবহার করো।" }, 400, origin);
        const question = String(body.question || "").trim().slice(0, 4000);
        const prompt = kind === "photo"
          ? "তুমি MINHAJ AI। ব্যবহারকারীর দেওয়া ছবিটি সতর্কভাবে দেখো। দৃশ্যমান বিষয়, লেখা, বস্তু ও প্রাসঙ্গিক বিবরণ বাংলায় ব্যাখ্যা করো। ছবির বাইরে কোনো তথ্য অনুমান করবে না। ব্যবহারকারীর প্রশ্ন: " + (question || "ছবিটি বর্ণনা করো।")
          : "তুমি MINHAJ AI। সংযুক্ত অডিওটি শুনে কথাগুলো যতটা সম্ভব নির্ভুলভাবে লিখে দাও (transcription), ভাষা শনাক্ত করো এবং ব্যবহারকারীর প্রশ্নের উত্তর দাও। অস্পষ্ট অংশ অনুমান না করে [অস্পষ্ট] বলো। ব্যবহারকারীর প্রশ্ন: " + (question || "এই অডিওতে কী বলা হয়েছে তা লিখে সংক্ষেপে বুঝিয়ে দাও।");
        const result = await callGemini(env.GEMINI_CHAT_MODEL || DEFAULT_CHAT_MODEL, env.GEMINI_API_KEY, {
          contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mimeType, data: encoded } }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 3000 }
        });
        const reply = result.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("").trim();
        if (!reply) throw new Error("Gemini ফাইলটি বিশ্লেষণ করতে পারেনি।");
        return json({ ok: true, reply }, 200, origin);
      }
      if (url.pathname === "/api/chat") {
        if (!env.GEMINI_API_KEY) return json({ error: "Server Gemini API key is not configured." }, 503, origin);
        let user = null;
        if (request.headers.get("Authorization")) user = await authenticate(request, env);
        const result = await chat(body, env, user);
        if (result.error) return json({ error: result.error }, result.status, origin);
        return json({ ok: true, reply: result.reply }, 200, origin);
      }
      if (url.pathname === "/api/speak") {
        const result = await speak(body, env);
        if (result.error) return json({ error: result.error }, result.status, origin);
        return json({ ok: true, audioBase64: result.audioBase64, audioMimeType: result.audioMimeType || "audio/mpeg" }, 200, origin);
      }
      return json({ error: "Not found." }, 404, origin);
    } catch (error) {
      return json({ error: String(error?.message || "Internal server error").slice(0, 500) }, 502, origin);
    }
  }
};
