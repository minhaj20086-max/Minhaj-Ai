# MINHAJ AI — Backend CORS configuration

The Railway backend now defaults to allowing the Electron desktop app origin (`null`) instead of allowing every website (`*`). This is safer for a desktop-first build.

## Railway environment variable

- Desktop Electron app: leave `ALLOWED_ORIGIN` unset (the default is `null`).
- If the frontend is hosted on a website, set `ALLOWED_ORIGIN` to that site's exact origin, for example `https://minhaj20086-max.github.io`.
- Do not set this value to `*` in production.

Only one exact origin is supported by this setting. If you need both a hosted website and the Electron desktop app at the same time, the backend should be extended to validate a comma-separated allowlist before deployment.

## AI chat connection

`voice-config.js` already points the frontend to the Railway `/api/chat` endpoint. The endpoint still needs a healthy Railway deployment and at least one configured AI provider secret. Check `/health` on the Railway service; `chatConfigured` should be `true`. Never place provider keys in frontend files or commit them to GitHub.