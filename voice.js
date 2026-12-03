(function () {
  if (window.MINHAJVoiceLoaded) return;
  window.MINHAJVoiceLoaded = true;

  let voiceEnabled = true;
  let currentAudio = null;
  let currentAudioURL = null;
  let selectedSpeaker = "";
  let spokenMessages = new WeakSet();

  const Voice = {
    enabled: true,

    enable() {
      voiceEnabled = true;
      this.enabled = true;
      console.log("MINHAJ Voice Enabled");
    },

    disable() {
      voiceEnabled = false;
      this.enabled = false;
      stopSpeaking();
      console.log("MINHAJ Voice Disabled");
    },

    async loadSpeakers() {
      return loadSpeakers();
    },

    selectSpeaker(deviceId) {
      selectedSpeaker = deviceId || "";
      localStorage.setItem(
        "minhajSelectedSpeaker",
        selectedSpeaker
      );
    },

    speak(text) {
      return speak(text);
    },

    stop() {
      stopSpeaking();
    }
  };

  function stopSpeaking() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }

    if (currentAudioURL) {
      URL.revokeObjectURL(currentAudioURL);
      currentAudioURL = null;
    }
  }

  async function loadSpeakers() {
    if (!navigator.mediaDevices?.enumerateDevices) {
      console.warn("Audio device selection unavailable");
      return [];
    }

    try {
      const devices =
        await navigator.mediaDevices.enumerateDevices();

      const speakers = devices.filter(
        device => device.kind === "audiooutput"
      );

      selectedSpeaker =
        localStorage.getItem("minhajSelectedSpeaker") || "";

      if (
        selectedSpeaker &&
        !speakers.some(
          device => device.deviceId === selectedSpeaker
        )
      ) {
        selectedSpeaker = "";
      }

      console.log("Available Speakers:", speakers);

      window.dispatchEvent(
        new CustomEvent("minhaj-speakers-loaded", {
          detail: speakers
        })
      );

      return speakers;

    } catch (error) {
      console.error("Speaker Loading Error:", error);
      return [];
    }
  }

  async function speak(text) {
    if (!voiceEnabled || !text) return;

    const cleanText = String(text).trim();
    if (!cleanText) return;

    try {
      stopSpeaking();

      const response = await fetch(
        "http://127.0.0.1:5000/tts",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            text: cleanText
          })
        }
      );

      if (!response.ok) {
        throw new Error(
          "Voice Server Error: " + response.status
        );
      }

      const audioBlob = await response.blob();

      if (!audioBlob.size) {
        throw new Error("Audio পাওয়া যায়নি");
      }

      if (!voiceEnabled) return;

      currentAudioURL = URL.createObjectURL(audioBlob);
      currentAudio = new Audio(currentAudioURL);

      if (
        selectedSpeaker &&
        typeof currentAudio.setSinkId === "function"
      ) {
        try {
          await currentAudio.setSinkId(selectedSpeaker);
        } catch (error) {
          console.warn("Speaker selection failed:", error);
        }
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

  window.MINHAJVoice = Voice;
  window.minhajSpeak = speak;
  window.minhajStopSpeaking = stopSpeaking;
  window.minhajLoadSpeakers = loadSpeakers;

  // Automatically read new AI replies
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

  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  loadSpeakers();

  if (navigator.mediaDevices?.addEventListener) {
    navigator.mediaDevices.addEventListener(
      "devicechange",
      loadSpeakers
    );
  }

  console.log("MINHAJ Voice + Speaker Selection Ready");
})();
