const { app, BrowserWindow, ipcMain, safeStorage } = require("electron");
const path = require("path");
const fs = require("fs");
const GEMINI_CHAT_MODEL = "gemini-2.5-flash";
const GEMINI_TTS_MODEL = "gemini-2.5-flash-preview-tts";
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
function settingsPath(){return path.join(app.getPath("userData"),"minhaj-secure-settings.json");}
function readStoredKey(name){try{if(!safeStorage.isEncryptionAvailable())return "";const s=JSON.parse(fs.readFileSync(settingsPath(),"utf8"));const value=s[name];return value?safeStorage.decryptString(Buffer.from(value,"base64")):"";}catch(_){return "";}}
function readKey(){return readStoredKey("encryptedGeminiApiKey")||readStoredKey("encryptedApiKey");}
function saveStoredKey(name,key){if(!safeStorage.isEncryptionAvailable())throw new Error("এই কম্পিউটারে encrypted key storage পাওয়া যায়নি।");fs.mkdirSync(path.dirname(settingsPath()),{recursive:true});let s={};try{s=JSON.parse(fs.readFileSync(settingsPath(),"utf8"));}catch(_){}s[name]=safeStorage.encryptString(key).toString("base64");fs.writeFileSync(settingsPath(),JSON.stringify(s),{mode:0o600});}
function saveKey(key){saveStoredKey("encryptedGeminiApiKey",key);}
async function groqChat(body){const key=readStoredKey("encryptedGroqApiKey");if(!key)throw new Error("প্রথমে Settings থেকে Groq API key সংরক্ষণ করো।");const response=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify(body)});const data=await response.json().catch(()=>({}));if(!response.ok){if(response.status===429)throw new Error("Groq-এর ফ্রি ব্যবহারের সীমা আপাতত শেষ। কিছুক্ষণ পরে আবার চেষ্টা করো।");throw new Error(data.error?.message||"Groq API error "+response.status);}return data;}
function decodeXml(value){return String(value||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).trim();}
async function searchWeb(query){const q=String(query||"").trim().slice(0,240);if(!q)throw new Error("কী খুঁজতে হবে তা লিখো।");const url="https://www.bing.com/search?format=rss&q="+encodeURIComponent(q);const response=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 MINHAJ-AI/1.0","Accept":"application/rss+xml, application/xml, text/xml"},signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error("ওয়েব সার্চ সাড়া দেয়নি ("+response.status+")");const xml=await response.text();const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,6).map(match=>{const part=match[1];const tag=name=>decodeXml(part.match(new RegExp("<"+name+">([\\s\\S]*?)<\/"+name+">","i"))?.[1]||"");const title=tag("title"),link=tag("link"),description=tag("description");return{title,link,description};}).filter(x=>x.title&&/^https?:\/\//i.test(x.link));if(!items.length)throw new Error("এই বিষয়ে নির্ভরযোগ্য সার্চ ফলাফল পাওয়া যায়নি।");return{ok:true,query:q,results:items};}
async function gemini(model,key,body){const r=await fetch(API+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||"Gemini API error "+r.status);return d;}
function pcmToWav(base64,mime){const pcm=Buffer.from(base64,"base64");const mimeText=String(mime||"").toLowerCase();if(mimeText.includes("audio/l16")){for(let i=0;i+1<pcm.length;i+=2){const t=pcm[i];pcm[i]=pcm[i+1];pcm[i+1]=t;}}const ratePart=mimeText.split("rate=")[1]||"";const rate=Number.parseInt(ratePart,10)||24000;const header=Buffer.alloc(44);header.write("RIFF",0);header.writeUInt32LE(36+pcm.length,4);header.write("WAVE",8);header.write("fmt ",12);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write("data",36);header.writeUInt32LE(pcm.length,40);return Buffer.concat([header,pcm]).toString("base64");}
ipcMain.handle("bluetooth:open-settings",async()=>{if(process.platform!=="win32")return{ok:false,error:"Bluetooth pairing settings এই ফিচারে শুধু Windows Desktop-এ পাওয়া যাবে।"};try{const{shell}=require("electron");await shell.openExternal("ms-settings:bluetooth");return{ok:true};}catch(e){return{ok:false,error:e.message};}});
ipcMain.handle("settings:save-api-key",async(_e,v)=>{const k=String(v||"").trim();if(k.length<20||k.length>300)return{ok:false,error:"সঠিক Gemini API key দাও।"};try{saveKey(k);return{ok:true};}catch(e){return{ok:false,error:e.message};}});
ipcMain.handle("settings:has-api-key",async()=>({configured:Boolean(readKey())}));
ipcMain.handle("settings:save-groq-api-key",async(_e,v)=>{const k=String(v||"").trim();if(k.length<20||k.length>300)return{ok:false,error:"সঠিক Groq API key দাও।"};try{saveStoredKey("encryptedGroqApiKey",k);return{ok:true};}catch(e){return{ok:false,error:e.message};}});
ipcMain.handle("settings:has-groq-api-key",async()=>({configured:Boolean(readStoredKey("encryptedGroqApiKey"))}));
const MINHAJ_WORKER_URL = "https://minhaj-ai.minhaj20086.workers.dev";

 // Local Ollama fallback. No API key or paid cloud service is used.
 const OLLAMA_URL = "http://127.0.0.1:11434";
 const OLLAMA_MODEL = "qwen2.5:14b";
 async function ollamaStatus(){
   try{
     const response=await fetch(OLLAMA_URL+"/api/tags",{signal:AbortSignal.timeout(2500)});
     if(!response.ok)throw new Error("Ollama HTTP "+response.status);
     const data=await response.json();
     const models=Array.isArray(data.models)?data.models.map(x=>x.name):[];
     return {ok:true,available:true,model:OLLAMA_MODEL,installed:models.some(x=>x===OLLAMA_MODEL||x.startsWith(OLLAMA_MODEL+":")),models};
   }catch(_){return {ok:true,available:false,model:OLLAMA_MODEL,installed:false,models:[]};}
 }
 async function ollamaChat(payload){
   const status=await ollamaStatus();
   if(!status.available)throw new Error("অনলাইন AI বন্ধ এবং Ollama চালু নেই। Windows-এ Ollama চালু করো।");
   if(!status.installed)throw new Error("Ollama চালু আছে, কিন্তু "+OLLAMA_MODEL+" মডেলটি ইনস্টল নেই। Terminal-এ চালাও: ollama pull "+OLLAMA_MODEL);
   const messages=[{role:"system",content:String(payload.systemPrompt||"তুমি MINHAJ AI-এর সহায়ক স্থানীয় AI। বাংলায় উত্তর দাও।").slice(0,8000)}];
   for(const item of (Array.isArray(payload.history)?payload.history.slice(-12):[])){
     if(item&&["user","assistant","model"].includes(item.role)&&typeof item.content==="string")messages.push({role:item.role==="model"?"assistant":item.role,content:item.content.slice(0,5000)});
   }
   messages.push({role:"user",content:String(payload.message||"").slice(0,12000)+"\n\nপ্রাসঙ্গিক স্মৃতি: "+JSON.stringify(payload.memory||{}).slice(0,6000)});
   const response=await fetch(OLLAMA_URL+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:OLLAMA_MODEL,messages,stream:false,options:{temperature:0.6,num_ctx:8192}}),signal:AbortSignal.timeout(180000)});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"Ollama local model error "+response.status);
   const reply=String(data.message?.content||"").trim();
   if(!reply)throw new Error("Ollama কোনো উত্তর দেয়নি।");
   return {ok:true,reply,provider:"ollama",model:OLLAMA_MODEL};
 }
 ipcMain.handle("ollama:status",async()=>ollamaStatus());

