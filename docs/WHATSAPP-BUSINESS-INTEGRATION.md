# MINHAJ AI — WhatsApp Business consent and calling plan

## User-approved behavior

MYRA may proactively send the account owner a WhatsApp message asking for permission. Sending that request is not permission to read/reply to chats or place calls.

Suggested first-contact template (Bengali):

> আসসালামু আলাইকুম! আমি MYRA, MINHAJ AI-এর সহকারী। তোমার WhatsApp মেসেজের উত্তর দিতে এবং WhatsApp ভয়েস কল করতে চাই। তুমি কি অনুমতি দিচ্ছ?
>
> মেসেজের জন্য লিখো: অনুমতি মেসেজ
> কলের জন্য লিখো: অনুমতি কল
> দুটির জন্য লিখো: অনুমতি দুটো
> বন্ধ করতে লিখো: STOP

## Consent state machine

- `NOT_CONTACTED`: no outbound consent request has been sent.
- `PENDING`: MYRA sent a permission request; no capabilities are enabled.
- `MESSAGES_ALLOWED`: owner explicitly opted in to message handling only.
- `CALLS_ALLOWED`: owner explicitly opted in to calls only.
- `ALL_ALLOWED`: owner explicitly opted in to both.
- `REVOKED`: owner sent STOP or otherwise withdrew permission.

Rules:
1. A proactive permission request may be sent only to the configured, verified owner number and only through an approved WhatsApp Business Platform messaging path. The business-initiated message must comply with Meta's current template/opt-in rules.
2. Never treat delivery, read receipts, silence, or an ambiguous reply as consent.
3. Parse explicit Bengali and English opt-in phrases; if ambiguous, ask the owner to choose message, call, or both.
4. Keep message and call consent separate. Store timestamp, source message ID, owner number reference, granted scopes, and revocation timestamp in a protected server-side consent record.
5. `STOP` immediately disables all automation. A later explicit opt-in is required to re-enable it.
6. Only the verified owner number can grant or revoke owner-level consent. Do not extend permission to other contacts.
7. Send only within the user's approved scope; respect Meta messaging windows, templates, rate limits, call permissions, and applicable regional availability.
8. Do not place a call until the platform's required call permission/consent flow is satisfied. Calls require a separate supported real-time media integration; sending a WhatsApp message is not itself a call capability.

## Required architecture (not yet connected)

- Meta WhatsApp Business Platform Cloud API for inbound/outbound messages.
- HTTPS webhook endpoint with Meta signature verification, challenge verification, replay protection, and idempotency.
- Protected secrets in server environment variables/secret manager; never put access tokens in the desktop app, renderer, repository, or logs.
- Persistent server-side owner allowlist and consent store.
- Message processor that checks owner identity, current consent scope, opt-out state, and policy before invoking MYRA.
- WhatsApp Business calling API plus a supported WebRTC/SIP media service and call lifecycle handling, if enabled for the account and country.
- Audit logs that avoid storing unnecessary message content; retention and deletion controls.

## Current implementation status

This document records the agreed product behavior and secure implementation requirements. It does **not** claim that Cloud API, webhooks, automatic replies, or voice calling are already connected. Those require a Meta Business account/phone-number setup, approved API credentials, a publicly reachable HTTPS backend, and platform eligibility. The existing desktop WhatsApp URI handoff is separate and still requires the user to press Send.

No WhatsApp Web scraping, session-cookie extraction, unofficial client, or hidden inbox access is permitted.
