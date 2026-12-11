const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('iptvDesktop', {
  play: (o) => ipcRenderer.send('mpv-play', o),
  stop: () => ipcRenderer.send('mpv-stop'),
  cmd: (c) => ipcRenderer.send('mpv-cmd', c),
  on: (cb) => { const f = (e, m) => cb(m); ipcRenderer.on('mpv', f); return () => ipcRenderer.removeListener('mpv', f); },
});
// لطبقة أزرار المشغّل
contextBridge.exposeInMainWorld('iptvPlayer', {
  ready: () => ipcRenderer.send('p-ready'),
  cmd: (c) => ipcRenderer.send('mpv-cmd', c),
  close: () => ipcRenderer.send('p-close'),
  action: (a) => ipcRenderer.send('p-action', a),
  fullscreen: () => ipcRenderer.send('p-fullscreen'),
  onState: (cb) => ipcRenderer.on('p-state', (e, m) => cb(m)),
  onInfo: (cb) => ipcRenderer.on('p-info', (e, m) => cb(m)),
});
