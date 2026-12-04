const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let voiceServer = null;
let mainWindow = null;

function startVoiceServer() {
  const serverPath = path.join(__dirname, 'server.py');
  if (!fs.existsSync(serverPath)) {
    console.warn('Optional server.py not found; external voice server was not started.');
    return;
  }
  if (voiceServer) return;

  const pythonCommand = process.platform === 'win32' ? 'python' : 'python3';
  voiceServer = spawn(pythonCommand, [serverPath], {
    cwd: __dirname,
    stdio: 'inherit',
    windowsHide: true
  });

  voiceServer.on('error', (error) => {
    console.error('Python Voice Server Error:', error.message);
    voiceServer = null;
  });
  voiceServer.on('exit', (code) => {
    console.log('Voice Server stopped:', code);
    voiceServer = null;
  });
}

const allowedApps = {
  calculator: 'calc.exe',
  notepad: 'notepad.exe',
  explorer: 'explorer.exe',
  paint: 'mspaint.exe'
};

ipcMain.handle('computer:open-app', async (_event, name) => {
  if (process.platform !== 'win32') return { ok: false, error: 'Windows only' };
  const executable = allowedApps[name];
  if (!executable) return { ok: false, error: 'App not allowed' };

  return new Promise((resolve) => {
    const child = spawn(executable, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.once('spawn', () => {
      child.unref();
      resolve({ ok: true });
    });
    child.once('error', (error) => resolve({ ok: false, error: error.message }));
  });
});

async function loadFeature(win, fileName) {
  const filePath = path.join(__dirname, 'features', fileName);
  if (!fs.existsSync(filePath)) {
    console.warn('Feature file not found:', fileName);
    return false;
  }
  try {
    const code = fs.readFileSync(filePath, 'utf8');
    await win.webContents.executeJavaScript(code);
    console.log('Feature Loaded:', fileName);
    return true;
  } catch (error) {
    console.error('Feature loading error:', fileName, error);
    return false;
  }
}

async function loadVoice(win) {
  const voicePath = path.join(__dirname, 'voice.js');
  if (!fs.existsSync(voicePath)) {
    console.warn('voice.js not found');
    return;
  }
  try {
    await win.webContents.executeJavaScript(fs.readFileSync(voicePath, 'utf8'));
    console.log('MINHAJ Voice Loaded');
  } catch (error) {
    console.error('Voice Loading Error:', error);
  }
}

async function loadAllFeatures(win) {
  if (!win || win.isDestroyed()) return;
  await loadVoice(win);

  const features = [
    'smart-memory.js',
    'memory-learning.js',
    'gemini-chat.js',
    'smart-chat.js',
    'computer-control.js',
    'voice-command.js',
    'voice-conversation.js',
    'natural-conversation.js'
  ];

  for (const fileName of features) {
    if (!win || win.isDestroyed()) return;
    await loadFeature(win, fileName);
  }
  console.log('MINHAJ AI Feature Loading Finished');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'MINHAJ AI',
    backgroundColor: '#050b16',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'))
    .catch((error) => console.error('index.html Load Error:', error));

  mainWindow.webContents.on('did-finish-load', () => {
    loadAllFeatures(mainWindow);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startVoiceServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (voiceServer && !voiceServer.killed) {
    voiceServer.kill();
    voiceServer = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
