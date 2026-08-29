const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;
let serverInstance;

const PORT = 5000;
process.env.PORT = String(PORT);
process.env.ELECTRON_RUN = 'true';
process.env.NODE_ENV = 'production';

if (!process.env.MONGODB_URI) process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/delivery_challan';
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'RenicTech';

app.setAppUserModelId('com.renicgarments.deliverychallan');

if (app.isPackaged) {
  process.env.FRONTEND_BUILD_DIR = path.join(process.resourcesPath, 'frontend', 'build');
} else {
  process.env.FRONTEND_BUILD_DIR = path.join(__dirname, '..', 'frontend', 'build');
}

function getBackendPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', 'server.js');
  }
  return path.join(__dirname, '..', 'backend', 'server');
}

function getIconPath() {
  const fs = require('fs');
  if (app.isPackaged) {
    const p1 = path.join(process.resourcesPath, 'backend', 'icon.ico');
    if (fs.existsSync(p1)) return p1;
    const p2 = path.join(process.resourcesPath, 'build', 'icon.ico');
    if (fs.existsSync(p2)) return p2;
    return path.join(process.resourcesPath, 'icon.ico');
  }
  return path.join(__dirname, 'build', 'icon.ico');
}

async function startServer() {
  const serverPath = getBackendPath();
  const { startServer: boot } = require(serverPath);
  serverInstance = await boot(PORT);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Delivery Challan ERP',
    icon: getIconPath(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Window loaded successfully');
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Window failed to load:', errorCode, errorDescription);
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  try {
    await startServer();
  } catch (e) {
    console.error('Failed to start server:', e);
  }
  createWindow();
  console.log(`Delivery Challan ERP started on http://localhost:${PORT}`);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});

app.on('before-quit', () => {
  if (serverInstance) serverInstance.close();
});
