const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('minhajDesktop', {
  openApp: (name) => ipcRenderer.invoke('computer:open-app', name)
});
