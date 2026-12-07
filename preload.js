const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("MyraDesktop", Object.freeze({
  openApp: appKey => ipcRenderer.invoke("myra:open-app", appKey),
  openSettings: panel => ipcRenderer.invoke("myra:open-settings", panel),
  buildWindows: () => ipcRenderer.invoke("minhaj:build-windows"),
  onBuildProgress: callback => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, message) => callback(String(message));
    ipcRenderer.on("minhaj:build-progress", listener);
    return () => ipcRenderer.removeListener("minhaj:build-progress", listener);
  }
}));
