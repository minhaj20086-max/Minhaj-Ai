const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let voiceServer = null;

function startVoiceServer() {
  const serverPath = path.join(__dirname, 'server.py');

  if (!fs.existsSync(serverPath)) {
    console.error('server.py পাওয়া যায়নি');
    return;
  }

  const pythonCommand = process.platform === 'win32'
    ? 'python'
    : 'python3';

  voiceServer = spawn(pythonCommand, [serverPath], {
    cwd: __dirname,
    stdio: 'inherit',
    windowsHide: true
  });

  voiceServer.on('error', (error) => {
    console.error('Python Voice Server Error:', error);
  });

  voiceServer.on('exit', (code) => {
    console.log('Voice Server বন্ধ হয়েছে:', code);
    voiceServer = null;
  });
}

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
  startVoiceServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  if (voiceServer && !voiceServer.killed) {
    voiceServer.kill();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
