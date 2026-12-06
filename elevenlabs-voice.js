/* MINHAJ AI — ElevenLabs TTS client.
   The API key stays on the server. Configure the server URL in voice-config.js.
*/
(() => {
  "use strict";
  let currentAudio = null;
  async function speak(text, character = "myra") {
    const endpoint = String(window.MINHAJ_AI_TTS_ENDPOINT || "").trim();
    if (!endpoint) return false;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: String(text || ""), character })
    });
    if (!response.ok) throw new Error("ElevenLabs proxy returned HTTP " + response.status);
    const blob = await response.blob();
    if (!blob.type.startsWith("audio/")) throw new Error("TTS server did not return audio");
    if (currentAudio) {
      currentAudio.pause();
      URL.revokeObjectURL(currentAudio.src);
    }
    currentAudio = new Audio(URL.createObjectURL(blob));
    const animation = document.getElementById("voiceAnimation");
    currentAudio.onplay = () => animation?.classList.add("active");
    currentAudio.onended = currentAudio.onerror = () => animation?.classList.remove("active");
    await currentAudio.play();
    return true;
  }
  function stop() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      URL.revokeObjectURL(currentAudio.src);
      currentAudio = null;
    }
  }
  window.MinhajElevenLabs = { speak, stop };
})();
