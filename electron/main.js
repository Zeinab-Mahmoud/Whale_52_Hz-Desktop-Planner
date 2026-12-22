const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;
let isQuitting = false;

process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled rejection:', reason);
});

app.setAppUserModelId('com.whale52hz.desktopplanner');

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });

  function enableAutoStart() {
    try {
      const exePath = app.getPath('exe');
      app.setLoginItemSettings({
        openAtLogin: true,
        path: exePath,
        args: ['--autostart']
      });
      console.log('[Main] Auto-start ensured:', exePath);
    } catch (err) {
      console.error('[Main] Failed to set auto-start:', err);
    }
  }

  function createWindow() {
    const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

    const windowWidth = 780;
    const windowHeight = 800;

    const winX = screenWidth - windowWidth - 20;
    const winY = 20;

    mainWindow = new BrowserWindow({
      width: windowWidth,
      height: windowHeight,
      x: winX,
      y: winY,
      frame: false,
      transparent: true,
      resizable: false,
      alwaysOnTop: false,
      skipTaskbar: true,
      hasShadow: false,
      show: false,
      opacity: 1,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        enableRemoteModule: false,
        sandbox: false
      }
    });

    const distPath = path.join(__dirname, '..', 'dist', 'index.html');
    const isDev = process.argv.includes('--dev') || !fs.existsSync(distPath);

    if (isDev) {
      mainWindow.loadURL('http://localhost:5173');
    } else {
      mainWindow.loadFile(distPath);
    }

    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });

    mainWindow.webContents.on('render-process-gone', (event, details) => {
      console.error(`[Main] RENDER-PROCESS-GONE: reason=${details.reason} exitCode=${details.exitCode}`);
    });

    mainWindow.on('close', (event) => {
      if (!isQuitting) {
        event.preventDefault();
        mainWindow.hide();
        return false;
      }
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  }

  function createTray() {
    const iconPath = path.join(__dirname, '..', 'public', 'tray-icon.png');

    let trayIcon;
    try {
      if (fs.existsSync(iconPath)) {
        trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
      } else {
        trayIcon = nativeImage.createEmpty();
      }
    } catch (err) {
      console.error('[Main] Tray icon creation failed:', err);
      trayIcon = nativeImage.createEmpty();
    }

    try {
      tray = new Tray(trayIcon);
    } catch (err) {
      console.error('[Main] Tray creation failed:', err);
      tray = null;
      return;
    }
    tray.setToolTip('52Hz Desktop Planner');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show Widget',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      {
        label: 'Hide Widget',
        click: () => {
          if (mainWindow) {
            mainWindow.hide();
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Start with Windows',
        type: 'checkbox',
        checked: app.getLoginItemSettings().openAtLogin,
        click: (menuItem) => {
          app.setLoginItemSettings({
            openAtLogin: menuItem.checked,
            path: app.getPath('exe'),
            args: ['--autostart']
          });
        }
      },
      { type: 'separator' },
      {
        label: 'Quit Application',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
      if (mainWindow) {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    });

    tray.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isVisible()) {
          mainWindow.focus();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    });
  }

  app.whenReady().then(() => {
    console.log('[Main] app.isPackaged:', app.isPackaged);
    console.log('[Main] app.getPath("exe"):', app.getPath('exe'));
    console.log('[Main] process.argv:', process.argv);

    if (app.isPackaged) {
      console.log('[Main] Enabling auto-start for production build');
      enableAutoStart();
    } else {
      console.log('[Main] Skipping auto-start (development mode)');
    }
    createWindow();
    createTray();

    ipcMain.on('show-widget', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });

    ipcMain.on('hide-widget', () => {
      if (mainWindow) {
        mainWindow.hide();
      }
    });

    ipcMain.on('quit-app', () => {
      isQuitting = true;
      app.quit();
    });
  });

  app.on('window-all-closed', () => {
    // Do NOT quit — tray keeps the app alive
  });

  app.on('before-quit', () => {
    isQuitting = true;
    if (tray) {
      tray.destroy();
      tray = null;
    }
  });

  app.on('activate', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}
