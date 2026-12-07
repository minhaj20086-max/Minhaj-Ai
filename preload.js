const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("MyraDesktop", Object.freeze({
  openApp: appKey => ipcRenderer.invoke("myra:open-app", appKey),
  openWhatsAppChat: payload => ipcRenderer.invoke("myra:whatsapp-chat", payload),
  openSettings: panel => ipcRenderer.invoke("myra:open-settings", panel),
  buildWindows: () => ipcRenderer.invoke("minhaj:build-windows"),
  saveApprovedFile: payload => ipcRenderer.invoke("minhaj:save-approved-file", payload),
  onBuildProgress: callback => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, message) => callback(String(message));
    ipcRenderer.on("minhaj:build-progress", listener);
    return () => ipcRenderer.removeListener("minhaj:build-progress", listener);
  }
}));
