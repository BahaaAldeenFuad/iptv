// تطبيق الويندوز: نافذة فيها التطبيق، والمشغّل = mpv جوّا نافذة سوداء + طبقة أزرار شفافة فوقه (متل مشغّل الآيفون)
const { app, BrowserWindow, ipcMain, Menu, shell, screen } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');
const { spawn } = require('child_process');

const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');
const MPV = app.isPackaged ? path.join(process.resourcesPath, 'mpv', 'mpv.exe') : path.join(__dirname, 'mpv', 'mpv.exe');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.css': 'text/css', '.svg': 'image/svg+xml' };
let win, port;

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(WEB, p);
      if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(WEB, 'index.html');
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    // منفذ ثابت عشان البيانات المحفوظة ما تضيع بين التشغيلات
    srv.on('error', () => srv.listen(0, '127.0.0.1'));
    srv.on('listening', () => res(srv.address().port));
    srv.listen(47811, '127.0.0.1');
  });
}

// ═════════ المشغّل ═════════
let videoWin = null, overlay = null, proc = null, sock = null, n = 0, buf = '';
let current = null; // معلومات اللي شغّال (العنوان، الحلقات…)
const st = { t: 0, d: 0, pause: false, vol: 100, mute: false, speed: 1, w: 0, h: 0, fps: 0, tracks: [], buffering: false, cache: 0 };
const toMain = (m) => { if (win && !win.isDestroyed()) win.webContents.send('mpv', m); };
const toOverlay = (ch, m) => { if (overlay && !overlay.isDestroyed()) overlay.webContents.send(ch, m); };
function mpvCmd(c) { if (sock) try { sock.write(JSON.stringify({ command: c }) + '\n'); } catch (e) {} }

function closePlayer(reason) {
  const p = proc; proc = null;
  if (sock) { try { sock.destroy(); } catch (e) {} sock = null; }
  if (p) try { p.kill(); } catch (e) {}
  if (overlay && !overlay.isDestroyed()) overlay.destroy();
  if (videoWin && !videoWin.isDestroyed()) videoWin.destroy();
  overlay = null; videoWin = null; current = null;
  if (reason) toMain({ type: reason });
  if (win && !win.isDestroyed()) { win.show(); win.focus(); }
}

function syncOverlay() {
  if (!videoWin || !overlay || videoWin.isDestroyed() || overlay.isDestroyed()) return;
  overlay.setBounds(videoWin.getContentBounds());
}

function openWindows() {
  const disp = screen.getDisplayMatching(win.getBounds());
  videoWin = new BrowserWindow({ x: disp.bounds.x, y: disp.bounds.y, width: disp.bounds.width, height: disp.bounds.height, backgroundColor: '#000', frame: false, fullscreen: true, show: true, title: 'IPTV Player', icon: path.join(WEB, 'icon.png'), webPreferences: { backgroundThrottling: false } });
  videoWin.loadURL('data:text/html,<body style="background:#000;margin:0"></body>');
  overlay = new BrowserWindow({ parent: videoWin, transparent: true, frame: false, resizable: false, movable: false, hasShadow: false, skipTaskbar: true, focusable: true, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), webSecurity: false, contextIsolation: true } });
  overlay.loadURL('http://127.0.0.1:' + port + '/player.html');
  ['move', 'resize', 'enter-full-screen', 'leave-full-screen', 'maximize', 'unmaximize', 'restore'].forEach((e) => videoWin.on(e, () => setTimeout(syncOverlay, 30)));
  videoWin.on('focus', () => overlay && !overlay.isDestroyed() && overlay.focus());
  videoWin.on('closed', () => { if (proc || overlay) closePlayer('closed'); });
  setTimeout(syncOverlay, 60);
  win.hide();
}

