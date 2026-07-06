import dotenv from 'dotenv';
import { app, BrowserWindow, Menu, Tray, ipcMain, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import url from 'url';
import { registerFeishuHandlers } from './feishuApi';
import { registerHotkeyHandlers, unregisterHotkeys } from './hotkey';
import { registerXingtuHandlers } from './xingtuApi';

dotenv.config();
if (process.resourcesPath) {
  dotenv.config({ path: path.join(process.resourcesPath, '.env'), override: false });
}

app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');

const writeLog = (message: string, detail?: unknown) => {
  try {
    const logPath = path.join(app.getPath('userData'), 'main.log');
    const text = `[${new Date().toISOString()}] ${message}${detail ? ` ${String(detail)}` : ''}\n`;
    fs.appendFileSync(logPath, text, 'utf8');
  } catch {
    // Logging should never break startup.
  }
};

process.on('uncaughtException', (error) => {
  writeLog('uncaughtException', error?.stack || error?.message || error);
  console.error('[main] uncaughtException', error);
});

process.on('unhandledRejection', (reason) => {
  writeLog('unhandledRejection', reason instanceof Error ? reason.stack || reason.message : reason);
  console.error('[main] unhandledRejection', reason);
});

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
const isDev = process.env.NODE_ENV === 'development' || Boolean(process.env.ELECTRON_START_URL);
const startHidden = process.argv.includes('--hidden');
const iconPath = app.isPackaged
  ? path.join(process.resourcesPath, 'build', 'icon.ico')
  : path.join(__dirname, '../../build/icon.ico');

const showMainWindow = () => {
  if (!mainWindow) {
    createWindow();
    return;
  }

  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
};

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: '话术助手',
    frame: false,
    icon: iconPath,
    backgroundColor: '#f1f5f9',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      devTools: isDev,
    },
  });

  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL || 'http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(
      url.format({
        pathname: path.join(__dirname, '../renderer/index.html'),
        protocol: 'file:',
        slashes: true,
      })
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('close', (event) => {
    if (isQuitting) return;
    event.preventDefault();
    mainWindow?.hide();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    shell.openExternal(targetUrl);
    return { action: 'deny' };
  });
};

const createTray = () => {
  if (tray) return;

  tray = new Tray(iconPath);
  tray.setToolTip('话术助手');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '打开话术助手',
        click: showMainWindow,
      },
      {
        label: '退出',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ])
  );
  tray.on('click', showMainWindow);
  tray.on('double-click', showMainWindow);
};

const registerWindowHandlers = () => {
  ipcMain.handle('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });

  ipcMain.handle('window:toggleMaximize', (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return false;

    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }

    return window.isMaximized();
  });

  ipcMain.handle('window:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });
};

const setOpenAtLogin = (openAtLogin: boolean) => {
  app.setLoginItemSettings({
    openAtLogin,
    openAsHidden: true,
    path: process.execPath,
    args: ['--hidden'],
  });
};

const registerStartupHandlers = () => {
  ipcMain.handle('startup:getSettings', () => ({
    openAtLogin: app.getLoginItemSettings().openAtLogin,
  }));

  ipcMain.handle('startup:updateSettings', (_event, value: { openAtLogin: boolean }) => {
    setOpenAtLogin(Boolean(value.openAtLogin));
    return {
      openAtLogin: app.getLoginItemSettings().openAtLogin,
    };
  });
};

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });

  app.whenReady().then(() => {
    registerWindowHandlers();
    registerStartupHandlers();
    registerFeishuHandlers();
    registerXingtuHandlers();
    registerHotkeyHandlers(app.getPath('userData'), () => mainWindow);
    setOpenAtLogin(true);
    createWindow();
    createTray();
    if (startHidden) {
      mainWindow?.hide();
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('will-quit', () => {
  unregisterHotkeys();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
