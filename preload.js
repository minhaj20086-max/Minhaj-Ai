const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("MyraDesktop", Object.freeze({
  openFiles: location => ipcRenderer.invoke("myra:open-files", location),
  notifyTaskCompleted: payload => ipcRenderer.invoke("myra:task-completed-notification", payload),
  diagnosePC: () => ipcRenderer.invoke("minhaj:pc-diagnostics"),
  getMemoryInfo: () => ipcRenderer.invoke("myra:memory-info"),
  getPcPairingInfo: () => ipcRenderer.invoke("myra:pc-pairing-info"),
  setPcOllamaEnabled: enabled => ipcRenderer.invoke("myra:set-ollama-enabled", !!enabled),
  repairPC: action => ipcRenderer.invoke("minhaj:pc-repair", action),
  importUpdateZip: () => ipcRenderer.invoke("minhaj:import-update-zip"),
  openBrowser: url => ipcRenderer.invoke("myra:open-browser", url),
  listApps: () => ipcRenderer.invoke("myra:list-apps"),
  openApp: appKey => ipcRenderer.invoke("myra:open-app", appKey),
  closeApp: appName => ipcRenderer.invoke("myra:close-app", appName),
  openSettings: panel => ipcRenderer.invoke("myra:open-settings", panel),
  buildWindows: () => ipcRenderer.invoke("minhaj:build-windows"),
  onBuildProgress: callback => {
    if (typeof callback !== "function") return () => {};
    const listener = (_event, message) => callback(String(message));
    ipcRenderer.on("minhaj:build-progress", listener);
    return () => ipcRenderer.removeListener("minhaj:build-progress", listener);
  }
}));
