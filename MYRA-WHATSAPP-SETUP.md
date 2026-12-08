# MYRA WhatsApp notification auto-reply (Android)

- Monitors official WhatsApp notifications only.
- Generates a Bengali reply through the configured MINHAJ AI HTTPS Worker endpoint.
- Sends only through a free-form RemoteInput quick-reply action exposed by that WhatsApp notification.
- The Android notification listener is system-bound and can continue while the app UI is closed, subject to device settings.
- Does not answer WhatsApp voice/video calls.

## Setup
1. Deploy `cloudflare-worker.js` as a Cloudflare Worker and bind Workers AI as `AI`.
2. Install the Android APK.
3. Open MINHAJ AI Settings > MYRA WHATSAPP AUTO-REPLY.
4. Enter the Worker base URL (example `https://your-worker.workers.dev`, without `/api/chat`) and select SAVE & ENABLE.
5. Select ALLOW NOTIFICATION ACCESS and enable MYRA WhatsApp Assistant in Android Settings.
6. Test with a trusted contact.

Notification text and sender name are sent to the configured AI endpoint. AI replies are sent automatically. Notification Access exposes notification content to the app. Revoke access or press DISABLE to stop. Android/OEM battery restrictions may delay service. Safeguards in the prompt are not a guarantee; test carefully before relying on it.