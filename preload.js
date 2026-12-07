const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("MyraDesktop", Object.freeze({
  openApp: appKey => ipcRenderer.invoke("myra:open-app", appKey),
  openSettings: panel => ipcRenderer.invoke("myra:open-settings", panel),
  bluetoothScan: () => ipcRenderer.invoke("myra:bluetooth-scan"),
  bluetoothPair: address => ipcRenderer.invoke("myra:bluetooth-pair", address),
  pressKey: key => ipcRenderer.invoke("minhaj:press-key", key),
  typeText: text => ipcRenderer.invoke("minhaj:type-text", text),
  mouseMove: (x, y) => ipcRenderer.invoke("minhaj:mouse-move", { x, y }),
  mouseClick: () => ipcRenderer.invoke("minhaj:mouse-click"),
  startPhoneMic: () => ipcRenderer.invoke("minhaj:phone-mic-start"),
  createPhoneMicQr: url => ipcRenderer.invoke("minhaj:phone-mic-qr", url),
  stopPhoneMic: () => ipcRenderer.invoke("minhaj:phone-mic-stop"),
  onPhoneTranscript: callback => { if (typeof callback !== "function") return () => {}; const listener = (_event, text) => callback(text); ipcRenderer.on("minhaj:phone-transcript", listener); return () => ipcRenderer.removeListener("minhaj:phone-transcript", listener); }
}));
