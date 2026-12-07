/* MINHAJ AI Bluetooth pairing page and speaker routing helper. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const page = $("bluetoothPage");
  const setStatus = message => { const node = $("bluetoothStatus"); if (node) node.textContent = message; };
  const setVoiceStatus = message => { const node = $("bluetoothVoiceStatus"); if (node) node.textContent = message; };
  const openPage = () => {
    if (page) page.hidden = false;
    setStatus(window.MyraDesktop ? "Windows Desktop App প্রস্তুত। Bluetooth সেটিংস থেকে ডিভাইস Pair/Connect করুন।" : "এই পেজটি Windows Desktop App-এ Bluetooth Settings খুলতে পারবে।");
  };
  const closePage = () => { if (page) page.hidden = true; };
  $("bluetoothPageBtn")?.addEventListener("click", openPage);
  $("bluetoothPageClose")?.addEventListener("click", closePage);
  $("bluetoothOpenSettings")?.addEventListener("click", async () => {
    try {
      if (!window.MyraDesktop?.openSettings) throw new Error("Bluetooth pairing-এর জন্য Windows Desktop App চালু করুন।");
      await window.MyraDesktop.openSettings("bluetooth");
      setStatus("Windows Bluetooth Settings খোলা হয়েছে। Add device → Bluetooth থেকে আপনার স্পিকার নির্বাচন করুন।");
    } catch (error) { setStatus(error.message || "Bluetooth Settings খোলা যায়নি।"); }
  });
  $("bluetoothOpenSound")?.addEventListener("click", async () => {
    try {
      if (!window.MyraDesktop?.openSettings) throw new Error("Sound Output নির্বাচন করতে Windows Desktop App চালু করুন।");
      await window.MyraDesktop.openSettings("sound");
      setStatus("Windows Sound Settings খোলা হয়েছে। Output তালিকা থেকে Bluetooth স্পিকার নির্বাচন করে Default করুন।");
    } catch (error) { setStatus(error.message || "Sound Settings খোলা যায়নি।"); }
  });
  $("bluetoothVoiceCommand")?.addEventListener("click", async () => {
    const button = $("bluetoothVoiceCommand");
    if (button) button.disabled = true;
    setVoiceStatus("MINHAJ AI মাইক্রোফোনে আপনার কথা শুনছে…");
    try {
      if (!window.MyraCommander?.listen) throw new Error("Voice command module পাওয়া যায়নি।");
      await window.MyraCommander.listen();
      setVoiceStatus("কমান্ড গ্রহণের চেষ্টা সম্পন্ন। MINHAJ AI-এর উত্তর Windows-এর Default Output-এ শোনা যাবে।");
    } catch (error) {
      setVoiceStatus("কমান্ড চালু হয়নি: " + (error.message || "Microphone permission পরীক্ষা করুন।"));
    } finally {
      if (button) button.disabled = false;
    }
  });
})();
