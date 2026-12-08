/* MINHAJ AI desktop entry — Windows 10 x64 installer */
const { app, BrowserWindow, shell, dialog, ipcMain, session } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

function runBuildCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, ...options });
    let output = "";
    child.stdout?.on("data", chunk => { output += chunk.toString(); });
    child.stderr?.on("data", chunk => { output += chunk.toString(); });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve(output) : reject(new Error(output.slice(-5000) || command + " failed (" + code + ")")));
  });
}

ipcMain.handle("minhaj:build-windows", async event => {
  if (process.platform !== "win32") throw new Error("Local Windows Setup Build শুধু Windows কম্পিউটারে চালানো যাবে।");
  const answer = await dialog.showMessageBox(BrowserWindow.fromWebContents(event.sender), {
    type: "question", buttons: ["Build শুরু করো", "বাতিল"], defaultId: 0, cancelId: 1,
    title: "MINHAJ AI — নিজের Setup তৈরি",
    message: "MINHAJ AI GitHub থেকে Source Code নামাবে, dependency install করবে এবং Windows Setup তৈরি করবে। এতে ইন্টারনেট ও ডিস্ক স্পেস লাগবে। শুরু করব?"
  });
  if (answer.response !== 0) return { ok: false, cancelled: true, message: "Build বাতিল করা হয়েছে।" };

  const workspace = path.join(app.getPath("userData"), "self-build");
  const source = path.join(workspace, "Minhaj-Ai");
  const git = process.env.GIT_EXE || "git";
  const npm = process.env.NPM_CLI || "npm.cmd";
  const sendProgress = message => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) win.webContents.send("minhaj:build-progress", message);
  };
  try {
    await fs.promises.mkdir(workspace, { recursive: true });
    if (fs.existsSync(source)) await fs.promises.rm(source, { recursive: true, force: true });
    sendProgress("GitHub থেকে MINHAJ AI Source Code নামানো হচ্ছে...");
    await runBuildCommand(git, ["clone", "--depth", "1", "https://github.com/minhaj20086-max/Minhaj-Ai.git", source], { cwd: workspace });
    sendProgress("Node.js dependencies install হচ্ছে...");
    await runBuildCommand(npm, ["install", "--no-audit", "--no-fund"], { cwd: source });
    sendProgress("Windows Installer তৈরি হচ্ছে; কিছু সময় লাগতে পারে...");
    await runBuildCommand(npm, ["exec", "--yes", "--", "electron-builder", "--win", "nsis", "--x64", "--publish", "never"], { cwd: source });
    const dist = path.join(source, "dist");
    const files = (await fs.promises.readdir(dist)).filter(name => name.toLowerCase().endsWith(".exe"));
    if (!files.length) throw new Error("Build শেষ হলেও dist ফোল্ডারে Setup .exe পাওয়া যায়নি।");
    const installer = path.join(dist, files[0]);
    sendProgress("Setup তৈরি হয়েছে: " + installer);
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) await shell.showItemInFolder(installer);
    return { ok: true, installer, message: "নিজের Windows Setup সফলভাবে তৈরি হয়েছে। ফাইলটি Explorer-এ দেখানো হয়েছে।" };
  } catch (error) {
    sendProgress("Build ব্যর্থ: " + error.message);
    throw new Error("Local Build ব্যর্থ। Git ও Node.js (npm-সহ) ইনস্টল আছে কি না দেখুন। " + error.message.slice(-1500));
  }
});


const desktopApps = Object.freeze({
  whatsapp: "https://web.whatsapp.com",
  youtube: "https://www.youtube.com",
  facebook: "https://www.facebook.com",
  chrome: "https://www.google.com",
  gmail: "https://mail.google.com"
});
async function findWindowsAppShortcut(appName) {
  const wanted = String(appName || "").trim().toLowerCase();
  if (!wanted || wanted.length > 80) return null;
  const roots = [
    path.join(process.env.APPDATA || "", "Microsoft", "Windows", "Start Menu", "Programs"),
    path.join(process.env.PROGRAMDATA || "C:\\ProgramData", "Microsoft", "Windows", "Start Menu", "Programs")
  ].filter(Boolean);
  const candidates = [];
  async function walk(dir, depth) {
    if (depth > 3) return;
    let entries;
    try { entries = await fs.promises.readdir(dir, { withFileTypes: true }); } catch (_) { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full, depth + 1);
      else if ([".lnk", ".appref-ms", ".exe"].some(ext => entry.name.toLowerCase().endsWith(ext))) candidates.push(full);
    }
  }
  for (const root of roots) await walk(root, 0);
  const normalized = value => { const base = value.toLowerCase(); const dot = base.lastIndexOf("."); return (dot > 0 ? base.slice(0, dot) : base).replace(/[^a-z0-9\u0980-\u09ff]/g, ""); };
  const target = normalized(wanted);
  return candidates.find(file => normalized(path.basename(file)) === target)
    || candidates.find(file => normalized(path.basename(file)).includes(target) || target.includes(normalized(path.basename(file))));
}


