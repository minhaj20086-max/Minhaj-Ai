# MINHAJ AI — Free Cloudflare Server Setup

This adds a free-first chat backend using Cloudflare Workers + Workers AI. It does not require a paid VPS or a provider API key for chat.

## Free limits
- Cloudflare Workers Free currently includes up to 100,000 requests per day.
- Workers AI Free currently includes 10,000 Neurons per day. When the daily allocation is exhausted, AI replies pause until reset or an eligible paid plan is enabled.
- The worker has a best-effort per-IP limit of 25 chat requests per minute per worker instance; this is not account-level abuse protection.
- Browser speech recognition and speech synthesis depend on phone/browser support.
- ElevenLabs is optional and may cost money. If unavailable, use device speech synthesis.

Official docs: https://developers.cloudflare.com/workers/platform/limits/ and https://developers.cloudflare.com/workers-ai/platform/pricing/

## Deploy from Cloudflare dashboard
1. Open https://dash.cloudflare.com/ and sign in.
2. Open Workers & Pages → Create → Create Worker.
3. Name it exactly minhaj-ai-free-server.
4. Choose Edit code and replace the starter code with the full contents of cloudflare-worker.js in this repository.
5. Save and deploy.
6. Open Worker Settings → Bindings → Add binding → Workers AI.
7. Set the binding variable name to exactly AI, save, and redeploy if prompted.
8. Open the Worker's workers.dev URL plus /health. It should return ok: true and chatConfigured: true.

## Connect the app
After deployment, set MINHAJ_AI_CHAT_ENDPOINT in voice-config.js to the exact Worker URL ending /api/chat. Keep the existing ElevenLabs /api/tts endpoint until optional Worker TTS secrets are configured. Never put API keys in browser files.

## Optional ElevenLabs TTS
In Worker Settings → Variables and Secrets, add these as Secrets: ELEVENLABS_API_KEY, MYRA_ELEVENLABS_VOICE_ID, MINHAJ_ELEVENLABS_VOICE_ID. Then the Worker /api/tts route can be used. ElevenLabs may incur charges; leave these secrets unset to use device speech fallback.

## Important capability limits
The free AI server can understand instructions and return answers/plans. It cannot automatically unlock phones, control every app, send messages, delete files, or operate a computer unless a separate native integration, permission, and action tool exists. High-impact actions require BOSS confirmation. Never claim an action is complete until the connected tool confirms success.
