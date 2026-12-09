const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('iptvDesktop', {
  play: (o) => ipcRenderer.send('mpv-play', o),
  stop: () => ipcRenderer.send('mpv-stop'),
  cmd: (c) => ipcRenderer.send('mpv-cmd', c),
  on: (cb) => { const f = (e, m) => cb(m); ipcRenderer.on('mpv', f); return () => ipcRenderer.removeListener('mpv', f); },
});