function runPowerShell(command, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command], { windowsHide: true });
    let output = "", errorOutput = "", settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; child.kill(); reject(new Error("Windows diagnostics timed out.")); } }, timeoutMs);
    child.stdout.on("data", chunk => { output += chunk.toString(); if (output.length > 20000) { child.kill(); } });
    child.stderr.on("data", chunk => { errorOutput += chunk.toString(); });
    child.on("error", error => { if (!settled) { settled = true; clearTimeout(timer); reject(error); } });
    child.on("close", code => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      if (code === 0) resolve(output.trim());
      else reject(new Error((errorOutput || output || "PowerShell command failed").slice(-2000)));
    });
  });
}

ipcMain.handle("minhaj:pc-diagnostics", async () => {
  if (process.platform !== "win32") return { ok: false, message: "Local PC diagnostics শুধু Windows EXE-তে পাওয়া যাবে।" };
  const script = "$ErrorActionPreference='Stop'; " +
    "$os=Get-CimInstance Win32_OperatingSystem; $cpu=Get-CimInstance Win32_Processor | Select-Object -First 1; " +
    "$disk=Get-CimInstance Win32_LogicalDisk -Filter \"DeviceID='C:'\"; " +
    "$net=Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object Status -eq 'Up' | Select-Object -First 5 Name,InterfaceDescription,Status; " +
    "$top=Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 ProcessName,Id,@{N='CPUSeconds';E={[math]::Round($_.CPU,1)}}; " +
    "[pscustomobject]@{Computer=$env:COMPUTERNAME; Windows=$os.Caption; Version=$os.Version; LastBoot=$os.LastBootUpTime; TotalRAMGB=[math]::Round($os.TotalVisibleMemorySize/1MB,1); FreeRAMGB=[math]::Round($os.FreePhysicalMemory/1MB,1); CPU=$cpu.Name; CDriveFreeGB=[math]::Round($disk.FreeSpace/1GB,1); CDriveSizeGB=[math]::Round($disk.Size/1GB,1); ActiveAdapters=@($net); TopProcesses=@($top)} | ConvertTo-Json -Depth 4 -Compress";
  const raw = await runPowerShell(script, 35000);
  let report;
  try { report = JSON.parse(raw); } catch (_) { throw new Error("Windows diagnostic report পড়া যায়নি।"); }
  return { ok: true, report };
});

ipcMain.handle("minhaj:pc-repair", async (event, action) => {
  if (process.platform !== "win32") throw new Error("এই মেরামত Windows EXE-তে সীমাবদ্ধ।");
  if (action !== "flush-dns") throw new Error("এই সমস্যার জন্য অনুমোদিত স্বয়ংক্রিয় মেরামত পাওয়া যায়নি।");
  const answer = await dialog.showMessageBox(BrowserWindow.fromWebContents(event.sender), {
    type: "warning", buttons: ["অনুমতি দিচ্ছি — চালাও", "বাতিল"], defaultId: 1, cancelId: 1,
    title: "MINHAJ AI — নিরাপদ Network Repair",
    message: "DNS cache পরিষ্কার করা হবে (ipconfig /flushdns)। এতে ব্যক্তিগত ফাইল মুছবে না। চালাব?"
  });
  if (answer.response !== 0) return { ok: false, cancelled: true, message: "BOSS মেরামত বাতিল করেছেন।" };
  const output = await runBuildCommand("ipconfig.exe", ["/flushdns"], { windowsHide: true });
  return { ok: true, message: "DNS cache পরিষ্কার হয়েছে।", output: output.slice(-1200) };
});

