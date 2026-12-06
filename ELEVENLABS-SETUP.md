# ElevenLabs Voice Setup — MINHAJ AI

The dashboard now supports ElevenLabs text-to-speech. The ElevenLabs API key is used only by the server and must never be added to browser files or committed to GitHub.

## 1. Deploy the voice proxy

Deploy `elevenlabs-tts-server.js` to a Node.js 18+ host (for example, a service that supports a persistent Node server). Set these environment secrets on that host:

- `ELEVENLABS_API_KEY` — your ElevenLabs API key
- `ELEVENLABS_VOICE_ID` — the default voice ID
- `MYRA_ELEVENLABS_VOICE_ID` — optional override; default is the voice ID supplied by BOSS (`uyfkySFC5J00qZ6iLAdh`)
- `MINHAJ_ELEVENLABS_VOICE_ID` — optional override; default is the voice ID supplied by BOSS (`3OUAuH7CeDSQhCCijs1Y`)
- `ALLOWED_ORIGIN` — your dashboard website origin; use the exact origin where possible
- `PORT` — optional; hosting providers commonly supply this automatically

Start command: `node elevenlabs-tts-server.js`

## 2. Set the endpoint

Open `voice-config.js` and set `window.MINHAJ_AI_TTS_ENDPOINT` to your deployed server URL plus `/api/tts`, for example `https://your-service.example.com/api/tts`.

## 3. Voice behavior

AI replies currently use the Myra voice. The proxy also accepts `character: "minhaj"` and can use a separate Minhaj voice ID when configured. If the proxy URL is blank or unavailable, the app falls back to the device's built-in Bengali speech voice.

## 4. Important

ElevenLabs usage may consume account credits and is subject to your plan. Choose Bengali-capable voices in your ElevenLabs account. No API key or voice ID has been supplied or tested as part of this repository change.

Official API reference: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
