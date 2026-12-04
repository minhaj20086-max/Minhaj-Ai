# MINHAJ AI — Cloudflare Gemini API

This Worker keeps the Gemini API key on Cloudflare's server. Never put the key in browser JavaScript or commit it to GitHub.

## Deploy

1. In Cloudflare, open **Workers & Pages → Create → Worker** and connect this repository, or use the Wrangler configuration in this folder.
2. Set the Worker entry point to `workers/gemini-api/src/index.js` (if connecting the repository directly, use `workers/gemini-api` as the root directory).
3. Add a Worker secret named `GEMINI_API_KEY` with the Gemini key. Do not put it in `wrangler.toml` or GitHub.
4. Add a Worker variable named `ALLOWED_ORIGINS` with the exact website origin(s), comma-separated. Example: `https://your-project.pages.dev`. Do not add a trailing slash or a page path.
5. Deploy. The health endpoint is `https://YOUR-WORKER.workers.dev/health`.

## Endpoints

- `POST /api/chat` JSON: `{ "message": "...", "memory": {}, "history": [], "systemPrompt": "..." }`
- `POST /api/speak` JSON: `{ "text": "..." }`
- `GET /health`

The chat response is `{ "ok": true, "reply": "..." }`. The speech response is `{ "ok": true, "audioBase64": "..." }` (WAV audio).

## Security notes

- CORS is restricted to the exact origins in `ALLOWED_ORIGINS`.
- The Gemini key is read only from the Worker secret binding.
- Configure a Cloudflare rate-limiting rule for this Worker before making the public site widely available; CORS alone is not authentication and does not stop non-browser clients.
- Keep the API key private. If a key was previously pasted into a chat or committed to a repository, revoke it and create a new one.
