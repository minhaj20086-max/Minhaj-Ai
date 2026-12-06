const { app, BrowserWindow, shell, dialog } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');
const control = require('./control-server');
let win;
function checkOllama(){return new Promise(resolve=>{http.get('http://127.0.0.1:11434/api/tags',res=>{res.resume();resolve(res.statusCode===200)}).on('error',()=>resolve(false));});}
function openApp(){win=new BrowserWindow({width:1500,height:950,minWidth:900,minHeight:650,backgroundColor:'#03090e',autoHideMenuBar:true,webPreferences:{webSecurity:false,contextIsolation:true,nodeIntegration:false}});win.loadFile(path.join(__dirname,'index.html'));win.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return {action:'deny'};});}
app.whenReady().then(async()=>{
 openApp();
 dialog.showMessageBox(win,{type:'info',title:'MINHAJ AI — Phone to PC Control',message:'Windows Control Bridge চালু হয়েছে।',detail:'একই নিরাপদ Wi-Fi-তে ফোন যুক্ত করো।\nPC address: '+(control.addresses.length?control.addresses.map(ip=>'http://'+ip+':'+control.port).join('\n'):'PC-এর IPv4 address দেখো')+'\nPairing PIN: '+control.pin+'\nএই PIN কাউকে দিও না। ফোনের MINHAJ AI Remote Control অংশে address ও PIN বসাও।',buttons:['OK']});
 const ok=await checkOllama();
 if(!ok)dialog.showMessageBox(win,{type:'info',title:'MINHAJ AI — Free AI setup',message:'Dashboard is ready. For AI conversations, install free Ollama and download the Qwen model.',detail:'1. Install Ollama from https://ollama.com/download\n2. Open Terminal and run: ollama run qwen2.5:3b\n3. Keep Ollama running, then restart MINHAJ AI.\nThe app uses free local AI; the first model download needs internet.',buttons:['OK','Open Ollama download'],defaultId:0}).then(r=>{if(r.response===1)shell.openExternal('https://ollama.com/download');});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
app.on('before-quit',()=>control.server.close());
app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)openApp();});
