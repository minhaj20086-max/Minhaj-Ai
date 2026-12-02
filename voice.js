(function () {
  if (window.minhajVoiceLoaded) return;
  window.minhajVoiceLoaded = true;

  let voiceEnabled = true;
  let currentAudio = null;
  const spokenMessages = new WeakSet();

  // Voice ON/OFF control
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

    if (!voiceEnabled && currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
  };

  async function speak(text) {
    if (!voiceEnabled || !text.trim()) return;

    try {
      const response = await fetch(
        "http://127.0.0.1:8765/speak",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            text: text,
            lang: "bn",
            voice: "charvi"
          })
        }
      );

      if (!response.ok) {
        throw new Error("বাংলা ভয়েস সার্ভার কাজ করছে না");
      }

      const audioBlob = await response.blob();
      const audioURL = URL.createObjectURL(audioBlob);

      if (currentAudio) {
        currentAudio.pause();
      }

      currentAudio = new Audio(audioURL);

      currentAudio.onended = () => {
        URL.revokeObjectURL(audioURL);
        currentAudio = null;
      };

      await currentAudio.play();

    } catch (error) {
      console.error("MINHAJ Voice Error:", error);
    }
  }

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

          if (text && !text.includes("AI response service will be connected")) {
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

  console.log("MINHAJ Charvi Voice loaded");
})();
