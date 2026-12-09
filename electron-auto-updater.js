const { app, dialog } = require("electron");
const { autoUpdater } = require("electron-updater");

let checking = false;
let updateReady = false;

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;
autoUpdater.allowDowngrade = false;

autoUpdater.on("error", error => {
  console.error("[MINHAJ AI updater]", error);
});

autoUpdater.on("update-downloaded", async info => {
  updateReady = true;
  const choice = await dialog.showMessageBox({
    type: "info",
    buttons: ["এখনই Restart করে Update", "পরে"],
    defaultId: 1,
    cancelId: 1,
    title: "MINHAJ AI — Update প্রস্তুত",
    message: `MINHAJ AI ${info.version} আপডেট ডাউনলোড হয়েছে। এখন ইনস্টল করতে অ্যাপ Restart হবে।`,
    detail: "তোমার অনুমতি ছাড়া আপডেট ইনস্টল হবে না।"
  });
  if (choice.response === 0) {
    autoUpdater.quitAndInstall(false, true);
  }
});

autoUpdater.on("update-available", async info => {
  const choice = await dialog.showMessageBox({
    type: "question",
    buttons: ["ডাউনলোড করো", "পরে"],
    defaultId: 1,
    cancelId: 1,
    title: "MINHAJ AI — নতুন Update",
    message: `নতুন ভার্সন ${info.version} পাওয়া গেছে।`,
    detail: "ডাউনলোড শুরু হবে কি? ইনস্টল করার আগে আবার অনুমতি চাওয়া হবে।"
  });
  if (choice.response !== 0) return;
  try {
    await autoUpdater.downloadUpdate();
  } catch (error) {
    dialog.showMessageBox({
      type: "error",
      title: "Update Download ব্যর্থ",
      message: String(error.message || error).slice(0, 1200)
    });
  }
});

async function checkForUpdates() {
  if (checking || updateReady || !app.isPackaged) return;
  checking = true;
  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    console.error("[MINHAJ AI update check]", error);
  } finally {
    checking = false;
  }
}

app.whenReady().then(() => {
  // Delay until the dashboard has opened; check quietly, but never download/install without consent.
  setTimeout(checkForUpdates, 10000);
  // Check again periodically while the app remains open.
  setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
});
