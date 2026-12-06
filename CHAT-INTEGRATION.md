# MINHAJ AI Chat Integration

## Added
- `coding-assistant.js`: detects programming requests and prepares a Bengali coding-assistant prompt.
- `ai-chat-bridge.js`: sends normal chat or coding prompts to a backend endpoint.

## Add these scripts to the dashboard HTML
Place them before the dashboard's main chat script, in this order:

```html
<script src="coding-assistant.js"></script>
<script src="ai-chat-bridge.js"></script>
```

## Configure the backend
Set the endpoint in the app's startup JavaScript:

```js
window.MINHAJ_AI_CHAT_ENDPOINT = "YOUR_BACKEND_ENDPOINT";
```

The endpoint must accept:
```json
{ "message": "user prompt", "mode": "chat" }
```

For coding prompts, `mode` is `coding`. It must return JSON such as:
```json
{ "reply": "AI response text" }
```

Call the bridge from the chat submit handler:

```js
const result = await window.MinhajAIChat.ask(userMessage);
if (result.ok) {
  addMessage(result.reply);
} else {
  addMessage(result.reply);
  // result.prompt is available for debugging or backend setup.
}
```

## Important
- No provider API key belongs in browser JavaScript.
- The repository currently has no verified dashboard `index.html` or configured AI backend. Therefore this bridge is committed, but the live dashboard is not yet connected or tested end-to-end.
- The current `voice-chat.js` uses a separate `replyTo()` helper; update that chat handler to call `MinhajAIChat.ask()` when integrating into the actual dashboard.
