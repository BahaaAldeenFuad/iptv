// تطبيق الويندوز: نافذة فيها التطبيق، والتشغيل عن طريق mpv
const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');
const { spawn } = require('child_process');

const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');
const MPV = app.isPackaged ? path.join(process.resourcesPath, 'mpv', 'mpv.exe') : path.join(__dirname, 'mpv', 'mpv.exe');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.css': 'text/css' };
let win, port;

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(WEB, p);
      if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(WEB, 'index.html');
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    // منفذ ثابت عشان البيانات المحفوظة (قائمتي والبروفايلات) ما تضيع بين التشغيلات
    srv.on('error', () => srv.listen(0, '127.0.0.1'));
    srv.on('listening', () => res(srv.address().port));
    srv.listen(47811, '127.0.0.1');
  });
}

// ───── mpv ─────
let proc = null, sock = null, n = 0, buf = '';
const send = (m) => { if (win && !win.isDestroyed()) win.webContents.send('mpv', m); };
let tPos = 0, tDur = 0;
function mpvCmd(c) { if (sock) try { sock.write(JSON.stringify({ command: c }) + '\n'); } catch (e) {} }
function stopMpv() {
  const p = proc; proc = null;
  if (sock) { try { sock.destroy(); } catch (e) {} sock = null; }
  if (p) try { p.kill(); } catch (e) {}
}
function playMpv({ url, ua, sub, start, title }) {
  stopMpv();
  tPos = 0; tDur = 0;
  const pipe = '\\\\.\\pipe\\iptv-mpv-' + process.pid + '-' + (++n);
  const args = [url, '--input-ipc-server=' + pipe, '--force-window=immediate', '--keep-open=no', '--fs', '--osc=yes',
    '--title=IPTV', '--cache=yes', '--demuxer-max-bytes=150MiB', '--slang=ar,ara,en,eng', '--sub-auto=fuzzy',
    '--sub-font-size=46', '--sub-border-size=3', '--hwdec=auto-safe', '--network-timeout=20', '--msg-level=all=no'];
  if (ua) args.push('--user-agent=' + ua);
  if (start > 5) args.push('--start=' + Math.floor(start));
  if (title) args.push('--force-media-title=' + title);
  if (sub) args.push('--sub-file=' + sub);
  const me = spawn(MPV, args, { windowsHide: false });
  proc = me;
  let ended = false;
  me.on('error', () => send({ type: 'error' }));
  me.on('exit', () => { if (proc !== me) return; proc = null; send({ type: ended ? 'end' : 'closed' }); });
  const tryConnect = (k) => {
    if (proc !== me) return;
    const s = net.connect(pipe);
    s.on('connect', () => {
      sock = s;
      mpvCmd(['observe_property', 1, 'time-pos']);
      mpvCmd(['observe_property', 2, 'duration']);
    });
    s.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        try {
          const m = JSON.parse(line);
          if (m.event === 'property-change') {
            if (m.name === 'time-pos' && m.data != null) { tPos = m.data; send({ type: 'time', t: tPos, d: tDur }); }
            if (m.name === 'duration' && m.data != null) tDur = m.data;
          } else if (m.event === 'end-file') {
            if (m.reason === 'eof') ended = true;
            if (m.reason === 'error') send({ type: 'error' });
          }
        } catch (e) {}
      }
    });
    s.on('error', () => { if (k < 40) setTimeout(() => tryConnect(k + 1), 150); });
  };
  setTimeout(() => tryConnect(0), 200);
}
ipcMain.on('mpv-play', (e, o) => playMpv(o));
ipcMain.on('mpv-stop', () => stopMpv());
ipcMain.on('mpv-cmd', (e, c) => mpvCmd(c));

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  port = await serve();
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 900, minHeight: 600, backgroundColor: '#0a0c11', title: 'IPTV',
    icon: path.join(WEB, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), webSecurity: false, contextIsolation: true },
  });
  win.on('page-title-updated', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (i.type === 'keyDown' && i.key === 'F5') win.reload();
    if (i.type === 'keyDown' && i.key === 'F12') win.webContents.toggleDevTools();
  });
  win.maximize();
  win.webContents.on('did-finish-load', () => win.webContents.insertCSS('::-webkit-scrollbar{display:none}'));
  win.loadURL('http://127.0.0.1:' + port + '/');
});
app.on('window-all-closed', () => { stopMpv(); app.quit(); });