ipcMain.handle("groq:chat",async(_e,p={})=>{
  const message=String(p.message||"").trim();
  if(!message||message.length>12000)return{ok:false,error:"বার্তাটি খালি অথবা অতিরিক্ত বড়।"};
  const payload={message,memory:p.memory||{},history:Array.isArray(p.history)?p.history.slice(-16):[],systemPrompt:String(p.systemPrompt||"তুমি MINHAJ AI, বন্ধুসুলভ বাংলা সহকারী।").slice(0,5000)};
  try{
    const response=await fetch(MINHAJ_WORKER_URL+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.ok)throw new Error(data.error||"MINHAJ AI online service error "+response.status);
    return{ok:true,reply:data.reply};
  }catch(e){
    console.warn("Online AI unavailable; trying local Ollama:",e.message);
    try{return await ollamaChat(payload);}catch(localError){return{ok:false,error:String(localError.message||localError).slice(0,500),provider:"none"};}
  }
});
ipcMain.handle("research:web-search",async(_e,p={})=>{try{return await searchWeb(p.query);}catch(e){return{ok:false,error:String(e.message||e).slice(0,400)};}});
ipcMain.handle("gemini:chat",async(_e,p={})=>{const key=readKey();if(!key)return{ok:false,error:"প্রথমে Settings থেকে Gemini API key সংরক্ষণ করো।"};const message=String(p.message||"").trim();if(!message||message.length>12000)return{ok:false,error:"বার্তাটি খালি অথবা অতিরিক্ত বড়।"};const memory=JSON.stringify(p.memory||{}).slice(0,12000);const system=String(p.systemPrompt||"তুমি MINHAJ AI, বন্ধুসুলভ বাংলা সহকারী।").slice(0,5000);const history=Array.isArray(p.history)?p.history.slice(-16):[];const contents=history.filter(x=>x&&["user","model"].includes(x.role)&&typeof x.content==="string").map(x=>({role:x.role,parts:[{text:x.content.slice(0,6000)}]}));contents.push({role:"user",parts:[{text:message}]});try{const d=await gemini(GEMINI_CHAT_MODEL,key,{systemInstruction:{parts:[{text:system+"\n\nব্যবহারকারীর স্মৃতি (প্রাসঙ্গিক হলে ব্যবহার করবে):\n"+memory}]},contents,generationConfig:{temperature:0.7,maxOutputTokens:2048}});const reply=d.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("").trim();if(!reply)throw new Error("Gemini কোনো উত্তর দেয়নি।");return{ok:true,reply};}catch(e){console.error(e);return{ok:false,error:e.message};}});
ipcMain.handle("gemini:speak",async(_e,v)=>{const key=readKey();if(!key)return{ok:false,error:"ভয়েসের জন্য Settings-এ Gemini API key সংরক্ষণ করো।"};const text=String(typeof v==="object"?v.text:v||"").trim();const language=typeof v==="object"&&v.language==="en"?"en":"bn";const gender=typeof v==="object"&&v.gender==="male"?"male":"female";if(!text||text.length>3000)return{ok:false,error:"লেখা খালি অথবা ৩০০০ অক্ষরের বেশি।"};try{const voiceName=gender==="male"?"Puck":"Kore";const tone=gender==="male"?"a warm, friendly masculine male voice":"a warm, friendly feminine female voice";const instruction=language==="en"?"Speak naturally in English with "+tone+". Read exactly as written:\\n":"Speak naturally in Bengali with "+tone+". Read exactly as written:\\n";const d=await gemini(GEMINI_TTS_MODEL,key,{contents:[{parts:[{text:instruction+text}]}],generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName}}}}});const a=d.candidates?.[0]?.content?.parts?.find(x=>x.inlineData?.data)?.inlineData;if(!a)throw new Error("Gemini অডিও দেয়নি।");return{ok:true,audioBase64:pcmToWav(a.data,a.mimeType)};}catch(e){console.error(e);return{ok:false,error:e.message};}});
let minhajMediaWindow = null;
ipcMain.handle("media:search-youtube",async(event,p={})=>{
  const query=String(p.query||"").trim().slice(0,180);
  const kind=p.kind==="video"?"video":"music";
  if(!query)return{ok:false,error:"গান বা ভিডিওর নাম দাও।"};
  const suffix=kind==="music"?" song":" video";
  const url="https://www.youtube.com/results?search_query="+encodeURIComponent(query+suffix);
  try{
    if(minhajMediaWindow&&!minhajMediaWindow.isDestroyed()){
      await minhajMediaWindow.loadURL(url);
      minhajMediaWindow.focus();
    }else{
      minhajMediaWindow=new BrowserWindow({width:1120,height:760,minWidth:760,minHeight:560,title:"MINHAJ AI · Music & Video",backgroundColor:"#030a11",autoHideMenuBar:true,parent:BrowserWindow.fromWebContents(event.sender),webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
      minhajMediaWindow.on("closed",()=>{minhajMediaWindow=null;});
      minhajMediaWindow.webContents.setWindowOpenHandler(({url:target})=>{
        if(/^https:\/\/(www\.)?youtube\.com\//i.test(target)&&minhajMediaWindow&&!minhajMediaWindow.isDestroyed())minhajMediaWindow.loadURL(target);
        return{action:"deny"};
      });
      await minhajMediaWindow.loadURL(url);
    }
    return{ok:true,embedded:true};
  }catch(e){return{ok:false,error:e.message};}
});
ipcMain.handle("media:control-youtube",async(_e,action)=>{
  if(action!=="pause"&&action!=="play")return{ok:false,error:"Unsupported action."};
  if(!minhajMediaWindow||minhajMediaWindow.isDestroyed())return{ok:false,error:"আগে MINHAJ AI-এর Music & Video উইন্ডোতে একটি ভিডিও চালু করো।"};
  try{
    const result=await minhajMediaWindow.webContents.executeJavaScript("(()=>{const v=document.querySelector('video');if(!v)return {ok:false,error:'ভিডিও এখনো চালু হয়নি। তালিকা থেকে একটি ফলাফল বেছে নাও।'};if("+JSON.stringify(action)+"==='pause')v.pause();else v.play().catch(()=>{});return {ok:true};})()",true);
    return result;
  }catch(e){return{ok:false,error:e.message};}
});
const allowed={calculator:"calc.exe",notepad:"notepad.exe",explorer:"explorer.exe",paint:"mspaint.exe"};
ipcMain.handle("computer:open-app",async(_e,n)=>{if(process.platform!=="win32")return{ok:false,error:"Windows only"};const exe=allowed[n];if(!exe)return{ok:false,error:"App not allowed"};const{spawn}=require("child_process");return new Promise(resolve=>{const p=spawn(exe,[],{detached:true,stdio:"ignore"});p.once("spawn",()=>{p.unref();resolve({ok:true});});p.once("error",e=>resolve({ok:false,error:e.message}));});});

function runWindowsInput(script){return new Promise(resolve=>{if(process.platform!=="win32")return resolve({ok:false,error:"Computer control works on Windows desktop only."});const{execFile}=require("child_process");execFile("powershell.exe",["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-Command",script],{windowsHide:true,timeout:7000},(error)=>resolve(error?{ok:false,error:error.message}:{ok:true}));});}
ipcMain.handle("computer:mouse",async(_e,p={})=>{const action=String(p.action||"");const x=Math.round(Number(p.x)),y=Math.round(Number(p.y));if(!["move","left","right","double"].includes(action))return{ok:false,error:"Unsupported mouse action"};if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>10000||y>10000)return{ok:false,error:"Mouse coordinates are invalid"};const flags=action==="right"?"0x0008,0x0010":action==="double"?"0x0002,0x0004,0x0002,0x0004":action==="left"?"0x0002,0x0004":"";const script='Add-Type -TypeDefinition \'using System; using System.Runtime.InteropServices; public class MinhajMouse { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint dx,uint dy,uint data,UIntPtr extra); }\'; [MinhajMouse]::SetCursorPos('+x+','+y+') | Out-Null;'+(flags?flags.split(",").map(f=>'[MinhajMouse]::mouse_event('+f+',0,0,0,[UIntPtr]::Zero);').join(""):"");return runWindowsInput(script);});
ipcMain.handle("computer:key",async(_e,key)=>{const allowed={ENTER:"{ENTER}",TAB:"{TAB}",ESC:"{ESC}",BACKSPACE:"{BACKSPACE}",DELETE:"{DELETE}",SPACE:" ",UP:"{UP}",DOWN:"{DOWN}",LEFT:"{LEFT}",RIGHT:"{RIGHT}","CTRL+A":"^a","CTRL+C":"^c","CTRL+V":"^v","CTRL+S":"^s","ALT+F4":"%{F4}","WIN+E":"^{ESC}"};const k=String(key||"").toUpperCase();if(!allowed[k])return{ok:false,error:"এই কী-টি অনুমোদিত তালিকায় নেই।"};const value=allowed[k].replace(/'/g,"''");return runWindowsInput("Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('"+value+"')");});
ipcMain.handle("computer:type",async(_e,value)=>{const valueText=String(value||"");if(!valueText||valueText.length>1000)return{ok:false,error:"লেখা খালি অথবা ১০০০ অক্ষরের বেশি।"};const b=Buffer.from(valueText,"utf16le").toString("base64");const ps="$t=[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('"+b+"')); $t=$t.Replace('{','{{').Replace('}','}}').Replace('+','{+}').Replace('^','{^}').Replace('%','{%}').Replace('~','{~}').Replace('(','{(}').Replace(')','{)}'); Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait($t)";return runWindowsInput(ps);});
ipcMain.handle("elevenlabs:speak",async(_e,p={})=>{
  const text=String(p.text||"").trim();
  if(!text||text.length>3000)return{ok:false,error:"লেখা খালি অথবা ৩০০০ অক্ষরের বেশি।"};
  try{
    const response=await fetch(MINHAJ_WORKER_URL+"/api/speak",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,language:p.language==="en"?"en":"bn",gender:"female"}),signal:AbortSignal.timeout(60000)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.ok)throw new Error(data.error||"Voice service error "+response.status);
    return{ok:true,audioBase64:data.audioBase64,audioMimeType:data.audioMimeType||"audio/mpeg"};
  }catch(e){return{ok:false,error:String(e.message||e).slice(0,400)};}
});
const { dialog } = require("electron");
const vm = require("vm");
const crypto = require("crypto");
ipcMain.handle("developer:create-feature", async (event, request = {}) => {
  const description = String(request.description || "").trim();
  if (!description || description.length > 1200) return { ok: false, error: "ফিচারের বিবরণ ১২০০ অক্ষরের মধ্যে লিখো।" };
  try {
    const generated = await groqChat({
      model: "openai/gpt-oss-20b",
      temperature: 0.2,
      max_completion_tokens: 5000,
      messages: [
        { role: "system", content: "You are a cautious JavaScript feature-code generator for MINHAJ AI, an Electron desktop app. Return ONLY valid JSON with keys name, summary, code. Generate a standalone proposal module only, never modify existing files. code must be a single JavaScript file using this exact wrapper shape: (function(){\n  // feature implementation\n})();. It must not use require, import, eval, Function, process, child_process, fs, network, fetch, XMLHttpRequest, WebSocket, localStorage, cookies, or expose secrets. Do not execute code or access the filesystem. Do not change dashboard UI. Keep the code self-contained and safe. If the request cannot be implemented safely as a standalone module, return a harmless stub explaining the limitation. JSON strings must be escaped correctly." },
        { role: "user", content: "Create a standalone feature proposal for MINHAJ AI. User request: " + description }
      ]
    });
    let raw = generated.choices?.[0]?.message?.content || "";
    raw = raw.trim().replace(/^\u0060{3}(?:json)?\s*/i, "").replace(/\s*\u0060{3}$/i, "");
    const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("AI সঠিক কোড প্রস্তাব তৈরি করতে পারেনি। আবার চেষ্টা করো।");
    const proposal = JSON.parse(raw.slice(start, end + 1));
    const name = String(proposal.name || "নতুন ফিচার").slice(0, 100);
    const summary = String(proposal.summary || "ফিচার কোডের খসড়া").slice(0, 500);
    const code = String(proposal.code || "");
    if (!code || code.length > 30000) throw new Error("তৈরি করা কোড খালি অথবা সীমার বেশি।");
    if (/\b(require|import|eval|Function|process|child_process|XMLHttpRequest|WebSocket|fetch)\b/.test(code)) throw new Error("নিরাপত্তা যাচাইয়ে কোড আটকে গেছে। কোনো ফাইল বা নেটওয়ার্ক অ্যাক্সেস অনুমোদিত নয়।");
    new vm.Script(code, { filename: "feature-proposal.js" });
    const win = BrowserWindow.fromWebContents(event.sender);
    const githubConnected = Boolean(readGithubSecret("encryptedGithubAccessToken"));
    const buttons = githubConnected ? ["GitHub-এ PR পাঠাও", "শুধু খসড়া সংরক্ষণ", "বাতিল"] : ["খসড়া সংরক্ষণ", "বাতিল"];
    const choice = await dialog.showMessageBox(win, {
      type: "question",
      buttons,
      defaultId: 0,
      cancelId: buttons.length - 1,
      title: "MINHAJ AI · Feature Builder",
      message: "AI একটি ফিচার কোডের খসড়া তৈরি করেছে।",
      detail: name + "\\n\\n" + summary + "\\n\\nGitHub-এ পাঠালে এটি শুধু আলাদা proposal branch ও Pull Request হিসেবে যাবে। মূল main branch বদলাবে না এবং ফিচারটি স্বয়ংক্রিয়ভাবে অ্যাপে চালু হবে না।"
    });
    if (choice.response === buttons.length - 1) return { ok: true, saved: false, cancelled: true };
    const slug = name.toLowerCase().replace(/[^a-z0-9\\u0980-\\u09ff]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "feature";
    if (githubConnected && choice.response === 0) {
      const repository = await githubRequest("/repos/" + GITHUB_REPO);
      const base = repository.default_branch;
      const baseRef = await githubRequest("/repos/" + GITHUB_REPO + "/git/ref/heads/" + encodeURIComponent(base));
      const branch = "minhaj-ai/proposal-" + Date.now();
      await githubRequest("/repos/" + GITHUB_REPO + "/git/refs", { method: "POST", body: JSON.stringify({ ref: "refs/heads/" + branch, sha: baseRef.object.sha }) });
      const proposalPath = "features/proposals/" + slug + "-" + Date.now() + ".js";
      await githubRequest("/repos/" + GITHUB_REPO + "/contents/" + proposalPath, { method: "PUT", body: JSON.stringify({ message: "MINHAJ AI: propose " + name, branch, content: Buffer.from("// MINHAJ AI feature proposal; review before integration.\\n" + code, "utf8").toString("base64") }) });
      const pr = await githubRequest("/repos/" + GITHUB_REPO + "/pulls", { method: "POST", body: JSON.stringify({ title: "MINHAJ AI feature proposal: " + name, body: summary + "\\n\\nGenerated as a standalone proposal. It is not integrated into the app. Review and approve before merging.", head: branch, base }) });
      return { ok: true, uploaded: true, name, summary, branch, pullRequest: pr.html_url, proposalPath };
    }
    const dir = path.join(app.getPath("userData"), "feature-proposals");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, slug + "-" + crypto.randomBytes(3).toString("hex") + ".js");
    fs.writeFileSync(file, "// MINHAJ AI feature proposal; review before integration.\\n" + code, { encoding: "utf8", flag: "wx" });
    return { ok: true, saved: true, name, summary, file };
  } catch (error) {
    console.error("[MINHAJ AI developer]", error);
    return { ok: false, error: String(error.message || error).slice(0, 500) };
  }
});
function createWindow(){const win=new BrowserWindow({width:1400,height:900,minWidth:900,minHeight:650,title:"MINHAJ AI",backgroundColor:"#030a11",autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,"preload.js"),nodeIntegration:false,contextIsolation:true,sandbox:true}});win.loadFile(path.join(__dirname,"index.html"));}
app.whenReady().then(()=>{createWindow();require("./updater").startAutoUpdates(app);app.on("activate",()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});


// GitHub Developer integration: device authorization + fixed-repository PR workflow.
const GITHUB_REPO = "minhaj20086-max/Minhaj-Ai";
function saveGithubSecret(name,value){saveStoredKey(name,value);}
function readGithubSecret(name){return readStoredKey(name);}
async function githubRequest(route, options={}){
  const token=readGithubSecret("encryptedGithubAccessToken");
  if(!token)throw new Error("আগে GitHub অ্যাকাউন্ট সংযোগ করো।");
  if(!route.startsWith("/repos/"+GITHUB_REPO+"/") && route!=="/user")throw new Error("নিরাপত্তার জন্য শুধু নির্দিষ্ট MINHAJ AI রিপোজিটরিতে কাজ করা যাবে।");
  const response=await fetch("https://api.github.com"+route,{...options,headers:{"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json",...(options.headers||{})},signal:AbortSignal.timeout(30000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.message||"GitHub API error "+response.status);
  return data;
}
ipcMain.handle("github:save-client-id",async(_e,value)=>{
  const id=String(value||"").trim();
  if(id.length<8||id.length>200)return{ok:false,error:"সঠিক GitHub Client ID দাও।"};
  try{saveGithubSecret("encryptedGithubClientId",id);return{ok:true};}catch(e){return{ok:false,error:e.message};}
});
ipcMain.handle("github:status",async()=>{
  const id=readGithubSecret("encryptedGithubClientId");
  const token=readGithubSecret("encryptedGithubAccessToken");
  if(!id)return{ok:true,configured:false,connected:false,repo:GITHUB_REPO};
  if(!token)return{ok:true,configured:true,connected:false,repo:GITHUB_REPO};
  try{
    const [user,repository]=await Promise.all([githubRequest("/user"),githubRequest("/repos/"+GITHUB_REPO)]);
    return{ok:true,configured:true,connected:true,user:user.login,repo:repository.full_name,defaultBranch:repository.default_branch};
  }catch(e){return{ok:false,configured:true,connected:false,error:e.message,repo:GITHUB_REPO};}
});
ipcMain.handle("github:device-start",async()=>{
  const clientId=readGithubSecret("encryptedGithubClientId");
  if(!clientId)return{ok:false,error:"প্রথমে GitHub Client ID সংরক্ষণ করো।"};
  try{
    const response=await fetch("https://github.com/login/device/code",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,scope:"repo workflow"}).toString(),signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    if(!response.ok||data.error)throw new Error(data.error_description||data.error||"GitHub device authorization শুরু হয়নি।");
    if(!data.device_code||!data.user_code)throw new Error("GitHub device code দেয়নি।");
    saveGithubSecret("encryptedGithubDeviceCode",data.device_code);
    saveGithubSecret("encryptedGithubDeviceInterval",String(data.interval||5));
    saveGithubSecret("encryptedGithubDeviceExpiry",String(Date.now()+Number(data.expires_in||900)*1000));
    return{ok:true,userCode:data.user_code,verificationUri:data.verification_uri||"https://github.com/login/device",interval:Number(data.interval||5),expiresIn:Number(data.expires_in||900)};
  }catch(e){return{ok:false,error:String(e.message||e).slice(0,350)};}
});
ipcMain.handle("github:device-poll",async()=>{
  const clientId=readGithubSecret("encryptedGithubClientId"),deviceCode=readGithubSecret("encryptedGithubDeviceCode");
  if(!clientId||!deviceCode)return{ok:false,error:"আগে GitHub সংযোগ শুরু করো।"};
  if(Date.now()>Number(readGithubSecret("encryptedGithubDeviceExpiry")||0))return{ok:false,error:"কোডের মেয়াদ শেষ। নতুন কোড নাও।"};
  try{
    const response=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,device_code:deviceCode,grant_type:"urn:ietf:params:oauth:grant-type:device_code"}).toString(),signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    if(data.error==="authorization_pending")return{ok:true,pending:true,interval:Number(readGithubSecret("encryptedGithubDeviceInterval")||5)};
    if(data.error==="slow_down"){const next=Number(readGithubSecret("encryptedGithubDeviceInterval")||5)+5;saveGithubSecret("encryptedGithubDeviceInterval",String(next));return{ok:true,pending:true,interval:next};}
    if(data.error)throw new Error(data.error_description||data.error);
    if(!data.access_token)throw new Error("GitHub access token পাওয়া যায়নি।");
    saveGithubSecret("encryptedGithubAccessToken",data.access_token);
    if(data.refresh_token)saveGithubSecret("encryptedGithubRefreshToken",data.refresh_token);
    saveGithubSecret("encryptedGithubDeviceCode","");
    const user=await githubRequest("/user");
    const repo=await githubRequest("/repos/"+GITHUB_REPO);
    return{ok:true,connected:true,user:user.login,repo:repo.full_name};
  }catch(e){return{ok:false,error:String(e.message||e).slice(0,350)};}
});
ipcMain.handle("github:disconnect",async()=>{
  for(const key of ["encryptedGithubAccessToken","encryptedGithubRefreshToken","encryptedGithubDeviceCode","encryptedGithubDeviceExpiry","encryptedGithubDeviceInterval"])saveGithubSecret(key,"");
  return{ok:true};
});
ipcMain.handle("github:create-pr",async(_e,p={})=>{
  try{
    const files=Array.isArray(p.files)?p.files:[];
    const title=String(p.title||"MINHAJ AI feature update").trim().slice(0,120);
    const body=String(p.body||"প্রস্তাবিত পরিবর্তন MINHAJ AI-এর Developer System থেকে তৈরি।").slice(0,5000);
    if(!files.length||files.length>10)throw new Error("১ থেকে ১০টি ফাইলের পরিবর্তন দিতে হবে।");
    for(const f of files){if(!f||typeof f.path!=="string"||!/^([A-Za-z0-9._/-])+$/.test(f.path)||f.path.startsWith("/")||f.path.includes("..")||typeof f.content!=="string"||f.content.length>100000)throw new Error("ফাইলের path বা content নিরাপত্তা যাচাইয়ে উত্তীর্ণ হয়নি।");}
    const repo=await githubRequest("/repos/"+GITHUB_REPO);
    const base=repo.default_branch;
    const ref=await githubRequest("/repos/"+GITHUB_REPO+"/git/ref/heads/"+encodeURIComponent(base));
    const branch="minhaj-ai/update-"+Date.now();
    await githubRequest("/repos/"+GITHUB_REPO+"/git/refs",{method:"POST",body:JSON.stringify({ref:"refs/heads/"+branch,sha:ref.object.sha})});
    for(const file of files){
      let existing=null;
      try{existing=await githubRequest("/repos/"+GITHUB_REPO+"/contents/"+file.path+"?ref="+encodeURIComponent(branch));}catch(e){if(!String(e.message).includes("Not Found"))throw e;}
      const payload={message:"MINHAJ AI: "+title,path:file.path,content:Buffer.from(file.content,"utf8").toString("base64"),branch};
      if(existing?.sha)payload.sha=existing.sha;
      await githubRequest("/repos/"+GITHUB_REPO+"/contents/"+file.path,{method:"PUT",body:JSON.stringify(payload)});
    }
    const pr=await githubRequest("/repos/"+GITHUB_REPO+"/pulls",{method:"POST",body:JSON.stringify({title,body,head:branch,base})});
    return{ok:true,pullRequest:pr.html_url,branch,files:files.length};
  }catch(e){return{ok:false,error:String(e.message||e).slice(0,500)};}
});
ipcMain.handle("github:run-build",async(_event,request={})=>{
  try{
    const ref=String(request.ref||"feature/20-agent-team-orchestrator");
    const allowedRefs=["feature/20-agent-team-orchestrator","main"];
    if(!allowedRefs.includes(ref))return{ok:false,error:"এই branch থেকে Build চালানো অনুমোদিত নয়।"};
    await githubRequest("/repos/"+GITHUB_REPO+"/actions/workflows/build-windows.yml/dispatches",{method:"POST",body:JSON.stringify({ref})});
    return{ok:true,ref,message:"Windows build workflow চালু করার অনুরোধ পাঠানো হয়েছে।"};
  }catch(e){return{ok:false,error:String(e.message||e).slice(0,400)};}
});


const MINHAJ_USER_MEDIA_DIR = path.join(app.getPath("userData"), "user-media");
const MINHAJ_MEDIA_INDEX = path.join(MINHAJ_USER_MEDIA_DIR, "index.json");
function readMediaIndex(){try{const v=JSON.parse(fs.readFileSync(MINHAJ_MEDIA_INDEX,"utf8"));return Array.isArray(v)?v:[];}catch(_){return[];}}
function writeMediaIndex(items){fs.mkdirSync(MINHAJ_USER_MEDIA_DIR,{recursive:true});fs.writeFileSync(MINHAJ_MEDIA_INDEX,JSON.stringify(items,null,2),{encoding:"utf8",mode:0o600});}
ipcMain.handle("media-library:upload",async(event,kind)=>{
 const type=kind==="voice"?"voice":"photo";
 const filters=type==="photo"?[{name:"ছবি",extensions:["jpg","jpeg","png","webp","gif"]}]:[{name:"অডিও রেকর্ডিং",extensions:["mp3","wav","m4a","ogg","aac","flac","webm"]}];
 const result=await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender),{title:type==="photo"?"কম্পিউটার থেকে ছবি বেছে নাও":"কম্পিউটার থেকে ভয়েস রেকর্ডিং বেছে নাও",properties:["openFile","multiSelections"],filters});
 if(result.canceled||!result.filePaths.length)return{ok:true,cancelled:true,items:[]};
 try{fs.mkdirSync(MINHAJ_USER_MEDIA_DIR,{recursive:true});const existing=readMediaIndex(),added=[];
 for(const source of result.filePaths){const stat=fs.statSync(source),ext=path.extname(source).toLowerCase();const allowed=type==="photo"?[".jpg",".jpeg",".png",".webp",".gif"]:[".mp3",".wav",".m4a",".ogg",".aac",".flac",".webm"];if(!allowed.includes(ext))continue;if(stat.size>(type==="photo"?25:100)*1024*1024)continue;const id=crypto.randomBytes(12).toString("hex"),fileName=id+ext,dest=path.join(MINHAJ_USER_MEDIA_DIR,fileName);fs.copyFileSync(source,dest,{flag:"wx"});const item={id,kind:type,name:path.basename(source).slice(0,180),fileName,size:stat.size,addedAt:new Date().toISOString()};existing.push(item);added.push({id:item.id,kind:item.kind,name:item.name,size:item.size,addedAt:item.addedAt});}
 writeMediaIndex(existing);return{ok:true,items:added};
 }catch(error){return{ok:false,error:String(error.message||error).slice(0,300)};}
});
ipcMain.handle("media-library:list",async()=>({ok:true,items:readMediaIndex().filter(item=>fs.existsSync(path.join(MINHAJ_USER_MEDIA_DIR,item.fileName))).map(({id,kind,name,size,addedAt})=>({id,kind,name,size,addedAt}))}));
ipcMain.handle("media-library:remove",async(_event,id)=>{const items=readMediaIndex(),item=items.find(x=>x.id===String(id||""));if(!item)return{ok:false,error:"ফাইলটি পাওয়া যায়নি।"};try{const target=path.join(MINHAJ_USER_MEDIA_DIR,item.fileName);if(path.dirname(target)!==MINHAJ_USER_MEDIA_DIR)throw new Error("Invalid media path");if(fs.existsSync(target))fs.unlinkSync(target);writeMediaIndex(items.filter(x=>x.id!==item.id));return{ok:true};}catch(error){return{ok:false,error:String(error.message||error).slice(0,250)};}});