ipcMain.handle("myra:open-files", async (_event, location) => {
  const folders = { files: app.getPath("home"), home: app.getPath("home"), downloads: app.getPath("downloads"), documents: app.getPath("documents"), desktop: app.getPath("desktop") };
  const target = folders[String(location || "files").toLowerCase()];
  if (!target) throw new Error("এই ফোল্ডারটি অনুমোদিত নয়।");
  const error = await shell.openPath(target);
  if (error) throw new Error("ফাইল ম্যানেজার খোলা যায়নি: " + error);
  return true;
});
ipcMain.handle("myra:open-browser", async (_event, url) => {
  const target = String(url || "https://www.google.com").trim();
  if (!(target.startsWith("https://") || target.startsWith("http://"))) throw new Error("Only HTTP/HTTPS websites are allowed.");
  await shell.openExternal(target);
  return true;
});
ipcMain.handle("myra:list-apps", async () => {
  const result = [];
  const roots = [
    path.join(process.env.APPDATA || "", "Microsoft", "Windows", "Start Menu", "Programs"),
    path.join(process.env.PROGRAMDATA || "C:\\ProgramData", "Microsoft", "Windows", "Start Menu", "Programs")
  ].filter(Boolean);
  async function walk(dir, depth) {
    if (depth > 3) return;
    let entries;
    try { entries = await fs.promises.readdir(dir, { withFileTypes: true }); } catch (_) { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full, depth + 1);
      else if ([".lnk", ".appref-ms"].some(ext => entry.name.toLowerCase().endsWith(ext))) result.push({ name: entry.name.slice(0, entry.name.lastIndexOf(".")), path: full });
    }
  }
  for (const root of roots) await walk(root, 0);
  return result;
});

ipcMain.handle("myra:open-app", async (_event, appKey) => {
  const key = String(appKey || "").toLowerCase().trim();
  const target = desktopApps[key];
  if (target) { await shell.openExternal(target); return true; }
  const shortcut = await findWindowsAppShortcut(key);
  if (!shortcut) throw new Error("এই নামে ইনস্টল করা অ্যাপের শর্টকাট পাওয়া যায়নি।");
  const error = await shell.openPath(shortcut);
  if (error) throw new Error("অ্যাপটি খোলা যায়নি: " + error);
  return true;
});
ipcMain.handle("myra:open-settings", async (_event, panel) => {
  const targets = { settings: "ms-settings:", wifi: "ms-settings:network-wifi", bluetooth: "ms-settings:bluetooth", sound: "ms-settings:sound", display: "ms-settings:display" };
  const target = targets[String(panel || "settings")];
  if (!target) throw new Error("এই Settings প্যানেলটি অনুমোদিত নয়।");
  await shell.openExternal(target);
  return true;
});

app.whenReady().then(() => {
  const allowMicrophone = (_webContents, permission, callback, details = {}) => {
    const audioRequested = Array.isArray(details.mediaTypes) && details.mediaTypes.includes("audio");
    callback(permission === "media" && audioRequested);
  };
  session.defaultSession.setPermissionRequestHandler(allowMicrophone);
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, _origin, details = {}) => {
    return permission === "media" && Array.isArray(details.mediaTypes) && details.mediaTypes.includes("audio");
  });
});
function createWindow() {
  const indexPath = path.join(__dirname, "index.html");
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "MINHAJ AI",
    autoHideMenuBar: true,
    backgroundColor: "#07111f",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, "preload.js")
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) || url === "ms-settings:bluetooth" || url === "ms-settings:sound") shell.openExternal(url);
    return { action: "deny" };
  });

  if (fs.existsSync(indexPath)) {
    win.loadFile(indexPath);
  } else {
    win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(
      "<!doctype html><html><meta charset='utf-8'><title>MINHAJ AI</title>" +
      "<body style='background:#07111f;color:white;font:18px Arial;padding:40px'>" +
      "<h1>MINHAJ AI Desktop</h1><p>Dashboard file index.html এখনো repository-তে যোগ করা হয়নি। " +
      "index.html যোগ করার পর অ্যাপটি সম্পূর্ণভাবে চালু হবে।</p></body></html>"
    ));
    dialog.showMessageBox(win, {
      type: "warning",
      title: "Dashboard missing",
      message: "index.html পাওয়া যায়নি। Windows installer তৈরি করার আগে dashboard ফাইল যোগ করতে হবে।"
    });
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});