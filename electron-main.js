/* MINHAJ AI desktop entry — Windows 10 x64 installer */
const { app, BrowserWindow, shell, dialog, ipcMain } = require("electron");
const { execFile } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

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
  if (process.platform !== "win32") throw new Error("Windows Settings shortcut শুধু Windows-এ কাজ করে।");
  const targets = { settings: "ms-settings:", wifi: "ms-settings:network-wifi", bluetooth: "ms-settings:bluetooth", sound: "ms-settings:sound", display: "ms-settings:display" };
  const target = targets[String(panel || "settings")];
  if (!target) throw new Error("এই Settings প্যানেলটি অনুমোদিত নয়।");
  await shell.openExternal(target);
  return true;
});

const KEY_CODES = Object.freeze({
  ENTER: [0x0D], TAB: [0x09], ESC: [0x1B], SPACE: [0x20], BACKSPACE: [0x08],
  UP: [0x26], DOWN: [0x28], LEFT: [0x25], RIGHT: [0x27],
  CTRL_C: [0x11, 0x43], CTRL_V: [0x11, 0x56], ALT_TAB: [0x12, 0x09]
});
const nativeInputSource = String.raw`
using System;
using System.Runtime.InteropServices;
public static class MinhajNativeInput {
  [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public InputUnion U; }
  [StructLayout(LayoutKind.Explicit)] struct InputUnion { [FieldOffset(0)] public KEYBDINPUT ki; [FieldOffset(0)] public MOUSEINPUT mi; }
  [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [DllImport("user32.dll", SetLastError=true)] static extern uint SendInput(uint n, INPUT[] inputs, int size);
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int index);
  const uint KEYUP=0x0002, UNICODE=0x0004, MOVE=0x0001, LEFTDOWN=0x0002, LEFTUP=0x0004, ABSOLUTE=0x8000, VIRTUALDESK=0x4000;
  static void Key(ushort vk, uint flags) { var i=new INPUT{type=1,U=new InputUnion{ki=new KEYBDINPUT{wVk=vk,dwFlags=flags}}}; if(SendInput(1,new[]{i},Marshal.SizeOf(typeof(INPUT)))!=1) throw new Exception("Keyboard input was blocked by Windows."); }
  public static void Chord(int[] keys) { foreach(int k in keys) Key((ushort)k,0); for(int n=keys.Length-1;n>=0;n--) Key((ushort)keys[n],KEYUP); }
  public static void Text(string value) { foreach(char c in value) { var down=new INPUT{type=1,U=new InputUnion{ki=new KEYBDINPUT{wScan=c,dwFlags=UNICODE}}}; var up=new INPUT{type=1,U=new InputUnion{ki=new KEYBDINPUT{wScan=c,dwFlags=UNICODE|KEYUP}}}; var a=new[]{down,up}; if(SendInput(2,a,Marshal.SizeOf(typeof(INPUT)))!=2) throw new Exception("Text input was blocked by Windows."); } }
  public static void Move(int x,int y) { int w=GetSystemMetrics(0), h=GetSystemMetrics(1); if(w<1||h<1||x<0||y<0||x>=w||y>=h) throw new ArgumentOutOfRangeException("Mouse position is outside the primary screen."); if(!SetCursorPos(x,y)) throw new Exception("Mouse movement was blocked by Windows."); }
  public static void Click() { var a=new[]{new INPUT{type=0,U=new InputUnion{mi=new MOUSEINPUT{dwFlags=LEFTDOWN}}},new INPUT{type=0,U=new InputUnion{mi=new MOUSEINPUT{dwFlags=LEFTUP}}}}; if(SendInput(2,a,Marshal.SizeOf(typeof(INPUT)))!=2) throw new Exception("Mouse click was blocked by Windows."); }
}
`;
function runNativeInput(method, payload = {}) {
  if (process.platform !== "win32") return Promise.reject(new Error("Keyboard/Mouse Control শুধু Windows Desktop App-এ কাজ করে।"));
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
  const sourceData = Buffer.from(nativeInputSource, "utf8").toString("base64");
  const script = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -TypeDefinition ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + sourceData + "')))",
    "$p=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + data + "')) | ConvertFrom-Json",
    method
  ].join("\r\n");
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return new Promise((resolve, reject) => {
    execFile("powershell.exe", ["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-EncodedCommand",encoded], { windowsHide:true, timeout:10000, maxBuffer:1024*1024 }, error => {
      if (error) reject(new Error("Windows Input: " + (error.message || "কাজটি সম্পন্ন হয়নি।")));
      else resolve(true);
    });
  });
}
ipcMain.handle("minhaj:press-key", async (_event, key) => {
  const codes = KEY_CODES[String(key || "")];
  if (!codes) throw new Error("এই কী-টি অনুমোদিত নয়।");
  return runNativeInput("[MinhajNativeInput]::Chord([int[]]$p.keys)", { keys: codes });
});
ipcMain.handle("minhaj:type-text", async (_event, value) => {
  const text = String(value || "");
  if (!text || text.length > 300) throw new Error("লেখা ১ থেকে ৩০০ অক্ষরের মধ্যে হতে হবে।");
  return runNativeInput("[MinhajNativeInput]::Text([string]$p.text)", { text });
});
ipcMain.handle("minhaj:mouse-move", async (_event, point) => {
  const x = Number(point?.x), y = Number(point?.y);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > 32767 || y > 32767) throw new Error("Mouse coordinate সঠিক নয়।");
  return runNativeInput("[MinhajNativeInput]::Move([int]$p.x,[int]$p.y)", { x, y });
});
ipcMain.handle("minhaj:mouse-click", async () => runNativeInput("[MinhajNativeInput]::Click()"));

function createWindow() {
  const indexPath = path.join(__dirname, "index.html");
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "MINHAJ AI",
    icon: path.join(__dirname, "assets", "minhaj-app-icon.png"),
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
    if (/^https?:\/\//i.test(url) || url.startsWith("ms-settings:")) shell.openExternal(url);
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
