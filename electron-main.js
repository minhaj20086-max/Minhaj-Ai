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


ipcMain.handle("minhaj:import-update-zip", async event => {
  if (process.platform !== "win32") throw new Error("ZIP দিয়ে Windows আপডেট শুধু Windows EXE-তে চালানো যাবে।");
  const picked = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "MINHAJ AI — Update ZIP নির্বাচন",
    properties: ["openFile"],
    filters: [{ name: "MINHAJ Update ZIP", extensions: ["zip"] }]
  });
  if (picked.canceled || !picked.filePaths?.[0]) return { ok: false, cancelled: true, message: "ZIP নির্বাচন বাতিল হয়েছে।" };
  const zipPath = picked.filePaths[0];
  const stat = await fs.promises.stat(zipPath);
  if (!stat.isFile() || stat.size > 150 * 1024 * 1024) throw new Error("ZIP ফাইলটি ১৫০ MB-এর বেশি হতে পারবে না।");
  const answer = await dialog.showMessageBox(BrowserWindow.fromWebContents(event.sender), {
    type: "warning", buttons: ["ZIP পরীক্ষা ও আপডেট তৈরি করো", "বাতিল"], defaultId: 1, cancelId: 1,
    title: "MINHAJ AI — ZIP Update",
    message: "শুধু MINHAJ AI-এর অফিসিয়াল GitHub ZIP ব্যবহার করুন। ZIP-এর dependency install চলবে, আগের source-এর backup থাকবে এবং নতুন Windows Setup তৈরি হবে। এগোব?"
  });
  if (answer.response !== 0) return { ok: false, cancelled: true, message: "ZIP আপডেট বাতিল হয়েছে।" };

  const base = path.join(app.getPath("userData"), "zip-update");
  const stage = path.join(base, "staging");
  const next = path.join(base, "source-next");
  const current = path.join(base, "source");
  const backups = path.join(base, "backups");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = path.join(backups, "source-" + stamp);
  const sendProgress = message => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) win.webContents.send("minhaj:build-progress", message);
  };
  try {
    await fs.promises.mkdir(base, { recursive: true });
    await fs.promises.rm(stage, { recursive: true, force: true });
    await fs.promises.rm(next, { recursive: true, force: true });
    await fs.promises.mkdir(stage, { recursive: true });

    sendProgress("ZIP-এর ভেতরের ফাইল ও নিরাপত্তা পরীক্ষা হচ্ছে...");
    const psQuote = value => "'" + String(value).split("'").join("''") + "'";
    const ps = [
      "$ErrorActionPreference='Stop'",
      "Add-Type -AssemblyName System.IO.Compression.FileSystem",
      "$zip=[IO.Compression.ZipFile]::OpenRead(" + psQuote(zipPath) + ")",
      "try {",
      "  $total=0",
      "  foreach($entry in $zip.Entries) {",
      "    $name=$entry.FullName.Replace('\\','/')",
      "    if($name.StartsWith('/') -or $name -match '^[A-Za-z]:' -or ($name -split '/') -contains '..') { throw 'ZIP contains an unsafe path.' }",
      "    $total += $entry.Length",
      "    if($total -gt 524288000) { throw 'ZIP expands beyond 500 MB.' }",
      "  }",
      "} finally { $zip.Dispose() }",
      "[IO.Compression.ZipFile]::ExtractToDirectory(" + psQuote(zipPath) + "," + psQuote(stage) + ")"
    ].join("\n");
    await runBuildCommand("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", Buffer.from(ps, "utf16le").toString("base64")], { windowsHide: true });

    let sourceRoot = stage;
    const stageEntries = await fs.promises.readdir(stage, { withFileTypes: true });
    const topDirs = stageEntries.filter(x => x.isDirectory());
    const topFiles = stageEntries.filter(x => x.isFile());
    if (topDirs.length === 1 && topFiles.length === 0) sourceRoot = path.join(stage, topDirs[0].name);
    for (const required of ["package.json", "index.html", "electron-main.js", "preload.js"]) {
      if (!fs.existsSync(path.join(sourceRoot, required))) throw new Error("ZIP-এ প্রয়োজনীয় ফাইল নেই: " + required);
    }
    const pkg = JSON.parse(await fs.promises.readFile(path.join(sourceRoot, "package.json"), "utf8"));
    if (pkg.main !== "electron-main.js") throw new Error("ZIP-এর package.json-এ main entry electron-main.js হতে হবে।");
    sendProgress("ZIP যাচাই হয়েছে। আগের source-এর backup রাখা হচ্ছে...");
    await fs.promises.mkdir(backups, { recursive: true });
    await fs.promises.cp(sourceRoot, next, { recursive: true, filter: sourcePath => {
      const rel = path.relative(sourceRoot, sourcePath).split(path.sep);
      return !rel.some(part => [".git", "node_modules", "dist", ".env"].includes(part)) &&
        ![".env", ".env.local", ".env.production"].includes(path.basename(sourcePath));
    }});
    if (fs.existsSync(current)) await fs.promises.rename(current, backup);
    await fs.promises.rename(next, current);

    try {
      sendProgress("নতুন source থেকে Windows Setup তৈরি হচ্ছে...");
      await runBuildCommand("npm.cmd", ["install", "--no-audit", "--no-fund"], { cwd: current });
      await runBuildCommand("npm.cmd", ["exec", "--yes", "--", "electron-builder", "--win", "nsis", "--x64", "--publish", "never"], { cwd: current });
      const dist = path.join(current, "dist");
      const installers = (await fs.promises.readdir(dist)).filter(name => name.toLowerCase().endsWith(".exe"));
      if (!installers.length) throw new Error("Build শেষ হলেও Setup EXE পাওয়া যায়নি।");
      const installer = path.join(dist, installers[0]);
      sendProgress("নতুন Setup তৈরি হয়েছে: " + installer);
      const launchError = await shell.openPath(installer);
      if (launchError) throw new Error("Setup চালু করা যায়নি: " + launchError);
      return { ok: true, installer, backup: fs.existsSync(backup) ? backup : null, message: "ZIP পরীক্ষা সফল। নতুন Windows Setup চালু হয়েছে; Setup Wizard-এ Install সম্পন্ন করলে MINHAJ AI আপডেট হবে।" };
    } catch (buildError) {
      await fs.promises.rm(current, { recursive: true, force: true });
      if (fs.existsSync(backup)) await fs.promises.rename(backup, current);
      throw buildError;
    }
  } catch (error) {
    await fs.promises.rm(stage, { recursive: true, force: true }).catch(() => {});
    await fs.promises.rm(next, { recursive: true, force: true }).catch(() => {});
    throw new Error("ZIP Update ব্যর্থ: " + String(error.message || error).slice(-1800));
  }
});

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
  const key = String(appKey || "").trim();
  if (!key || key.length > 80) throw new Error("অ্যাপের নাম সঠিক নয়।");
  // Prefer the installed Windows app shortcut (for example Google Chrome) over a website fallback.
  const shortcut = await findWindowsAppShortcut(key);
  if (shortcut) {
    const error = await shell.openPath(shortcut);
    if (error) throw new Error("অ্যাপটি খোলা যায়নি: " + error);
    return { ok: true, app: path.basename(shortcut) };
  }
  const target = desktopApps[key.toLowerCase()];
  if (target) {
    await shell.openExternal(target);
    return { ok: true, app: key, fallback: "website" };
  }
  throw new Error("এই নামে ইনস্টল করা অ্যাপের শর্টকাট পাওয়া যায়নি।");
});

