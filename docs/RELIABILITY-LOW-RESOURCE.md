# Reliability & Low-Resource Batch

## Crash Recovery (safe draft recovery)
- Automatically saves only the unsent command text field locally, with a short debounce.
- On the next launch, offers the draft for manual restoration.
- Restoring fills the command box; it does not send or execute the command.
- Drafts expire after 14 days and are limited to 5,000 characters.
- Users can manually discard saved recovery data.
- This is draft recovery, not a full restoration of every open window, chat, or running task.

## Low-Resource Mode
- User-controlled toggle in Settings; preference is stored locally.
- Reduces CSS animations, transitions, backdrop blur, and selected decorative effects.
- It does not claim to measure or guarantee lower RAM usage, and it does not disable core assistant modules.
- Existing dashboard CSS is not edited; rules are isolated in a new stylesheet.

## Privacy and limitations
- Recovery draft remains in this browser's localStorage and is not uploaded.
- Avoid entering passwords, payment information, or other secrets in the command draft.
- Browser storage may be cleared by the user or browser; recovery is best-effort.
