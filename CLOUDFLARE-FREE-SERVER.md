# MINHAJ AI — Free Cloudflare server

This repository includes a Cloudflare Worker chat backend using the Workers AI binding.

## Free-tier notes
- Workers Free currently includes up to 100,000 Worker requests per day.
- Workers AI currently includes 10,000 Neurons per day at no charge.
- Model availability and quotas can change; requests may stop when a daily quota is exhausted.
- This is not an unlimited guarantee. Check the current Cloudflare dashboard and pricing docs.

## Deploy
1. Sign in to a Cloudflare account.
2. In a terminal at the repository root, run:
   `npx wrangler login`
3. Run:
   `npx wrangler deploy`
4. Test the URL printed by Wrangler:
   `https://YOUR-WORKER.workers.dev/health`

The worker provides `POST /api/chat` and `GET /health`. It does not replace the existing Railway TTS endpoint. To switch the app's chat endpoint, set `window.MINHAJ_AI_CHAT_ENDPOINT` in `voice-config.js` to the deployed Worker URL ending in `/api/chat`.

Deployment requires authorization to the Cloudflare account; source code alone cannot create a live server in someone else's account.