function startMpv(o) {
  const pipe = '\\\\.\\pipe\\iptv-mpv-' + process.pid + '-' + (++n);
  const hwnd = videoWin.getNativeWindowHandle();
  const wid = hwnd.length >= 8 ? hwnd.readBigUInt64LE(0).toString() : String(hwnd.readUInt32LE(0));
  const args = [o.url, '--wid=' + wid, '--input-ipc-server=' + pipe, '--idle=yes', '--keep-open=yes', '--osc=no', '--osd-level=0', '--input-default-bindings=no', '--input-vo-keyboard=no', '--cursor-autohide=no',
    '--cache=yes', '--demuxer-max-bytes=200MiB', '--demuxer-readahead-secs=30', '--slang=ar,ara,en,eng', '--alang=ar,ara,en,eng', '--sub-auto=fuzzy',
    '--sub-font=Segoe UI', '--sub-font-size=' + (o.subSize || 46), '--sub-border-size=3', '--sub-shadow-offset=1', '--sub-margin-y=40', '--hwdec=auto-safe', '--network-timeout=25', '--msg-level=all=no', '--volume=' + st.vol];
  if (o.ua) args.push('--user-agent=' + o.ua);
  if (o.start > 5) args.push('--start=' + Math.floor(o.start));
  const me = spawn(MPV, args, { windowsHide: true });
  proc = me;
  me.on('error', () => { toMain({ type: 'error' }); closePlayer(); });
  me.on('exit', () => { if (proc === me) closePlayer('closed'); });
  const props = ['time-pos', 'duration', 'pause', 'volume', 'mute', 'speed', 'track-list', 'video-params', 'estimated-vf-fps', 'paused-for-cache', 'cache-buffering-state', 'eof-reached', 'sub-scale', 'sub-delay'];
  const tryConnect = (k) => {
    if (proc !== me) return;
    const s = net.connect(pipe);
    s.on('connect', () => { sock = s; props.forEach((p, i) => mpvCmd(['observe_property', i + 1, p])); });
    s.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch (e) { continue; }
        if (m.event === 'property-change') onProp(m.name, m.data);
        else if (m.event === 'end-file' && m.reason === 'error') { toMain({ type: 'error' }); toOverlay('p-state', { error: true }); }
        else if (m.event === 'file-loaded') toOverlay('p-state', { loaded: true, error: false });
      }
    });
    s.on('error', () => { if (k < 60) setTimeout(() => tryConnect(k + 1), 150); });
  };
  setTimeout(() => tryConnect(0), 200);
}

let lastTimeSent = 0;
function onProp(name, v) {
  switch (name) {
    case 'time-pos': if (v == null) return; st.t = v; { const now = Date.now(); if (now - lastTimeSent > 1000) { lastTimeSent = now; toMain({ type: 'time', t: st.t, d: st.d }); } } break;
    case 'duration': if (v != null) st.d = v; break;
    case 'pause': st.pause = !!v; break;
    case 'volume': if (v != null) st.vol = v; break;
    case 'mute': st.mute = !!v; break;
    case 'speed': if (v != null) st.speed = v; break;
    case 'track-list': st.tracks = (v || []).map((t) => ({ id: t.id, type: t.type, lang: t.lang, title: t.title, codec: t.codec, sel: t.selected, ext: t.external })); break;
    case 'video-params': if (v) { st.w = v.w || v.dw || 0; st.h = v.h || v.dh || 0; } break;
    case 'estimated-vf-fps': if (v) st.fps = v; break;
    case 'paused-for-cache': st.buffering = !!v; break;
    case 'cache-buffering-state': st.cache = v || 0; break;
    case 'eof-reached': if (v === true && current) { toMain({ type: 'end' }); } break;
    case 'sub-scale': st.subScale = v; break;
    case 'sub-delay': st.subDelay = v; break;
  }
  toOverlay('p-state', { ...st });
}

ipcMain.on('mpv-play', (e, o) => {
  current = o;
  st.t = 0; st.d = 0; st.w = 0; st.h = 0; st.fps = 0; st.tracks = [];
  if (proc && sock && videoWin && !videoWin.isDestroyed()) {
    // نفس المشغّل مفتوح: نبدّل الملف بس (الحلقة التالية مثلاً)
    if (o.ua) mpvCmd(['set_property', 'user-agent', o.ua]);
    mpvCmd(['set_property', 'start', o.start > 5 ? String(Math.floor(o.start)) : 'none']);
    mpvCmd(['loadfile', o.url, 'replace']);
    mpvCmd(['set_property', 'pause', false]);
  } else {
    closePlayer();
    current = o;
    openWindows();
    startMpv(o);
  }
  setTimeout(() => toOverlay('p-info', current), 400);
});
ipcMain.on('mpv-stop', () => closePlayer());
ipcMain.on('mpv-cmd', (e, c) => mpvCmd(c));
// من طبقة الأزرار
ipcMain.on('p-ready', () => { toOverlay('p-info', current); toOverlay('p-state', { ...st }); });
ipcMain.on('p-close', () => { toMain({ type: 'closed', t: st.t, d: st.d }); closePlayer(); });
ipcMain.on('p-action', (e, a) => toMain({ type: 'action', ...a })); // الحلقة التالية / حلقة من القائمة
ipcMain.on('p-fullscreen', () => { if (videoWin) videoWin.setFullScreen(!videoWin.isFullScreen()); });

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  port = await serve();
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 900, minHeight: 600, backgroundColor: '#141414', title: 'IPTV',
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
  win.loadURL('http://127.0.0.1:' + port + '/');
});
app.on('window-all-closed', () => { closePlayer(); app.quit(); });
