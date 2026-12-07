/* MINHAJ AI desktop entry — Windows 10 x64 installer */
const { app, BrowserWindow, shell, dialog, ipcMain, Tray, Menu, nativeImage, Notification } = require("electron");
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


// Save only user-approved text through the native Save dialog. Renderer never
// supplies an arbitrary path; the user chooses the destination in the dialog.
ipcMain.handle("minhaj:save-approved-file", async (event, payload) => {
  const owner = BrowserWindow.fromWebContents(event.sender);
  if (!owner || owner.isDestroyed()) throw new Error("MINHAJ AI window is unavailable.");
  const content = typeof payload?.content === "string" ? payload.content : "";
  if (!content.trim()) throw new Error("Save করার মতো content নেই।");
  if (Buffer.byteLength(content, "utf8") > 2 * 1024 * 1024) throw new Error("ফাইলের আকার 2 MB-এর বেশি হতে পারবে না।");
  const suggested = String(payload?.suggestedName || "minhaj-ai-work.txt").replace(/[<>:"/\\|?*]/g, "_").replace(/[\u0000-\u001f]/g, "_").slice(0, 100);
  const result = await dialog.showSaveDialog(owner, {
    title: "MINHAJ AI — BOSS অনুমোদিত ফাইল Save",
    defaultPath: path.join(app.getPath("documents"), suggested || "minhaj-ai-work.txt"),
    buttonLabel: "Save approved file",
    filters: [{ name: "Text files", extensions: ["txt", "md", "json", "csv"] }, { name: "All files", extensions: ["*"] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  await fs.promises.writeFile(result.filePath, content, { encoding: "utf8", flag: "w" });
  return { canceled: false, filePath: result.filePath };
});


const desktopApps = Object.freeze({
  whatsapp: "whatsapp://",
  youtube: "https://www.youtube.com",
  facebook: "https://www.facebook.com",
  chrome: "https://www.google.com",
  gmail: "https://mail.google.com"
});
ipcMain.handle("myra:open-app", async (_event, appKey) => {
  const target = desktopApps[String(appKey || "").toLowerCase()];
  if (!target) throw new Error("এই অ্যাপের ডেস্কটপ শর্টকাট অনুমোদিত নয়।");
  await shell.openExternal(target);
  return true;
});
// Open an explicitly selected WhatsApp contact with a prefilled message.
// WhatsApp requires the user to press Send; this does not silently message or call.
ipcMain.handle("myra:whatsapp-chat", async (_event, payload) => {
  const phone = String(payload?.phone || "").replace(/[\s()+.-]/g, "");
  const message = String(payload?.message || "").slice(0, 4000);
  if (!/^\d{8,15}$/.test(phone)) throw new Error("দেশের কোডসহ সঠিক ফোন নম্বর লিখুন (যেমন 8801XXXXXXXXX)।");
  if (!message.trim()) throw new Error("মেসেজের লেখা খালি রাখা যাবে না।");
  // Hand the chat off to the installed WhatsApp Desktop app via its registered URI scheme.
  // No browser scraping, session access, or silent sending is performed.
  const target = "whatsapp://send?phone=" + phone + "&text=" + encodeURIComponent(message);
  try {
    await shell.openExternal(target);
  } catch (error) {
    throw new Error("ইনস্টল করা WhatsApp Desktop খোলা যায়নি। Windows-এ WhatsApp ইনস্টল আছে এবং whatsapp:// লিংক খোলার অনুমতি আছে কি না দেখুন। " + String(error?.message || ""));
  }
  return { opened: true, app: "WhatsApp Desktop", requiresUserSend: true };
});
ipcMain.handle("myra:open-settings", async (_event, panel) => {
  const targets = { settings: "ms-settings:", wifi: "ms-settings:network-wifi", bluetooth: "ms-settings:bluetooth", sound: "ms-settings:sound", display: "ms-settings:display" };
  const target = targets[String(panel || "settings")];
  if (!target) throw new Error("এই Settings প্যানেলটি অনুমোদিত নয়।");
  await shell.openExternal(target);
  return true;
});

// Keep MYRA alive in the Windows notification area when the dashboard window is closed.
let myraTray = null;
let isQuitting = false;
let closeNoticeShown = false;

function createTray() {
  if (myraTray || process.platform !== "win32") return;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#07111f" stroke="#27eaff" stroke-width="2"/><path d="M8 23V9l8 9 8-9v14" fill="none" stroke="#27eaff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const icon = nativeImage.createFromDataURL("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  myraTray = new Tray(icon);
  myraTray.setToolTip("MINHAJ AI — MYRA background mode");
  const refreshMenu = () => {
    const startupEnabled = !!app.getLoginItemSettings().openAtLogin;
    myraTray.setContextMenu(Menu.buildFromTemplate([
      { label: "Open MINHAJ AI", click: () => {
        const win = BrowserWindow.getAllWindows()[0];
        if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
        else createWindow();
      }},
      { type: "separator" },
      { label: "Start MYRA with Windows", type: "checkbox", checked: startupEnabled, click: item => {
        app.setLoginItemSettings({ openAtLogin: item.checked });
        refreshMenu();
      }},
      { type: "separator" },
      { label: "Quit MYRA completely", click: () => { isQuitting = true; app.quit(); }}
    ]));
  };
  refreshMenu();
  myraTray.on("double-click", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
    else createWindow();
  });
}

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

  win.on("close", event => {
    if (!isQuitting && process.platform === "win32") {
      event.preventDefault();
      win.hide();
      if (!closeNoticeShown && Notification.isSupported()) {
        closeNoticeShown = true;
        new Notification({ title: "MYRA background mode", body: "ড্যাশবোর্ড লুকানো হয়েছে। MYRA ব্যাকগ্রাউন্ডে চলছে। পুরোপুরি বন্ধ করতে system tray থেকে Quit MYRA বেছে নাও।" }).show();
      }
    }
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