# Screen sharing and WhatsApp capability status

## Consent-based desktop screen sharing

- Adds a small, floating screen-share control without replacing or restyling the existing dashboard.
- The user must press **স্ক্রিন শেয়ার শুরু** and choose a screen/window in the Electron/Chromium picker. No source is silently selected.
- The user must separately press **AI-কে স্ক্রিন দেখাও** to capture one JPEG frame. There is no automatic frame upload, background recording, or disk persistence.
- The capture is dispatched in memory as the `minhaj-screen-frame` browser event and exposed through `window.MinhajScreenShare.captureFrame()`.
- Stop, closing the app, or ending the OS share stops capture.

### Important integration boundary

The screen capture control is implemented, but the existing MINHAJ and MYRA chat/agent backends are not yet wired to consume the `minhaj-screen-frame` event or process image input. Therefore this commit does **not** claim that either agent can interpret the screen yet. A vision-capable, authenticated AI endpoint and explicit user-approved forwarding path are still required. Do not send screen frames to a remote service until that endpoint and privacy notice are configured.

## WhatsApp Personal

- Existing integration remains a manual handoff: opens a WhatsApp chat with prefilled text; the user presses Send.
- WhatsApp Personal does not provide a general official public API for a third-party desktop app to silently read all personal chats or send arbitrary automatic replies.
- Do not use WhatsApp Web DOM scraping, session-cookie extraction, browser injection, or reverse-engineered clients.
- Automatic inbound-message processing and replies are not implemented. Do not represent the manual handoff as automation.

## Validation

- Source-level changes only. No Windows build, Electron runtime test, OS screen-picker test, or end-to-end AI vision test has been performed in this environment.
- Test the screen picker, start/stop lifecycle, and event delivery on the target Windows 10 PC before relying on it.
