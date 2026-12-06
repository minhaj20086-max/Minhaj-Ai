/* MINHAJ AI VOICE CHAT
   Uses the shared main controller and secure AI chat bridge.
   Configure MINHAJ_AI_CHAT_ENDPOINT on the backend integration layer.
*/
(() => {
  "use strict";
  let recognition = null;
  let audio = null;

  async function sendMessage() {
    if (window.MinhajAIMain?.sendMessage) return window.MinhajAIMain.sendMessage();
    const input = document.getElementById("userInput");
    const message = input?.value?.trim();
    if (!message) return "";
    if (!window.MinhajAIChat?.ask) {
      const warning = "AI Chat Bridge লোড হয়নি।";
      if (typeof window.addMessage === "function") window.addMessage(warning);
      return warning;
    }
    if (typeof window.addMessage === "function") window.addMessage(message, "user");
    if (input) input.value = "";
    try {
      const result = await window.MinhajAIChat.ask(message);
      if (typeof window.addMessage === "function") window.addMessage(result.reply);
      if (window.MinhajAIMain?.speak) window.MinhajAIMain.speak(result.reply);
      else if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(result.reply);
        utterance.lang = "bn-BD";
        window.speechSynthesis.speak(utterance);
      }
      return result.reply;
    } catch (error) {
      const warning = "AI সার্ভারে সংযোগ করা যাচ্ছে না: " + (error?.message || error);
      if (typeof window.addMessage === "function") window.addMessage(warning);
      return warning;
    }
  }

  function startVoice() {
    if (window.MinhajAIMain?.startListening) return window.MinhajAIMain.startListening();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (typeof window.addMessage === "function") window.addMessage("এই ব্রাউজারে Voice Recognition নেই। Chrome ব্যবহার করে দেখো।");
      return false;
    }
    if (recognition) {
      try { recognition.start(); return true; } catch { return false; }
    }
    recognition = new SR();
    recognition.lang = "bn-BD";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = event => {
      const input = document.getElementById("userInput");
      if (input) input.value = event.results?.[0]?.[0]?.transcript || "";
      sendMessage();
    };
    recognition.onerror = event => {
      if (typeof window.addMessage === "function") window.addMessage("Voice error: " + event.error);
    };
    try { recognition.start(); return true; } catch { return false; }
  }

  function stopVoice() {
    if (window.MinhajAIMain?.stopListening) window.MinhajAIMain.stopListening();
    if (recognition) recognition.stop();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  async function playGeminiAudio(text) {
    const endpoint = window.MINHAJ_AI_TTS_ENDPOINT;
    if (!endpoint) throw new Error("MINHAJ_AI_TTS_ENDPOINT is not configured");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    if (!response.ok) throw new Error("TTS server error: " + response.status);
    const data = await response.json();
    if (!data.audio) throw new Error("TTS response did not include audio");
    if (audio) { audio.pause(); audio.currentTime = 0; }
    audio = new Audio("data:" + (data.mimeType || "audio/wav") + ";base64," + data.audio);
    await audio.play();
  }

  window.MinhajAIVoiceChat = { sendMessage, startVoice, stopVoice, playGeminiAudio };
})();