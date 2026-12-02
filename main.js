const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'Minhaj AI',
    backgroundColor: '#050b16',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  // Load separate voice.js after the page loads
  win.webContents.on('did-finish-load', async () => {
    try {
      const voicePath = path.join(__dirname, 'voice.js');
      const voiceCode = fs.readFileSync(voicePath, 'utf8');

      await win.webContents.executeJavaScript(voiceCode);
      console.log('MINHAJ AI Voice Loaded');
    } catch (error) {
      console.error('Voice loading error:', error);
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
