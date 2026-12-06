/* =========================================
   MINHAJ AI / MYRA MAIN CONTROLLER
   Created by Minhaj Ahmed
   Integrates: AI Chat, Emotion, Memory, Teacher, Bengali Voice
   Load supporting modules before this file.
========================================= */
(() => {
  "use strict";
  if (window.MinhajAIMain) return;

  const $ = id => document.getElementById(id);
  const input = $("userInput");
  const replyEl = $("reply");
  const statusEl = $("status");
  const emotionEl = $("emotion");
  const avatar = $("myraAvatar") || $("minhajAvatar");
  const voiceAnimation = $("voiceAnimation");
  let recognition = null;
  let busy = false;

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }

  function addChatMessage(message, role = "assistant") {
    try {
      const history = JSON.parse(localStorage.getItem("minhaj-chat-memory") || "[]");
      history.push({ id: (window.crypto?.randomUUID?.() || String(Date.now()) + Math.random()), role, text: String(message), time: new Date().toISOString() });
      localStorage.setItem("minhaj-chat-memory", JSON.stringify(history.slice(-2000)));
    } catch (error) { console.warn("Chat memory could not be saved", error); }
    if (typeof window.addMessage === "function") {
      window.addMessage(message, role);
      return;
    }
    if (replyEl) replyEl.textContent = String(message);
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setStatus("এই ব্রাউজারে Voice Output নেই");
      return;
    }
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const backupURI = localStorage.getItem("minhaj-backup-voice-uri") || "";
    const backupVoice = voices.find(v => v.voiceURI === backupURI);
    const primaryVoice = voices.find(v => (v.lang || "").toLowerCase().startsWith("bn"));
    const utterance = new SpeechSynthesisUtterance(String(text || ""));
    utterance.lang = "bn-BD";
    utterance.rate = 0.92;
    utterance.pitch = 1.12;
    utterance.voice = primaryVoice || backupVoice || voices.find(v => v.default) || null;
    let backupTried = false;
    utterance.onstart = () => voiceAnimation?.classList.add("active");
    utterance.onend = () => voiceAnimation?.classList.remove("active");
    utterance.onerror = () => {
      if (!backupTried && backupVoice && utterance.voice?.voiceURI !== backupVoice.voiceURI) {
        backupTried = true;
        const fallback = new SpeechSynthesisUtterance(String(text || ""));
        fallback.voice = backupVoice;
        fallback.lang = backupVoice.lang || "bn-BD";
        fallback.rate = 0.92;
        fallback.pitch = 1.12;
        fallback.onstart = () => voiceAnimation?.classList.add("active");
        fallback.onend = fallback.onerror = () => voiceAnimation?.classList.remove("active");
        window.speechSynthesis.speak(fallback);
      } else voiceAnimation?.classList.remove("active");
    };
    window.speechSynthesis.speak(utterance);
  }

  function buildPrompt(message) {
    let prompt = String(message || "");
    if (window.MyraEmotion?.getPrompt) prompt = window.MyraEmotion.getPrompt(prompt);
    if (window.MyraTeacher?.isTeacherRequest?.(message)) {
      prompt = window.MyraTeacher.getPrompt(message);
    }
    const memory = window.MyraMemory?.getPrompt?.();
    if (memory) prompt += "\\n\\n" + memory;
    return prompt;
  }

  async function answerUser(message, options = {}) {
    const text = String(message || "").trim();
    if (!text) return "";
    if (busy) {
      addChatMessage("একটু অপেক্ষা করো, আমি আগের প্রশ্নের উত্তর তৈরি করছি।");
      return "";
    }

    addChatMessage(text, "user");
    if (input) input.value = "";
    if (emotionEl && window.MyraEmotion) {
      emotionEl.textContent = window.MyraEmotion.detectEmotion(text);
    }
    setStatus("Myra উত্তর তৈরি করছে…");
    busy = true;

    try {
      let answer;
      if (window.MinhajAIChat?.ask) {
        const result = await window.MinhajAIChat.ask(buildPrompt(text), options);
        answer = result.reply;
      } else {
        answer = "AI Chat Bridge লোড হয়নি। coding-assistant.js ও ai-chat-bridge.js আগে যুক্ত করো।";
      }
      addChatMessage(answer, "assistant");
      if (options.speak !== false) speak(answer);
      setStatus("প্রস্তুত");
      return answer;
    } catch (error) {
      const message = "দুঃখিত, AI সার্ভারে সংযোগ করা যাচ্ছে না। " + (error?.message || "");
      addChatMessage(message, "assistant");
      setStatus("সংযোগ সমস্যা");
      return message;
    } finally {
      busy = false;
    }
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus("Voice Recognition-এর জন্য Chrome ব্যবহার করো");
      return false;
    }
    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = "bn-BD";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onstart = () => setStatus("শুনছি…");
      recognition.onresult = event => {
        const spoken = event.results?.[0]?.[0]?.transcript || "";
        if (input) input.value = spoken;
        answerUser(spoken);
      };
      recognition.onerror = event => setStatus("Voice error: " + event.error);
      recognition.onend = () => { if (!busy) setStatus("প্রস্তুত"); };
    }
    try { recognition.start(); return true; }
    catch (error) { setStatus("মাইক্রোফোন চালু করা যায়নি"); return false; }
  }

  function stopListening() {
    if (recognition) recognition.stop();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    voiceAnimation?.classList.remove("active");
  }

  function sendMessage() {
    return answerUser(input?.value || "");
  }

  if (avatar) avatar.addEventListener("click", startListening);
  if (input) input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  window.MinhajAIMain = { answerUser, sendMessage, speak, startListening, stopListening, buildPrompt };
  window.MinhajAIVoice = { speak, answerUser, startListening, stopListening };
  window.addEventListener("load", () => setStatus("MINHAJ AI প্রস্তুত"));

  // Load Dreama companion UI when the main controller is present.
  if (!window.DreamaCompanion && !document.querySelector('script[data-dreama-companion]')) {
    const dreamaScript = document.createElement("script");
    dreamaScript.src = "./dreama-companion.js";
    dreamaScript.defer = true;
    dreamaScript.dataset.dreamaCompanion = "true";
    document.head.appendChild(dreamaScript);
  }
  console.info("MINHAJ AI main controller ready.");
})();