const { app } = require("electron");
const { autoUpdater } = require("electron-updater");

let checking = false;
let updateReady = false;

// Automatically download verified GitHub releases.
// Install silently when the user next exits MINHAJ AI.
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.allowDowngrade = false;

autoUpdater.on("error", error => {
  console.error("[MINHAJ AI updater]", error);
});

autoUpdater.on("update-available", info => {
  console.log(`[MINHAJ AI updater] Version ${info.version} found; downloading automatically.`);
});

autoUpdater.on("update-downloaded", info => {
  updateReady = true;
  console.log(`[MINHAJ AI updater] Version ${info.version} downloaded. It will install when the app exits.`);
});

autoUpdater.on("update-not-available", info => {
  console.log(`[MINHAJ AI updater] Already up to date (${info.version}).`);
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
  // Give the dashboard time to open before checking.
  setTimeout(checkForUpdates, 10000);
  // Check every six hours while the app is running.
  setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
});
