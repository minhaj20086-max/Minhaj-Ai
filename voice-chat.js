/* MINHAJ AI voice-chat module
   Load after the app's addMessage(), replyTo(), and speak() helpers.
   Configure window.MINHAJ_AI_TTS_ENDPOINT to your server endpoint; never put a
   Gemini secret key in browser code.
*/
let myraAudio = null;
let myraAudioOutputId = null;
let recognition = null;

async function playGeminiAudio(text) {
  try {
    const endpoint = window.MINHAJ_AI_TTS_ENDPOINT;
    if (!endpoint) throw new Error("MINHAJ_AI_TTS_ENDPOINT is not configured");

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    if (!data.audio) throw new Error("Gemini audio missing");

    if (myraAudio) {
      myraAudio.pause();
      myraAudio.currentTime = 0;
    }

    myraAudio = new Audio(
      `data:${data.mimeType || "audio/wav"};base64,${data.audio}`
    );

    if (myraAudioOutputId && typeof myraAudio.setSinkId === "function") {
      await myraAudio.setSinkId(myraAudioOutputId);
    }
    await myraAudio.play();
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    if (typeof addMessage === "function") {
      addMessage("MINHAJ AI-এর কণ্ঠ চালু করতে সমস্যা হয়েছে।");
    }
  }
}

function sendMessage() {
  const input = document.getElementById("userInput");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  if (typeof addMessage === "function") addMessage(text, "user");
  input.value = "";

  if (typeof replyTo !== "function") {
    if (typeof addMessage === "function") {
      addMessage("উত্তর দেওয়ার সিস্টেম এখনো সংযুক্ত হয়নি।");
    }
    return;
  }

  const answer = replyTo(text);
  setTimeout(() => {
    if (typeof addMessage === "function") addMessage(answer);
    if (typeof speak === "function") speak(answer);
    else playGeminiAudio(answer);
  }, 400);
}

function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (typeof addMessage === "function") {
      addMessage("তোমার ব্রাউজারে Voice Recognition সাপোর্ট করছে না। Chrome ব্যবহার করে দেখো।");
    }
    return;
  }

  recognition = new SR();
  recognition.lang = "bn-BD";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    const input = document.getElementById("userInput");
    if (!input) return;
    input.value = event.results[0][0].transcript;
    sendMessage();
  };

  recognition.onerror = () => {
    if (typeof addMessage === "function") {
      addMessage("ভয়েস শুনতে সমস্যা হয়েছে। আবার চেষ্টা করো।");
    }
  };

  recognition.start();
  if (typeof addMessage === "function") addMessage("আমি শুনছি। এখন কথা বলো।");
}

function stopVoice() {
  if (recognition) recognition.stop();
  if (myraAudio) {
    myraAudio.pause();
    myraAudio.currentTime = 0;
  }
}

// Expose controls for the dashboard's HTML buttons.
window.MinhajAIVoiceChat = { sendMessage, startVoice, stopVoice, playGeminiAudio };
