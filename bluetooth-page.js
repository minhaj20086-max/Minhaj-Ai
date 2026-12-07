/* MINHAJ AI Bluetooth discovery and speaker routing UI. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const page = $("bluetoothPage");
  const setStatus = message => { const node = $("bluetoothStatus"); if (node) node.textContent = message; };
  const setVoiceStatus = message => { const node = $("bluetoothVoiceStatus"); if (node) node.textContent = message; };
  let devices = [];
  let selectedAddress = null;
  const renderDevices = () => {
    const list = $("bluetoothDeviceList");
    const count = $("bluetoothScanCount");
    if (!list) return;
    if (count) count.textContent = devices.length + "টি ডিভাইস পাওয়া গেছে";
    if (!devices.length) {
      list.innerHTML = '<div class="bluetooth-empty">কোনো ডিভাইস পাওয়া যায়নি। স্পিকার Pairing Mode-এ দিয়ে আবার Scan করুন।</div>';
      return;
    }
    list.replaceChildren();
    devices.forEach(device => {
      const row = document.createElement("div");
      row.className = "bluetooth-device-row";
      const info = document.createElement("div");
      info.className = "bluetooth-device-info";
      const name = document.createElement("b");
      name.textContent = device.name || "Unknown Bluetooth device";
      const detail = document.createElement("small");
      detail.textContent = (device.connected ? "Connected" : device.paired ? "আগে Pair করা" : "নতুন ডিভাইস") + " • " + device.address;
      info.append(name, detail);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = selectedAddress === device.address ? "Selected" : "Connect";
      button.addEventListener("click", () => connectDevice(device));
      row.append(info, button);
      list.append(row);
    });
  };
  const scanDevices = async () => {
    const button = $("bluetoothScan");
    if (!window.MyraDesktop?.bluetoothScan) {
      setStatus("Bluetooth Scan শুধু Windows Desktop App-এ পাওয়া যাবে।");
      return;
    }
    if (button) { button.disabled = true; button.textContent = "⏳ Scanning…"; }
    setStatus("আশপাশের Bluetooth ডিভাইস খোঁজা হচ্ছে…");
    try {
      devices = await window.MyraDesktop.bluetoothScan();
      selectedAddress = null;
      renderDevices();
      setStatus(devices.length ? "ডিভাইস পাওয়া গেছে। তালিকা থেকে স্পিকার নির্বাচন করুন।" : "কোনো ডিভাইস পাওয়া যায়নি। স্পিকার Pairing Mode-এ আছে কি না দেখুন।");
    } catch (error) {
      setStatus(error.message || "Bluetooth Scan করা যায়নি।");
    } finally {
      if (button) { button.disabled = false; button.textContent = "🔍 Search Devices"; }
    }
  };
  const connectDevice = async device => {
    selectedAddress = device.address;
    renderDevices();
    try {
      if (!window.MyraDesktop || !window.MyraDesktop.bluetoothPair) throw new Error("Bluetooth Pair ফিচারটি Windows Desktop App-এ পাওয়া যায়নি।");
      setStatus('"' + device.name + '"-এর সঙ্গে Windows Bluetooth Pairing শুরু হচ্ছে…');
      const result = await window.MyraDesktop.bluetoothPair(device.address);
      setStatus(result && result.message ? result.message : "Pairing request সম্পন্ন। Windows Bluetooth Settings-এ Audio Connect নিশ্চিত করুন।");
      devices = await window.MyraDesktop.bluetoothScan();
      renderDevices();
    } catch (error) {
      setStatus((error.message || "Pair করা যায়নি।") + " Windows Bluetooth Settings খুলছি—সেখানে Pair/Connect করুন।");
      try { await window.MyraDesktop.openSettings("bluetooth"); } catch (ignored) {}
    }
  };
  const openPage = () => {
    if (page) page.hidden = false;
    setStatus("Search Devices চাপুন, কাছাকাছি Bluetooth ডিভাইসের নাম দেখা যাবে।");
    scanDevices();
  };
  const closePage = () => { if (page) page.hidden = true; };
  $("bluetoothPageBtn")?.addEventListener("click", openPage);
  $("bluetoothPageClose")?.addEventListener("click", closePage);
  $("bluetoothScan")?.addEventListener("click", scanDevices);
  $("bluetoothOpenSettings")?.addEventListener("click", async () => {
    try {
      if (!window.MyraDesktop?.openSettings) throw new Error("Windows Desktop App-এ চালু করুন।");
      await window.MyraDesktop.openSettings("bluetooth");
      setStatus("Windows Bluetooth Settings খোলা হয়েছে। Pair/Connect সম্পন্ন করে আবার Scan করুন।");
    } catch (error) { setStatus(error.message || "Bluetooth Settings খোলা যায়নি।"); }
  });
  $("bluetoothOpenSound")?.addEventListener("click", async () => {
    try {
      if (!window.MyraDesktop?.openSettings) throw new Error("Windows Desktop App-এ চালু করুন।");
      await window.MyraDesktop.openSettings("sound");
      setStatus("Sound Settings থেকে Bluetooth স্পিকারকে Output হিসেবে নির্বাচন করুন।");
    } catch (error) { setStatus(error.message || "Sound Settings খোলা যায়নি।"); }
  });
  $("bluetoothVoiceCommand")?.addEventListener("click", async () => {
    const button = $("bluetoothVoiceCommand");
    if (button) button.disabled = true;
    setVoiceStatus("MINHAJ AI মাইক্রোফোনে আপনার কথা শুনছে…");
    try {
      if (!window.MyraCommander?.listen) throw new Error("Voice command module পাওয়া যায়নি।");
      await window.MyraCommander.listen();
      setVoiceStatus("কমান্ড গ্রহণের চেষ্টা সম্পন্ন। Windows-এর Default Audio Output-এ উত্তর শোনা যাবে।");
    } catch (error) {
      setVoiceStatus("কমান্ড চালু হয়নি: " + (error.message || "Microphone permission পরীক্ষা করুন।"));
    } finally {
      if (button) button.disabled = false;
    }
  });
  // Initial discovery is informational; Windows remains responsible for reconnecting paired audio profiles.
  window.addEventListener("DOMContentLoaded", () => {
    if (window.MyraDesktop?.bluetoothScan) scanDevices();
  }, { once: true });
})();