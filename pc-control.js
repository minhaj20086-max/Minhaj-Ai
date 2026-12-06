/* =================================
   MINHAJ AI PC CONTROL
   Music Player
   Memory Card / File Reader
   PC Shutdown Request
================================= */

const MinhajAIPC = (() => {
  let audioPlayer = null;
  let currentAudioUrl = null;

  // 1. MUSIC PLAYER
  function playMusic() {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "audio/*";

    picker.onchange = () => {
      const file = picker.files && picker.files[0];
      if (!file) return;

      if (audioPlayer) {
        audioPlayer.pause();
        if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
      }

      currentAudioUrl = URL.createObjectURL(file);
      audioPlayer = new Audio(currentAudioUrl);
      audioPlayer.play().catch(error => {
        console.error("MINHAJ AI: গান চালানো যায়নি", error);
      });

      console.log("MINHAJ AI: গান চালু হয়েছে -", file.name);
    };

    picker.click();
  }

  function stopMusic() {
    if (audioPlayer) {
      audioPlayer.pause();
      audioPlayer.currentTime = 0;
    }
  }

  // 2. MEMORY CARD / FILE READER
  function loadMemoryCard() {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.multiple = true;

    picker.onchange = () => {
      const files = Array.from(picker.files || []);
      if (!files.length) return;

      console.log("MINHAJ AI: নির্বাচিত ফাইল:");
      files.forEach(file => {
        console.log(file.name, file.size, "bytes");
      });

      alert(files.map(file => file.name).join("\n"));
    };

    picker.click();
  }

  // 3. PC SHUTDOWN
  async function shutdownPC() {
    const confirmed = confirm(
      "তুমি কি সত্যিই কম্পিউটার বন্ধ করতে চাও?"
    );

    if (!confirmed) return;

    alert(
      "PC Shutdown চালু করতে MINHAJ AI PC Companion Software প্রয়োজন।"
    );

    console.log(
      "MINHAJ AI: Shutdown request - Companion Software required."
    );
  }

  return {
    playMusic,
    stopMusic,
    loadMemoryCard,
    shutdownPC
  };
})();

// MINHAJ AI VOICE COMMANDS
function minhajAIPCCommand(text) {
  const command = String(text || "").toLowerCase();

  if (command.includes("গান চালাও") || command.includes("music play")) {
    MinhajAIPC.playMusic();
    return true;
  }

  if (command.includes("গান বন্ধ") || command.includes("stop music")) {
    MinhajAIPC.stopMusic();
    return true;
  }

  if (command.includes("মেমোরি কার্ড") || command.includes("ফাইল দেখাও")) {
    MinhajAIPC.loadMemoryCard();
    return true;
  }

  if (command.includes("কম্পিউটার বন্ধ") || command.includes("shutdown")) {
    MinhajAIPC.shutdownPC();
    return true;
  }

  return false;
}

window.MinhajAIPC = MinhajAIPC;
window.minhajAIPCCommand = minhajAIPCCommand;

console.log("MINHAJ AI PC CONTROL READY!");
