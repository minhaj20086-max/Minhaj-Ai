# MINHAJ AI Phone Bridge

This is a separate public Node.js service. The Electron desktop app cannot receive ordinary cellular calls by itself.

## What it does
- Twilio sends incoming calls to `POST /voice`.
- Twilio ConversationRelay transcribes the caller and speaks MINHAJ AI's text replies.
- This server sends the transcript to Groq and returns a Bengali-first spoken answer.
- Call history exists only in server memory for the duration of the WebSocket session.

## Important trial limitations
Twilio trial voice has restrictions: callers must be verified, trial calls include a trial announcement, and calls have duration/concurrency limits. Trial entitlements and country restrictions can change; check your Twilio Console before testing. ConversationRelay also has its own free-unit quota. This is not an unlimited free phone line.

## Deploy
1. Create a Node.js web service from this folder (`phone-server`) on a host that supports persistent WebSocket connections and HTTPS.
2. Set the environment variables from `.env.example` in the host dashboard. Do not upload a real `.env` file or commit secrets.
3. Set `PUBLIC_BASE_URL` to the deployed HTTPS origin.
4. In Twilio Console, enable ConversationRelay under Voice > Settings > Privacy & Security and accept its AI/ML terms.
5. Buy/assign a voice-capable Twilio number (or use the available trial Voice number for the supported trial test flow). Configure its incoming Voice webhook as `https://YOUR-PHONE-SERVER/voice`, HTTP POST.
6. Ensure the host supports WSS and keep the service running. Check `/health`.

## Notes
- Bengali recognition and voice quality depend on the languages and providers available to your Twilio ConversationRelay account. The server requests multilingual mode; verify Bengali with a real test call before sharing the number.
- Configure a privacy notice and obtain consent before recording or retaining calls. This starter does not record calls.
- The app does not receive or store Twilio credentials. Keep all secrets in the server host's environment variables.
- No phone number is provisioned automatically by this repository. You must create and configure the Twilio account and number in its dashboard.
