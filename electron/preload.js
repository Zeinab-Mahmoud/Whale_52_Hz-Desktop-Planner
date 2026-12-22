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
  }
});
