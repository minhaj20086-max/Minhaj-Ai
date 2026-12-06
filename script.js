/* MINHAJ AI / MYRA — basic browser voice UI controller */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const replyEl = $("reply"), statusEl = $("status"), emotionEl = $("emotion");
  const avatar = $("myraAvatar") || $("minhajAvatar");
  const voiceAnimation = $("voiceAnimation");
  const setStatus = value => { if (statusEl) statusEl.textContent = value; };
  function speak(text) {
    if (!("speechSynthesis" in window)) { setStatus("এই ব্রাউজারে voice support নেই"); return; }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || ""));
    utterance.lang = "bn-BD"; utterance.rate = 0.9; utterance.pitch = 1.15;
    const voices = speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("bn"));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => { if (voiceAnimation) voiceAnimation.classList.add("active"); };
    utterance.onend = utterance.onerror = () => { if (voiceAnimation) voiceAnimation.classList.remove("active"); };
    speechSynthesis.speak(utterance);
  }
  function localAnswer(message) {
    const s = String(message || "").toLowerCase();
    if (/তোমার নাম|তুমি কে|who are you/.test(s)) return "আমি Myra, Minhaj Ahmed-এর তৈরি AI assistant।";
    if (/হ্যালো|হাই|hello|hi/.test(s)) return "হ্যালো! আমি Myra। কীভাবে সাহায্য করতে পারি?";
    if (/ধন্যবাদ|থ্যাংক/.test(s)) return "তোমাকে স্বাগতম।";
    if (/বিদায়|বাই|bye/.test(s)) return "আবার কথা হবে। ভালো থেকো।";
    return "তোমার কথাটি বুঝেছি। পূর্ণ AI উত্তর পেতে chat backend সংযুক্ত করতে হবে।";
  }
  function answerUser(message) {
    const text = String(message || "").trim();
    if (!text) return "";
    if (replyEl) replyEl.textContent = text;
    const answer = localAnswer(text);
    if (emotionEl && window.MyraEmotion) emotionEl.textContent = window.MyraEmotion.detectEmotion(text);
    speak(answer); return answer;
  }
  let recognition = null;
  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setStatus("Speech recognition সমর্থিত নয়"); return false; }
    if (!recognition) {
      recognition = new SR(); recognition.lang = "bn-BD"; recognition.continuous = false; recognition.interimResults = false;
      recognition.onstart = () => setStatus("শুনছি…");
      recognition.onresult = event => answerUser(event.results[0][0].transcript);
      recognition.onerror = event => setStatus("Voice error: " + event.error);
      recognition.onend = () => setStatus("প্রস্তুত");
    }
    try { recognition.start(); return true; } catch { return false; }
  }
  function stopListening() { if (recognition) recognition.stop(); }
  if (avatar) avatar.addEventListener("click", startListening);
  window.MinhajAIVoice = { speak, answerUser, startListening, stopListening };
  window.addEventListener("load", () => setStatus("MINHAJ AI প্রস্তুত"));
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
  }
  console.info("MINHAJ AI controller ready. Connect a secure AI backend for real AI chat.");
})();