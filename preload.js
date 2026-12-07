const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("MyraDesktop", Object.freeze({
  openApp: appKey => ipcRenderer.invoke("myra:open-app", appKey),
  openSettings: panel => ipcRenderer.invoke("myra:open-settings", panel)
}));
