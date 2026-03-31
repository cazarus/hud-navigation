const { app, BrowserWindow, ipcMain, screen, powerMonitor } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');

let mainWindow;

// Mock GPS - Albuquerque, NM
const baseLat = 35.0844;
const baseLng = -106.6504;
let lat = baseLat;
let lng = baseLng;
let mockCompass = 0;

function createWindow() {
  const displays = screen.getAllDisplays();
  const externalDisplay = displays.find(d => d.bounds.x !== 0 || d.bounds.y !== 0);
  const targetDisplay = externalDisplay || displays[0];

  mainWindow = new BrowserWindow({
    x: targetDisplay.bounds.x,
    y: targetDisplay.bounds.y,
    width: targetDisplay.bounds.width || 1920,
    height: targetDisplay.bounds.height || 1080,
    fullscreen: !!externalDisplay,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(
    isDev
      ? 'http://localhost:3000'
      : `file://${path.join(__dirname, '../build/index.html')}`
  );

  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});

// ── IPC handlers ──────────────────────────────────────────────

ipcMain.handle('get-compass', () => {
  mockCompass = (mockCompass + 0.5) % 360;
  return mockCompass;
});

ipcMain.handle('get-gps', () => {
  lat += (Math.random() - 0.5) * 0.0001;
  lng += (Math.random() - 0.5) * 0.0001;
  return { latitude: lat, longitude: lng };
});

ipcMain.handle('get-time', () => {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
});

ipcMain.handle('get-battery', async () => {
  try {
    // powerMonitor.getSystemIdleTime is available; battery requires a workaround
    // Use app's built-in power state
    const status = powerMonitor.onBatteryPower;
    // We can't get percentage directly from powerMonitor in all Electron versions
    // Return a flag so the renderer can use navigator.getBattery() instead
    return { onBattery: status };
  } catch (e) {
    return { onBattery: false };
  }
});
