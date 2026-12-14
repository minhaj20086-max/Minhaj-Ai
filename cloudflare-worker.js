/**
 * MINHAJ AI — Cloudflare Workers free-first AI backend.
 * Free Worker request limits and Workers AI daily neuron allocation apply.
 * Optional ElevenLabs TTS is enabled only when server secrets are configured.
 */
const MODEL = "@cf/zai-org/glm-4.7-flash";
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 25;
const counters = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  }});
}
function rateLimited(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  let item = counters.get(ip);
  if (!item || now - item.start >= WINDOW_MS) item = { start: now, count: 0 };
  item.count++;
  counters.set(ip, item);
  if (counters.size > 5000) {
    for (const [key, value] of counters) if (now - value.start >= WINDOW_MS) counters.delete(key);
  }
  return item.count > MAX_PER_WINDOW;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "access-control-max-age": "86400"
    }});
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "MINHAJ AI Free Backend", chatConfigured: !!env.AI, ttsConfigured: !!env.ELEVENLABS_API_KEY, model: MODEL, voiceFallback: "device speech synthesis" });
    }
    if (request.method === "POST" && url.pathname === "/api/youtube-research") {
      if (rateLimited(request)) return json({ ok: false, error: "Free server rate limit reached. একটু পরে আবার চেষ্টা করুন।" }, 429);
      if (!env.YOUTUBE_API_KEY) return json({ ok: false, error: "YOUTUBE_API_KEY সার্ভারে সেট করা নেই।" }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "Invalid JSON request" }, 400); }
      const channelUrl = String(body.channelUrl || "").trim().slice(0, 500);
      const query = String(body.query || "cartoon animation").trim().slice(0, 120);
      if (!/^https?:\\/\\/(www\\.)?(youtube\\.com|youtu\\.be)\\//i.test(channelUrl)) return json({ ok: false, error: "সঠিক YouTube channel URL দিন।" }, 400);
      try {
        const parsed = new URL(channelUrl);
        const parts = parsed.pathname.split("/").filter(Boolean);
        const handle = parts.find(part => part.startsWith("@"));
        const channelId = parts[0] === "channel" && parts[1] ? parts[1] : "";
        const username = parts[0] === "user" && parts[1] ? parts[1] : "";
        let channel = null;
        if (channelId || handle || username) {
          const params = new URLSearchParams({ part: "snippet,statistics", key: env.YOUTUBE_API_KEY });
          if (channelId) params.set("id", channelId);
          else if (handle) params.set("forHandle", handle.slice(1));
          else params.set("forUsername", username);
          const response = await fetch("https://www.googleapis.com/youtube/v3/channels?" + params.toString());
          const data = await response.json();
          if (!response.ok) throw new Error(data?.error?.message || "Channel lookup failed");
          const item = data.items?.[0];
          if (item) channel = {
            title: item.snippet?.title || "",
            description: (item.snippet?.description || "").slice(0, 700),
            subscriberCount: item.statistics?.hiddenSubscriberCount ? "গোপন" : Number(item.statistics?.subscriberCount || 0),
            videoCount: Number(item.statistics?.videoCount || 0),
            viewCount: Number(item.statistics?.viewCount || 0)
          };
        }
        const publishedAfter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const searchParams = new URLSearchParams({
          part: "snippet", type: "video", maxResults: "10", q: query,
          order: "viewCount", publishedAfter, regionCode: "BD", key: env.YOUTUBE_API_KEY
        });
        const searchResponse = await fetch("https://www.googleapis.com/youtube/v3/search?" + searchParams.toString());
        const searchData = await searchResponse.json();
        if (!searchResponse.ok) throw new Error(searchData?.error?.message || "YouTube search failed");
        const ids = (searchData.items || []).map(item => item.id?.videoId).filter(Boolean);
        let stats = {};
        if (ids.length) {
          const statParams = new URLSearchParams({ part: "statistics", id: ids.join(","), key: env.YOUTUBE_API_KEY });
          const statResponse = await fetch("https://www.googleapis.com/youtube/v3/videos?" + statParams.toString());
          const statData = await statResponse.json();
          if (statResponse.ok) for (const item of statData.items || []) stats[item.id] = item.statistics?.viewCount || "0";
        }
        const trends = (searchData.items || []).filter(item => item.id?.videoId).map(item => ({
          videoId: item.id.videoId,
          title: item.snippet?.title || "",
          channel: item.snippet?.channelTitle || "",
          publishedAt: item.snippet?.publishedAt || "",
          viewCount: Number(stats[item.id.videoId] || 0)
        }));
        return json({ ok: true, channel, trends, scope: "Bangladesh recent seven-day search sample" });
      } catch (error) {
        console.error("YouTube research failed:", error?.message || error);
        return json({ ok: false, error: error?.message || "YouTube research service unavailable" }, 502);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/youtube-search") {
      if (rateLimited(request)) return json({ ok: false, error: "Free server rate limit reached. একটু পরে আবার চেষ্টা করুন।" }, 429);
      if (!env.YOUTUBE_API_KEY) return json({ ok: false, error: "YouTube Data API key is not configured on the server." }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: "Invalid JSON request" }, 400); }
      const query = String(body.query || "").trim().slice(0, 180);
      if (!query) return json({ ok: false, error: "গানের নাম লিখুন।" }, 400);
      try {
        const params = new URLSearchParams({
          part: "snippet", type: "video", maxResults: "8", q: query, key: env.YOUTUBE_API_KEY
        });
        const upstream = await fetch("https://www.googleapis.com/youtube/v3/search?" + params.toString());
        const data = await upstream.json();
        if (!upstream.ok) {
          const reason = data?.error?.errors?.[0]?.reason || "YouTube API request failed";
          return json({ ok: false, error: reason }, upstream.status === 403 ? 429 : 502);
        }
        const items = (Array.isArray(data.items) ? data.items : []).map(item => ({
          videoId: item?.id?.videoId,
          title: item?.snippet?.title || "YouTube video",
          channel: item?.snippet?.channelTitle || "",
          thumbnail: item?.snippet?.thumbnails?.medium?.url || item?.snippet?.thumbnails?.default?.url || ""
        })).filter(item => item.videoId);
        return json({ ok: true, items });
      } catch (error) {
        console.error("YouTube Data API search failed:", error?.message || error);
        return json({ ok: false, error: "YouTube search service is temporarily unavailable." }, 502);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/image-generation") {
      if (rateLimited(request)) return json({ ok: false, error: "Free server rate limit reached. একটু পরে আবার চেষ্টা করুন।" }, 429);
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 5000) return json({ ok: false, error: "Image prompt too large" }, 413);
        body = JSON.parse(raw || "{}");
      } catch { return json({ ok: false, error: "Invalid JSON request" }, 400); }
      const prompt = String(body.prompt || "").trim().slice(0, 1200);
      if (!prompt) return json({ ok: false, error: "ছবির বর্ণনা লিখুন।" }, 400);
      if (!env.AI) return json({ ok: false, error: "Workers AI binding is not configured" }, 503);
      try {
        const result = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {
          prompt: "Create an original, polished, visually coherent image. " + prompt,
          steps: 4
        });
        if (!result?.image) throw new Error("Image model returned no image data");
        const binary = atob(result.image);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        return new Response(bytes, { status: 200, headers: {
          "content-type": "image/jpeg",
          "access-control-allow-origin": "*",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff"
        }});
      } catch (error) {
        console.error("Image generation failed:", error?.message || error);
        return json({ ok: false, error: "ছবি তৈরি করা যায়নি। Workers AI free quota বা image model availability পরীক্ষা করুন।" }, 503);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/dashboard-from-image") {
      if (rateLimited(request)) return json({ ok: false, error: "Free server rate limit reached. একটু পরে আবার চেষ্টা করুন।" }, 429);
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 5_000_000) return json({ ok: false, error: "ছবিটি বড়। ৪ MB-এর মধ্যে JPG/PNG পাঠাও।" }, 413);
        body = JSON.parse(raw || "{}");
      } catch { return json({ ok: false, error: "ছবির request সঠিক নয়।" }, 400); }
      const image = String(body.image || "");
      const instruction = String(body.instruction || "").trim().slice(0, 1200);
      if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(image)) {
        return json({ ok: false, error: "JPG, PNG বা WebP ছবি পাঠাও।" }, 400);
      }
      if (!env.AI) return json({ ok: false, error: "Workers AI binding is not configured" }, 503);
      try {
        const result = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
          messages: [
            { role: "system", content: "You are MYRA, a senior frontend engineer. Inspect the supplied dashboard screenshot and create a responsive, mobile-first dashboard that closely matches its visual layout, colors, spacing, typography, cards, navigation and controls. Return ONLY a complete standalone HTML document with embedded CSS and minimal vanilla JavaScript. No markdown fences, no explanations, no external libraries, no network calls, no tracking, no credential collection, and no requests for permissions. Use accessible buttons and safe placeholder content. Do not claim that controls connect to real services. Keep all generated code self-contained." },
            { role: "user", content: "Build a new dashboard based on this screenshot. " + (instruction || "Match the screenshot as closely as possible.") }
          ],
          image,
          max_tokens: 3500,
          temperature: 0.2
        });
        let html = String(result?.response || result?.result?.response || "").trim();
        html = html.replace(/^```(?:html)?\s*/i, "").replace(/\s*```$/, "");
        if (!html || !/<html[\s>]|<!doctype html/i.test(html)) throw new Error("Vision model did not return a complete HTML page");
        return json({ ok: true, html, model: "@cf/meta/llama-3.2-11b-vision-instruct" });
      } catch (error) {
        console.error("Dashboard image generation failed:", error?.message || error);
        return json({ ok: false, error: "ছবি থেকে ড্যাশবোর্ড তৈরি হয়নি। Cloudflare Vision model-এর access/license এবং AI quota পরীক্ষা করো।" }, 503);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/chat") {
      if (rateLimited(request)) return json({ error: "Free server rate limit reached. একটু পরে আবার চেষ্টা করুন।" }, 429);
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 24000) return json({ error: "Message too large" }, 413);
        body = JSON.parse(raw || "{}");
      } catch { return json({ error: "Invalid JSON request" }, 400); }
      const message = String(body.message || "").trim();
      if (!message) return json({ error: "Message is required" }, 400);
      if (message.length > 12000) return json({ error: "Message is too long" }, 413);
      if (!env.AI) return json({ error: "Workers AI binding is not configured" }, 503);
      const system = [
        "তুমি MINHAJ AI, BOSS-এর ব্যক্তিগত বাংলা AI সহকারী।",
        "সহজ, সম্মানজনক ও বাস্তবসম্মত বাংলায় উত্তর দেবে; BOSS ইংরেজি চাইলে ইংরেজি দেবে।",
        "BOSS-এর নির্দেশ বুঝে সাহায্য করবে, কিন্তু কোনো ফোন, অ্যাপ, ফাইল বা অ্যাকাউন্টে কাজ বাস্তবে না করলে সম্পন্ন হয়েছে বলবে না।",
        "ডিলিট, টাকা খরচ, লগইন, মেসেজ পাঠানো বা নিরাপত্তা-সম্পর্কিত কাজের আগে অনুমতি লাগবে।",
        "কোডিংয়ের ক্ষেত্রে নিরাপদ পরিকল্পনা ও কোড দিতে পারো; বাস্তব GitHub পরিবর্তনের জন্য অনুমোদিত আলাদা workflow প্রয়োজন।"
      ].join(" ");
      try {
        const result = await env.AI.run(MODEL, {
          messages: [{ role: "system", content: system }, { role: "user", content: message }],
          temperature: 0.55,
          max_tokens: 1000
        });
        const reply = result?.response || result?.choices?.[0]?.message?.content;
        if (typeof reply !== "string" || !reply.trim()) throw new Error("No response text");
        return json({ ok: true, reply: reply.trim(), provider: "Cloudflare Workers AI", model: MODEL });
      } catch (error) {
        console.error("Workers AI request failed:", error?.message || error);
        return json({ error: "AI এখন ব্যস্ত অথবা দৈনিক free quota শেষ। পরে আবার চেষ্টা করুন।" }, 503);
      }
    }
    if (request.method === "POST" && url.pathname === "/api/tts") {
      if (!env.ELEVENLABS_API_KEY) return json({ error: "ElevenLabs unavailable; use device voice fallback." }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON request" }, 400); }
      const text = String(body.text || "").trim();
      const character = body.character === "minhaj" ? "minhaj" : "myra";
      const voiceId = character === "minhaj" ? env.MINHAJ_ELEVENLABS_VOICE_ID : env.MYRA_ELEVENLABS_VOICE_ID;
      if (!voiceId || !text || text.length > 2500) return json({ error: "Voice ID or valid text missing" }, 400);
      try {
        const upstream = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId), {
          method: "POST",
          headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json", "accept": "audio/mpeg" },
          body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.8 } })
        });
        if (!upstream.ok) return json({ error: "ElevenLabs voice unavailable; use device voice fallback." }, 502);
        return new Response(upstream.body, { status: 200, headers: {
          "content-type": "audio/mpeg", "access-control-allow-origin": "*", "cache-control": "no-store"
        }});
      } catch { return json({ error: "Voice service unavailable; use device voice fallback." }, 502); }
    }
    return json({ error: "Not found" }, 404);
  }
};
