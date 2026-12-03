const {
  app,
  BrowserWindow,
  ipcMain
} = require('electron');

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let voiceServer = null;
let mainWindow = null;

// Python Voice Server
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

// Computer Control: অনুমোদিত অ্যাপ
const allowedApps = {
  calculator: 'calc.exe',
  notepad: 'notepad.exe',
  explorer: 'explorer.exe',
  paint: 'mspaint.exe'
};

ipcMain.handle('computer:open-app', async (event, name) => {
  if (process.platform !== 'win32') {
    return { ok: false, error: 'Windows only' };
  }

  const executable = allowedApps[name];

  if (!executable) {
    return { ok: false, error: 'App not allowed' };
  }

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

    child.once('error', (error) => {
      resolve({
        ok: false,
        error: error.message
      });
    });
  });
});

// Feature Loader
async function loadFeature(win, fileName) {
  const filePath = path.join(
    __dirname,
    'features',
    fileName
  );

  if (!fs.existsSync(filePath)) {
    console.error('Feature পাওয়া যায়নি:', fileName);
    return;
  }

  try {
    const code = fs.readFileSync(filePath, 'utf8');
    await win.webContents.executeJavaScript(code);
    console.log('Loaded:', fileName);
  } catch (error) {
    console.error('Feature loading error:', fileName, error);
  }
}

// Create Window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'Minhaj AI',
    backgroundColor: '#050b16',
    autoHideMenuBar: true,

    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.webContents.on('did-finish-load', async () => {
    try {
      // Existing Voice
      const voicePath = path.join(__dirname, 'voice.js');

      if (fs.existsSync(voicePath)) {
        const voiceCode = fs.readFileSync(voicePath, 'utf8');
        await mainWindow.webContents.executeJavaScript(voiceCode);
        console.log('MINHAJ Voice Loaded');
      }

      // Smart Memory
      await loadFeature(mainWindow, 'smart-memory.js');

      // Smart Chat
      await loadFeature(mainWindow, 'smart-chat.js');

      // Computer Control
      await loadFeature(mainWindow, 'computer-control.js');

      // Voice Command
      await loadFeature(mainWindow, 'voice-command.js');

      // Voice Conversation
      await loadFeature(mainWindow, 'voice-conversation.js');

      // Natural Conversation
      await loadFeature(mainWindow, 'natural-conversation.js');

      console.log('MINHAJ AI Features Loaded');

    } catch (error) {
      console.error('MINHAJ Feature Error:', error);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App Start
app.whenReady().then(() => {
  startVoiceServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Stop Voice Server
app.on('before-quit', () => {
  if (voiceServer && !voiceServer.killed) {
    voiceServer.kill();
    voiceServer = null;
  }
});

// Close App
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
