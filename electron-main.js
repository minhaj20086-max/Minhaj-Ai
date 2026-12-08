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
ipcMain.handle("myra:open-app", async (_event, appKey) => {
  const target = desktopApps[String(appKey || "").toLowerCase()];
  if (!target) throw new Error("এই অ্যাপের ডেস্কটপ শর্টকাট অনুমোদিত নয়।");
  await shell.openExternal(target);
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