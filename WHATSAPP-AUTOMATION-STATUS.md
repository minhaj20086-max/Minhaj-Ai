# MYRA WhatsApp Integration — Current Status

## What the desktop app can do today
- Open WhatsApp Web / the WhatsApp chat handoff.
- Prepare a Bengali message for a contact when the user supplies the phone number and message.
- Hand the prepared message to WhatsApp. The user must review it and press **Send**.
- Keep the MINHAJ AI window running in the Windows system tray (when the computer is on).

## What is not implemented
The installed WhatsApp Desktop client does not expose an official public API that lets an unrelated desktop app silently read every incoming chat and send replies. The existing `myra:whatsapp-chat` IPC handler only opens a `wa.me` link with prefilled text; it does not read chats, monitor notifications, send messages unattended, or receive WhatsApp calls.

## Safe implementation route for unattended messaging
For supported automated send/receive, use Meta's official WhatsApp Business Platform / Cloud API:
1. Set up an eligible WhatsApp Business account/number in Meta.
2. Configure a backend service with a public HTTPS webhook endpoint.
3. Store Meta access tokens and app secrets only as server-side environment secrets — never in the Electron renderer or Git repository.
4. Verify webhook requests and signatures, restrict inbound processing to the owner's explicitly approved scope, deduplicate events, rate-limit replies, and implement STOP/START controls.
5. Generate replies through the configured AI backend and send them using the official API, following Meta's messaging policies and template/window rules.

This route may require a Business number/account and a hosted HTTPS endpoint. It is not achieved merely by installing WhatsApp Desktop, and this repository currently has no configured Meta credentials, webhook host, or deployed backend.

## Voice calls
WhatsApp calling is a separate capability and is not enabled by the existing chat helper or by basic message send/receive API setup. Do not claim that MYRA can receive WhatsApp calls until a supported calling integration is separately configured and tested.

## Safety decision
Do not automate WhatsApp Web/Desktop by scraping its private UI, injecting scripts, or using unofficial reverse-engineered clients. Those approaches can break, expose private messages, or put the account at risk. Until the official integration is configured, keep message sending user-reviewed.
