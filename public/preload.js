const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hudAPI', {
  getCompass: () => ipcRenderer.invoke('get-compass'),
  getGPS:     () => ipcRenderer.invoke('get-gps'),
  getTime:    () => ipcRenderer.invoke('get-time'),
  getBattery: () => ipcRenderer.invoke('get-battery'),
});
