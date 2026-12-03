(function () {
  if (window.minhajVoiceLoaded) return;
  window.minhajVoiceLoaded = true;

  let voiceEnabled = true;
  let currentAudio = null;
  let currentAudioURL = null;
  let selectedSpeaker = "";

  const spokenMessages = new WeakSet();

  const VOICE_API =
    "https://minhaj-ai.netlify.app/.netlify/functions/speak";

  // Voice controls
  const panel = document.createElement("div");

  Object.assign(panel.style, {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    zIndex: "99999",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "12px",
    background: "#071a2c",
    border: "1px solid #00d9ff",
    borderRadius: "12px"
  });

  const button = document.createElement("button");
  button.textContent = "🔊 Voice ON";

  const speakerSelect = document.createElement("select");
  speakerSelect.innerHTML =
    '<option value="">Default Computer Speaker</option>';

  Object.assign(button.style, {
    padding: "10px",
    borderRadius: "8px",
    border: "1px solid #00d9ff",
    background: "#071a2c",
    color: "#00e5ff",
    cursor: "pointer"
  });

  Object.assign(speakerSelect.style, {
    padding: "9px",
    borderRadius: "8px",
    background: "#102b40",
    color: "#ffffff",
    border: "1px solid #00d9ff",
    maxWidth: "220px"
  });

  panel.appendChild(button);
  panel.appendChild(speakerSelect);
  document.body.appendChild(panel);

  button.onclick = () => {
    voiceEnabled = !voiceEnabled;

    button.textContent = voiceEnabled
      ? "🔊 Voice ON"
      : "🔇 Voice OFF";

    if (!voiceEnabled) stopSpeaking();
  };

  // Load available computer speakers
  async function loadSpeakers() {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        console.warn("Audio device listing unavailable");
        return;
      }

      const devices =
        await navigator.mediaDevices.enumerateDevices();

      const speakers = devices.filter(
        device => device.kind === "audiooutput"
      );

      speakerSelect.innerHTML =
        '<option value="">Default Computer Speaker</option>';

      speakers.forEach((device, index) => {
        const option = document.createElement("option");

        option.value = device.deviceId;
        option.textContent =
          device.label || "Speaker " + (index + 1);

        speakerSelect.appendChild(option);
      });

      speakerSelect.value = selectedSpeaker;

    } catch (error) {
      console.error("Speaker detection error:", error);
    }
  }

  speakerSelect.onchange = () => {
    selectedSpeaker = speakerSelect.value;

    if (currentAudio && currentAudio.setSinkId) {
      currentAudio.setSinkId(selectedSpeaker)
        .catch(error => {
          console.error("Speaker selection error:", error);
        });
    }
  };

  function stopSpeaking() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = "";
      currentAudio = null;
    }

    if (currentAudioURL) {
      URL.revokeObjectURL(currentAudioURL);
      currentAudioURL = null;
    }
  }

  // Play AI voice through selected computer speaker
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
        throw new Error(
          "Gemini Voice Server Error: " + response.status
        );
      }

      const audioBlob = await response.blob();

      if (!audioBlob.size) {
        throw new Error("Audio পাওয়া যায়নি");
      }

      if (!voiceEnabled) return;

      currentAudioURL = URL.createObjectURL(audioBlob);
      currentAudio = new Audio(currentAudioURL);

      // Select computer speaker
      if (
        selectedSpeaker &&
        typeof currentAudio.setSinkId === "function"
      ) {
        await currentAudio.setSinkId(selectedSpeaker);
      }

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

  window.minhajSpeak = speak;
  window.minhajStopSpeaking = stopSpeaking;
  window.minhajLoadSpeakers = loadSpeakers;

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

        messages.push(
          ...node.querySelectorAll(".ai-message")
        );

        for (const message of messages) {
          if (spokenMessages.has(message)) continue;

          spokenMessages.add(message);

          const text = message.innerText
            .replace(/^AI:\s*/i, "")
            .trim();

          if (
            text &&
            !text.includes(
              "AI response service will be connected"
            )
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

  loadSpeakers();

  if (navigator.mediaDevices?.addEventListener) {
    navigator.mediaDevices.addEventListener(
      "devicechange",
      loadSpeakers
    );
  }

  console.log("MINHAJ Voice + Speaker Selection Ready");

})();
