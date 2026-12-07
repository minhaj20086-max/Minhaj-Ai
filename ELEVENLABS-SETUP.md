# ElevenLabs Voice Setup — MINHAJ AI on Render

This repository includes a small Node.js server that securely calls ElevenLabs. The API key stays in Render Environment Variables and is never placed in browser JavaScript or committed to GitHub.

## Render Web Service settings

Connect repository: `minhaj20086-max/Minhaj-Ai`, branch: `main`.

Use these settings:

- **Name:** `minhaj-ai-voice`
- **Language / Runtime:** Node
- **Region:** choose the region closest to your users
- **Root Directory:** leave blank
- **Build Command:** `npm install --omit=dev`
- **Start Command:** `node elevenlabs-tts-server.js`
- **Instance:** Free is sufficient for initial testing (it may sleep when idle).

Do not use `yarn start` or `npm start`: those commands start the Electron desktop app, not this web service.

## Add the secret

In the service's **Environment** tab, add:

- `ELEVENLABS_API_KEY` = paste the API key from your ElevenLabs account
- `MYRA_ELEVENLABS_VOICE_ID` = `uyfkySFC5J00qZ6iLAdh`
- `MINHAJ_ELEVENLABS_VOICE_ID` = `7b9mYhmnp0y2qSH1FnBL`

These are the selected voice IDs. If you set them as environment variables, they override the same defaults in the server code. Only the API key is required for the server to authenticate.

For the Electron desktop app, leave `ALLOWED_ORIGIN` unset (the server allows the app's file origin). If you later use a browser-hosted dashboard, set `ALLOWED_ORIGIN` to that exact website origin.

Click **Save Changes**. Render will redeploy the service.

## Check that the server is running

After deployment, Render gives you a URL like `https://minhaj-ai-voice.onrender.com`.

Open `https://YOUR-SERVICE.onrender.com/health`. A successful response looks like:

```json
{"ok":true,"service":"minhaj-ai-elevenlabs","configured":true}
```

If `configured` is false, check that `ELEVENLABS_API_KEY` was saved correctly in Render.

## Connect the desktop app

After you have the real Render service URL, edit `voice-config.js` and set:

```js
window.MINHAJ_AI_TTS_ENDPOINT = "https://YOUR-SERVICE.onrender.com/api/tts";
```

Commit that change to GitHub and rebuild/reinstall the Windows app if you use the packaged desktop version.

The TTS endpoint accepts `{"text":"...","character":"myra"}` or `{"text":"...","character":"minhaj"}`. The current assistant response flow calls the Myra voice by default. Both voice IDs are configured in the server, but the app must explicitly call the Minhaj voice when Minhaj is speaking.

## Security and billing

- Never paste the API key into GitHub, `voice-config.js`, or this chat.
- If the key was ever committed publicly, revoke it in ElevenLabs and create a new one.
- ElevenLabs usage can consume account credits and is subject to your plan.
