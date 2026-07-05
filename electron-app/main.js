const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

// ─── Backend ──────────────────────────────────────────────────────────────────
let backendProcess = null;

function getBackendScript() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', 'server.js');
  }
  return path.join(__dirname, '..', 'backend', 'server.js');
}

function getEnvFilePath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', '.env');
  }
  return path.join(__dirname, '..', 'backend', '.env');
}

function startBackend() {
  const serverScript = getBackendScript();
  const envFile = getEnvFilePath();
  const electronExe = process.execPath;

  // Load .env values from the backend .env file
  let envOverrides = {};
  if (fs.existsSync(envFile)) {
    const envContent = fs.readFileSync(envFile, 'utf8');
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) {
        envOverrides[match[1].trim()] = match[2].trim();
      }
    });
  }

  // The backend folder (contains server.js and node_modules)
  const backendDir = path.dirname(serverScript);

  const env = Object.assign({}, process.env, envOverrides, {
    PORT: '5000',
    FRONTEND_BUILD_DIR: app.isPackaged
      ? path.join(process.resourcesPath, 'frontend', 'build')
      : path.join(__dirname, '..', 'frontend', 'build'),
    ELECTRON_RUN_AS_NODE: '1',
    // Tell Node where to find node_modules when running server.js inside the package
    NODE_PATH: path.join(backendDir, 'node_modules'),
  });

  console.log(`[backend] Starting: ${electronExe} ${serverScript}`);
  console.log(`[backend] Backend dir: ${backendDir}`);
  console.log(`[backend] MongoDB URI: ${env.MONGODB_URI}`);

  backendProcess = spawn(electronExe, [serverScript], {
    env,
    cwd: backendDir,          // ← run from backend folder so relative requires work
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  backendProcess.stdout.on('data', (d) => console.log('[backend]', d.toString().trim()));
  backendProcess.stderr.on('data', (d) => console.error('[backend-err]', d.toString().trim()));
  backendProcess.on('exit', (code, signal) => {
    console.log(`[backend] exited code=${code} signal=${signal}`);
    backendProcess = null;
  });
}

function stopBackend() {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
}

// ─── Wait for backend health check ───────────────────────────────────────────
function waitForBackend(retries = 60, delay = 1000) {
  return new Promise((resolve, reject) => {
    const attempt = () => {
      http
        .get('http://localhost:5000/api/health', (res) => {
          let data = '';
          res.on('data', d => data += d);
          res.on('end', () => {
            try {
              const json = JSON.parse(data);
              if (json.mongodb === 'connected') resolve();
              else if (retries-- > 0) setTimeout(attempt, delay);
              else reject(new Error('MongoDB did not connect in time'));
            } catch {
              if (retries-- > 0) setTimeout(attempt, delay);
              else reject(new Error('Backend health check failed'));
            }
          });
        })
        .on('error', () => {
          if (retries-- > 0) setTimeout(attempt, delay);
          else reject(new Error('Backend did not start in time'));
        });
    };
    attempt();
  });
}

// ─── Window ───────────────────────────────────────────────────────────────────
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Delivery Challan ERP',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  mainWindow.loadURL('http://localhost:5000');
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.removeMenu();
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  try {
    startBackend();
    await waitForBackend();
    createWindow();
  } catch (err) {
    dialog.showErrorBox(
      'Startup Error',
      `Failed to start the backend server.\n\n${err.message}\n\nPlease make sure MongoDB is running on your machine.\n\nYou can download MongoDB Community Edition from:\nhttps://www.mongodb.com/try/download/community`
    );
    app.quit();
  }
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    try {
      await waitForBackend();
      createWindow();
    } catch {
      startBackend();
      await waitForBackend();
      createWindow();
    }
  }
});

app.on('before-quit', stopBackend);
