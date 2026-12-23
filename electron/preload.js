const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  showWidget: () => {
    ipcRenderer.send('show-widget');
  },
  hideWidget: () => {
    ipcRenderer.send('hide-widget');
  },
  quitApp: () => {
    ipcRenderer.send('quit-app');
  },
  remindersSync: (tasks) => {
    ipcRenderer.send('reminders:sync', tasks);
  },
  testAlarm: () => {
    ipcRenderer.send('alarm:test');
  },
  stopAlarm: () => {
    ipcRenderer.send('alarm:stop');
  },
  snoozeAlarm: (min) => {
    ipcRenderer.send('alarm:snooze', min);
  },
  pickSound: () => {
    return ipcRenderer.invoke('alarm:pickSound');
  },
  previewSound: (filePath) => {
    return ipcRenderer.invoke('alarm:previewSound', filePath);
  },
  syncAlarmSound: (filePath) => {
    ipcRenderer.send('alarm:syncSound', filePath);
  },
  onAutoCollapse: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('shell:autoCollapse', handler);
    return () => ipcRenderer.removeListener('shell:autoCollapse', handler);
  },
  requestCollapse: (reason) => {
    ipcRenderer.send('shell:requestCollapse', { reason: reason || 'renderer request' });
  },
  shellResize: (expanded, height) => {
    ipcRenderer.send('shell:resize', { expanded: !!expanded, height: height || 0 });
  },
  shellMoveBy: (dx, dy) => {
    ipcRenderer.send('shell:moveBy', { dx: dx || 0, dy: dy || 0 });
  }
});
