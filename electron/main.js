const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { showAlarm, stopAlarm, snoozeAlarm, setAlarmSound, isAlarmVisible } = require('./alarmManager');
const { syncReminders } = require('./reminderScheduler');

let mainWindow;
let tray = null;
let isQuitting = false;
let previewWindow = null;
let nativeDialogOpen = false;
let shellExpanded = false;

process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled rejection:', reason);
});

app.setAppUserModelId('com.whale52hz.desktopplanner');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Helps per-pixel transparency survive on compositors that need to be told.
app.commandLine.appendSwitch('enable-transparent-visuals');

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

  const COLLAPSED_SIZE = 236;
  const PANEL_WIDTH = 392;

  function anchorResize(width, height) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const bounds = mainWindow.getBounds();
    const right = bounds.x + bounds.width;
    mainWindow.setBounds({
      x: right - width,
      y: bounds.y,
      width,
      height,
    });
  }

  function createWindow() {
    const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

    const windowWidth = COLLAPSED_SIZE;
    const windowHeight = COLLAPSED_SIZE;

    const winX = screenWidth - windowWidth - 20;
    const winY = 20;

    mainWindow = new BrowserWindow({
      width: windowWidth,
      height: windowHeight,
      x: winX,
      y: winY,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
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

    // Collapse back to the tile when the panel loses focus (click outside,
    // another app). Skipped while a native dialog or the alarm window is up.
    mainWindow.on('blur', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (!shellExpanded) return;
      if (nativeDialogOpen || isAlarmVisible()) return;
      console.log('[Main] auto-collapse: blur event');
      mainWindow.webContents.send('shell:autoCollapse');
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

    ipcMain.on('reminders:sync', (event, tasks) => {
      syncReminders(tasks);
    });

    ipcMain.on('alarm:test', () => {
      showAlarm({ title: 'Test Alarm', time: '' });
    });

    ipcMain.on('alarm:stop', () => {
      stopAlarm();
    });

    ipcMain.on('alarm:snooze', (event, min) => {
      snoozeAlarm(min);
    });

    ipcMain.handle('alarm:pickSound', async () => {
      nativeDialogOpen = true;
      try {
        const options = {
          title: 'Choose alarm sound',
          properties: ['openFile'],
          filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a'] }],
        };
        const result = mainWindow && !mainWindow.isDestroyed()
          ? await dialog.showOpenDialog(mainWindow, options)
          : await dialog.showOpenDialog(options);
        if (result.canceled || !result.filePaths || !result.filePaths.length) return null;
        return result.filePaths[0];
      } catch (err) {
        console.error('[Main] alarm:pickSound failed:', err);
        return null;
      } finally {
        nativeDialogOpen = false;
      }
    });

    ipcMain.handle('alarm:previewSound', (event, filePath) => {
      if (!filePath || typeof filePath !== 'string') return false;
      if (!fs.existsSync(filePath)) {
        console.warn('[Main] alarm:previewSound: file not found:', filePath);
        return false;
      }
      try {
        if (previewWindow && !previewWindow.isDestroyed()) previewWindow.destroy();
        const win = new BrowserWindow({
          width: 240,
          height: 120,
          show: false,
          frame: false,
          skipTaskbar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
          },
        });
        previewWindow = win;
        win.on('closed', () => {
          if (previewWindow === win) previewWindow = null;
        });
        win.loadFile(path.join(__dirname, 'preview.html'), {
          query: { src: pathToFileURL(filePath).href, ms: '4000' },
        });
        // safety net: never leave a preview window around
        setTimeout(() => {
          if (win && !win.isDestroyed()) win.destroy();
        }, 6000);
        return true;
      } catch (err) {
        console.error('[Main] alarm:previewSound failed:', err);
        return false;
      }
    });

    ipcMain.on('alarm:syncSound', (event, filePath) => {
      setAlarmSound(filePath);
    });

    ipcMain.on('shell:resize', (event, payload) => {
      if (!payload) return;
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (!payload.expanded) {
        shellExpanded = false;
        anchorResize(COLLAPSED_SIZE, COLLAPSED_SIZE);
        return;
      }
      const wa = screen.getPrimaryDisplay().workArea;
      const maxH = Math.max(200, wa.height - 40);
      const h = Math.min(Math.max(180, payload.height || 480), maxH);
      anchorResize(PANEL_WIDTH, h);
      // A frameless window that never took focus never emits 'blur', so take
      // focus explicitly on the collapsed -> expanded transition.
      if (!shellExpanded) {
        shellExpanded = true;
        if (!mainWindow.isVisible()) mainWindow.show();
        mainWindow.focus();
        setTimeout(() => {
          if (!mainWindow || mainWindow.isDestroyed()) return;
          console.log(`[Main] expanded: focus requested, isFocused=${mainWindow.isFocused()}`);
        }, 150);
      }
    });

    // Fallback trigger from the renderer's focus poll. The guards live here so
    // both triggers obey the same rules (native dialog / alarm window).
    ipcMain.on('shell:requestCollapse', (event, payload) => {
      if (!mainWindow || mainWindow.isDestroyed() || !shellExpanded) return;
      if (nativeDialogOpen || isAlarmVisible()) return;
      console.log(`[Main] auto-collapse: ${(payload && payload.reason) || 'renderer request'}`);
      mainWindow.webContents.send('shell:autoCollapse');
    });

    ipcMain.on('shell:moveBy', (event, payload) => {
      if (!mainWindow || mainWindow.isDestroyed() || !payload) return;
      const b = mainWindow.getBounds();
      mainWindow.setPosition(b.x + (payload.dx || 0), b.y + (payload.dy || 0));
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