const MINHAJ_MEDIA_MIME = {".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".gif":"image/gif",".mp3":"audio/mpeg",".wav":"audio/wav",".m4a":"audio/mp4",".ogg":"audio/ogg",".aac":"audio/aac",".flac":"audio/flac",".webm":"audio/webm"};
ipcMain.handle("media-library:analyze", async (_event, request = {}) => {
  const id = String(request.id || "");
  const question = String(request.question || "এই ফাইলটি বিশ্লেষণ করে বাংলায় বুঝিয়ে দাও।").trim().slice(0, 4000);
  if (!/^[a-f0-9]{24}$/.test(id)) return { ok: false, error: "Media file নির্বাচন সঠিক নয়।" };
  const item = readMediaIndex().find(entry => entry.id === id);
  if (!item) return { ok: false, error: "Media Library-তে ফাইলটি পাওয়া যায়নি।" };
  const target = path.join(MINHAJ_USER_MEDIA_DIR, item.fileName);
  if (path.dirname(target) !== MINHAJ_USER_MEDIA_DIR || !fs.existsSync(target)) return { ok: false, error: "ফাইলটি পাওয়া যায়নি।" };
  const ext = path.extname(item.fileName).toLowerCase(), mimeType = MINHAJ_MEDIA_MIME[ext];
  if (!mimeType || (item.kind === "photo" ? !mimeType.startsWith("image/") : !mimeType.startsWith("audio/"))) return { ok: false, error: "এই ফাইলের ধরন বিশ্লেষণ করা যাবে না।" };
  const stat = fs.statSync(target);
  if (stat.size > 18 * 1024 * 1024) return { ok: false, error: "AI বিশ্লেষণের জন্য ফাইল ১৮ MB-এর কম হতে হবে। Media Library-তে বড় ফাইল রাখা যাবে, কিন্তু বিশ্লেষণের জন্য ছোট কপি ব্যবহার করো।" };
  try {
    const response = await fetch(MINHAJ_WORKER_URL + "/api/analyze-media", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mimeType, data: fs.readFileSync(target).toString("base64"), question, kind: item.kind }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || "Media analysis service error " + response.status);
    return { ok: true, reply: data.reply, name: item.name, kind: item.kind };
  } catch (error) {
    return { ok: false, error: String(error.message || error).slice(0, 450) };
  }
});
ipcMain.handle("music:open-provider", async (_event, provider) => {
  const urls = { vocuno: "https://vocuno.com", veena: "https://daw.veena.studio" };
  const url = urls[String(provider || "").toLowerCase()];
  if (!url) return { ok: false, error: "Unknown music provider." };
  try { const { shell } = require("electron"); await shell.openExternal(url); return { ok: true, url }; }
  catch (error) { return { ok: false, error: String(error.message || error).slice(0, 300) }; }
});
