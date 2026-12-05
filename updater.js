const { autoUpdater } = require("electron-updater");

let started = false;

function startAutoUpdates(app) {
  if (started || !app.isPackaged) return;
  started = true;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on("checking-for-update", () => {
    console.log("[MINHAJ AI] Checking for updates...");
  });
  autoUpdater.on("update-available", info => {
    console.log("[MINHAJ AI] Update available:", info.version);
  });
  autoUpdater.on("update-not-available", info => {
    console.log("[MINHAJ AI] App is up to date:", info.version);
  });
  autoUpdater.on("download-progress", progress => {
    console.log("[MINHAJ AI] Update download:", Math.round(progress.percent) + "%");
  });
  autoUpdater.on("update-downloaded", info => {
    console.log("[MINHAJ AI] Update downloaded. It will install when the app closes:", info.version);
  });
  autoUpdater.on("error", error => {
    console.error("[MINHAJ AI] Update check failed:", error.message);
  });

  const check = () => {
    if (!app.isReady()) return;
    autoUpdater.checkForUpdates().catch(error => {
      console.error("[MINHAJ AI] Could not check for updates:", error.message);
    });
  };

  setTimeout(check, 12000);
  setInterval(check, 6 * 60 * 60 * 1000);
}

module.exports = { startAutoUpdates };
