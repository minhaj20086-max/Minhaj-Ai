/**
 * MINHAJ AI — Cloudflare Workers + Workers AI free-tier chat endpoint.
 * Deploy with: npx wrangler deploy
 * AI is provided by the Cloudflare Workers AI binding; no provider API key
 * is stored in browser code. The Cloudflare account must authorize deployment.
 */
const MODEL = "@cf/zai-org/glm-4.7-flash";
const ALLOWED_ORIGIN = "*";
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": ALLOWED_ORIGIN,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "Content-Type"
      }
    });
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "minhaj-ai-cloudflare", chatConfigured: !!env.AI, model: MODEL });
    }
    if (request.method !== "POST" || url.pathname !== "/api/chat") {
      return json({ error: "Not found" }, 404);
    }
    try {
      const body = await request.json();
      const message = String(body.message || "").trim();
      if (!message) return json({ error: "Message is required" }, 400);
      if (message.length > 30000) return json({ error: "Message exceeds 30000 characters" }, 413);
      if (!env.AI) return json({ error: "Cloudflare Workers AI binding is not configured" }, 503);
      const result = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: "তুমি MINHAJ AI। BOSS-কে বাংলায় সহজ, সম্মানজনক ও বাস্তবসম্মতভাবে সাহায্য করবে। নিজেকে মানুষ বলে দাবি করবে না।" },
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 1200
      });
      const reply = result?.response || result?.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) return json({ error: "AI returned no text" }, 502);
      return json({ reply: reply.trim() });
    } catch (error) {
      console.error("MINHAJ AI Worker error:", error);
      return json({ error: "AI request failed. Please try again shortly." }, 502);
    }
  }
};