ipcMain.handle("myra:close-app", async (_event, appName) => {
  if (process.platform !== "win32") throw new Error("এই সুবিধাটি Windows ডেস্কটপে পাওয়া যায়।");
  const name = String(appName || "").trim().replace(/\\.(lnk|exe|appref-ms)$/i, "");
  if (!name || name.length > 80 || !/^[a-zA-Z0-9 ._()-]+$/.test(name)) throw new Error("অ্যাপের নাম নিরাপদভাবে শনাক্ত করা যায়নি।");
  const escaped = name.replace(/'/g, "''");
  const script = "$ErrorActionPreference='Stop'; $n='" + escaped + "'; " +
    "$p=Get-Process -Name $n -ErrorAction SilentlyContinue; " +
    "if(-not $p){$p=Get-Process | Where-Object {$_.ProcessName -like ($n+'*')}}; " +
    "if(-not $p){throw 'চালু থাকা অ্যাপের প্রসেস পাওয়া যায়নি.'}; " +
    "$p | ForEach-Object { try { $_.CloseMainWindow() | Out-Null } catch {} }; " +
    "Start-Sleep -Milliseconds 900; " +
    "$left=Get-Process -Name $n -ErrorAction SilentlyContinue; " +
    "if($left){$left | Stop-Process -Force}; 'closed'";
  await runPowerShell(script, 12000);
  return { ok: true, app: name };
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
let myraLocalVoiceProcess = null;
function startMyraLocalVoiceEngine() {
  if (process.platform === "android" || myraLocalVoiceProcess) return;
  const engineFile = path.join(__dirname, "myra_local_tts.py");
  if (!fs.existsSync(engineFile)) return;
  const venvPython = path.join(__dirname, ".venv-myra-voice", "Scripts", "python.exe");
  const candidates = process.platform === "win32"
    ? [
        ...(fs.existsSync(venvPython) ? [{ command: venvPython, args: [engineFile] }] : []),
        { command: "py", args: ["-3", engineFile] },
        { command: "python", args: [engineFile] }
      ]
    : [{ command: "python3", args: [engineFile] }, { command: "python", args: [engineFile] }];
  const tryStart = index => {
    if (index >= candidates.length) {
      console.warn("[MYRA Local Voice] Python runtime not found; start myra_local_tts.py manually.");
      return;
    }
    const candidate = candidates[index];
    const child = spawn(candidate.command, candidate.args, {
      cwd: __dirname, windowsHide: true, stdio: "ignore"
    });
    let settled = false;
    child.once("spawn", () => {
      settled = true;
      myraLocalVoiceProcess = child;
      console.info("[MYRA Local Voice] Local engine process started.");
    });
    child.once("error", () => {
      if (!settled) tryStart(index + 1);
    });
    child.once("exit", code => {
      if (myraLocalVoiceProcess === child) myraLocalVoiceProcess = null;
      if (code) console.warn("[MYRA Local Voice] Engine exited with code", code);
    });
  };
  tryStart(0);
}
function stopMyraLocalVoiceEngine() {
  if (myraLocalVoiceProcess && !myraLocalVoiceProcess.killed) {
    try { myraLocalVoiceProcess.kill(); } catch (_) {}
  }
  myraLocalVoiceProcess = null;
}

function createWindow() {
  const indexPath = path.join(__dirname, "index.html");
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "MINHAJ AI",
    icon: path.join(__dirname, "assets", "minhaj-ai-icon.ico"),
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
  startMyraLocalVoiceEngine();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", stopMyraLocalVoiceEngine);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});