const { BrowserWindow } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

let alarmWindow = null;
let lastTask = null;
let snoozeHandle = null;
let alarmSoundPath = null;

function setAlarmSound(filePath) {
  alarmSoundPath = typeof filePath === 'string' && filePath.trim() ? filePath : null;
}

function showAlarm(task) {
  lastTask = task || null;

  // One alarm at a time: focus the existing window instead of opening another
  if (alarmWindow && !alarmWindow.isDestroyed()) {
    alarmWindow.show();
    alarmWindow.focus();
    return;
  }

  const win = new BrowserWindow({
    width: 360,
    height: 220,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  alarmWindow = win;
  win.setAlwaysOnTop(true, 'screen-saver');

  const title = task && task.title ? String(task.title) : 'Reminder';
  const time = task && task.time ? String(task.time) : '';
  const query = { title, time };
  if (alarmSoundPath) {
    query.sound = pathToFileURL(alarmSoundPath).href;
  }
  win.loadFile(path.join(__dirname, 'alarm.html'), { query });

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) {
      win.show();
      win.focus();
    }
  });

  win.on('closed', () => {
    if (alarmWindow === win) alarmWindow = null;
  });
}

function stopAlarm() {
  if (snoozeHandle) {
    clearTimeout(snoozeHandle);
    snoozeHandle = null;
  }
  if (alarmWindow && !alarmWindow.isDestroyed()) {
    alarmWindow.close();
  }
  alarmWindow = null;
}

function snoozeAlarm(min) {
  const minutes = Number(min);
  const delayMin = Number.isFinite(minutes) && minutes > 0 ? minutes : 5;
  const task = lastTask;

  if (alarmWindow && !alarmWindow.isDestroyed()) {
    alarmWindow.close();
  }
  alarmWindow = null;

  if (snoozeHandle) clearTimeout(snoozeHandle);
  snoozeHandle = setTimeout(() => {
    snoozeHandle = null;
    showAlarm(task);
  }, delayMin * 60 * 1000);
}

function isAlarmVisible() {
  return Boolean(alarmWindow && !alarmWindow.isDestroyed() && alarmWindow.isVisible());
}

module.exports = { showAlarm, stopAlarm, snoozeAlarm, setAlarmSound, isAlarmVisible };
