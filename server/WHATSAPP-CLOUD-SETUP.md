# WhatsApp Cloud API setup for MINHAJ AI

This starter is a server-side integration scaffold, not a live connection. It is not deployed and contains no Meta credentials.

## Important onboarding rule

MYRA cannot cold-message a phone number just because it is configured as the owner. The owner must first opt in to receive WhatsApp business messages (for example, by sending the business number a message or using a clear opt-in flow). A business-initiated permission prompt outside the customer-service window must use an approved message template and comply with Meta policy. The permission-request template must be created and approved in WhatsApp Manager before use.

## Meta setup

1. Create or select a Meta Business Portfolio and a Meta developer app.
2. Add the WhatsApp product and complete the Cloud API test-number flow.
3. Add/verify the WhatsApp Business Platform phone number and note the Phone Number ID.
4. Generate a server-side access token with the required WhatsApp permissions. Never put it in Electron, renderer JavaScript, GitHub, or chat.
5. Configure an HTTPS webhook URL ending in `/webhook`, using a long random verify token. Subscribe the app/WABA to `messages`; subscribe to `calls` only when implementing Calling API.
6. Create and get approval for the Bengali permission-request template. Set its exact template name in `MYRA_PERMISSION_TEMPLATE`.
7. Have the owner initiate the chat/opt in first. Then call the protected admin endpoint to send the approved template.

## Server environment

Run on Node.js 20+ with a publicly reachable HTTPS reverse proxy. Set these environment variables in the host's secret manager:

- `META_VERIFY_TOKEN`: random webhook verification token
- `META_APP_SECRET`: Meta app secret, used to validate `X-Hub-Signature-256`
- `WHATSAPP_ACCESS_TOKEN`: server-side Cloud API token
- `WHATSAPP_PHONE_NUMBER_ID`: Meta phone number ID
- `WHATSAPP_API_VERSION`: currently configured default is `v23.0`; set a supported version for the app
- `MYRA_OWNER_PHONE`: owner WhatsApp number in international digits, no plus sign
- `MYRA_PERMISSION_TEMPLATE`: approved template name, language code in the template must match the approved locale
- `MYRA_AI_REPLY_URL`: HTTPS MYRA AI endpoint accepting POST JSON `{ message, channel, from }` and returning `{ reply }`
- `MYRA_ADMIN_KEY`: long random secret for the permission-request admin route
- `PORT`: server port (default 8787)
- `CONSENT_STORE_PATH`: protected persistent consent file path

Start with `node server/whatsapp-cloud-server.js`. Configure Meta webhook callback as `https://YOUR-HOST/webhook` and use `META_VERIFY_TOKEN` as the verify token. Health check: `GET /health`.

To send the approved permission template after owner opt-in:
`POST /admin/request-permission` with header `Authorization: Bearer YOUR_MYRA_ADMIN_KEY`.

The webhook checks Meta's HMAC signature, ignores messages from numbers other than the configured owner, requires explicit message consent before calling the AI endpoint, and honors STOP by revoking both local consent scopes.

## What remains incomplete

- No production HTTPS host or DNS is configured.
- No Meta app, business phone number, access token, app secret, webhook subscription, or approved Bengali template has been supplied/configured.
- No MYRA AI reply endpoint has been supplied/configured.
- The included consent store is a minimal single-instance JSON file; production should use encrypted durable storage with backups and access controls.
- WhatsApp Calling is NOT implemented by this starter. A text saying "অনুমতি কল" is not Meta's platform call permission. Calling requires the dedicated Calling API permission request/confirmation flow, a subscribed `calls` webhook, and a real WebRTC media/signaling service. The current webhook only notes call events; it does not establish or carry audio.

## Validation

Before production: test webhook verification, signature rejection, duplicate webhook delivery/idempotency, unauthorized sender rejection, template delivery, message opt-in, STOP revocation, AI timeout/failure, rate limits, and data retention. Do not mark the integration live until Meta's test and production checks pass.
