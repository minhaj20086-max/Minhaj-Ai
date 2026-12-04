const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("minhajDesktop",{saveApiKey:key=>ipcRenderer.invoke("settings:save-api-key",key),hasApiKey:()=>ipcRenderer.invoke("settings:has-api-key"),chat:data=>ipcRenderer.invoke("gemini:chat",data),speak:text=>ipcRenderer.invoke("gemini:speak",text),openApp:name=>ipcRenderer.invoke("computer:open-app",name)});
