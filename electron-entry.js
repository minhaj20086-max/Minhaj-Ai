// Load the desktop app first. Update support is optional and must never prevent startup.
require("./electron-main");

try {
  require("./electron-auto-updater");
} catch (error) {
  // A missing updater package must not crash the main MINHAJ AI application.
  console.error("[MINHAJ AI updater] Update component unavailable; app will continue:", error);
}
