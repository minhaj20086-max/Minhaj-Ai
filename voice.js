(function () {
  if (window.minhajVoiceLoaded) return;
  window.minhajVoiceLoaded = true;

  let voiceEnabled = true;
  let currentAudio = null;
  let currentAudioURL = null;

  const spokenMessages = new WeakSet();

  // Online Gemini Voice API
  const VOICE_API =
    "https://minhaj-ai.netlify.app/.netlify/functions/speak";

  // Voice ON/OFF Button
  const button = document.createElement("button");
  button.textContent = "🔊 Voice ON";

  Object.assign(button.style, {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    zIndex: "99999",
    padding: "12px 18px",
    borderRadius: "12px",
    border: "1px solid #00d9ff",
    background: "#071a2c",
    color: "#00e5ff",
    cursor: "pointer",
    fontSize: "14px"
  });

  document.body.appendChild(button);

  button.onclick = () => {
    voiceEnabled = !voiceEnabled;

    button.textContent = voiceEnabled
      ? "🔊 Voice ON"
      : "🔇 Voice OFF";

    if (!voiceEnabled) {
      stopSpeaking();
    }
  };

  function stopSpeaking() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }

    if (currentAudioURL) {
      URL.revokeObjectURL(currentAudioURL);
      currentAudioURL = null;
    }
  }

  // Gemini Bengali Voice
  async function speak(text) {
    if (!voiceEnabled || !text || !text.trim()) return;

    try {
      stopSpeaking();

      const response = await fetch(VOICE_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: text.trim()
        })
      });

      if (!response.ok) {
        throw new Error("Gemini Voice Server Error: " + response.status);
      }

      const audioBlob = await response.blob();

      if (!audioBlob.size) {
        throw new Error("Audio পাওয়া যায়নি");
      }

      if (!voiceEnabled) return;

      currentAudioURL = URL.createObjectURL(audioBlob);
      currentAudio = new Audio(currentAudioURL);

      currentAudio.onended = () => {
        stopSpeaking();
      };

      currentAudio.onerror = () => {
        console.error("MINHAJ Audio Playback Error");
        stopSpeaking();
      };

      await currentAudio.play();

    } catch (error) {
      console.error("MINHAJ Voice Error:", error);
    }
  }

  // Manually speak from other scripts
  window.minhajSpeak = speak;
  window.minhajStopSpeaking = stopSpeaking;

  // Automatically read AI replies
  const observer = new MutationObserver((mutations) => {
    if (!voiceEnabled) return;

    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;

        const messages = [];

        if (node.matches(".ai-message")) {
          messages.push(node);
        }

        messages.push(...node.querySelectorAll(".ai-message"));

        for (const message of messages) {
          if (spokenMessages.has(message)) continue;

          spokenMessages.add(message);

          const text = message.innerText
            .replace(/^AI:\s*/i, "")
            .trim();

          if (
            text &&
            !text.includes("AI response service will be connected")
          ) {
            speak(text);
          }
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log("MINHAJ Online Gemini Voice Loaded");

})();
