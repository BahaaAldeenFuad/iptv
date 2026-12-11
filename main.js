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
let overlay = null, proc = null, sock = null, n = 0, buf = '';
let current = null; // معلومات اللي شغّال (العنوان، الحلقات…)
const st = { t: 0, d: 0, pause: false, vol: 100, mute: false, speed: 1, w: 0, h: 0, fps: 0, tracks: [], buffering: false, cache: 0 };
const toMain = (m) => { if (win && !win.isDestroyed()) win.webContents.send('mpv', m); };
const toOverlay = (ch, m) => { if (overlay && !overlay.isDestroyed()) overlay.webContents.send(ch, m); };
function mpvCmd(c) { if (sock) try { sock.write(JSON.stringify({ command: c }) + '\n'); } catch (e) {} }

function closePlayer(reason) {
  const p = proc; proc = null;
  if (sock) { try { sock.destroy(); } catch (e) {} sock = null; }
  if (p) try { p.kill(); } catch (e) {}
  const ov = overlay; overlay = null; current = null;
  if (ov && !ov.isDestroyed()) ov.destroy();
  if (reason) toMain({ type: reason });
  if (win && !win.isDestroyed()) { win.show(); win.focus(); }
}

// ملاحظة: Chromium بيرسم فوق أي فيديو مضمّن بنافذته، فـ mpv بيفتح نافذته الخاصة بدون إطار
// بحجم الشاشة، وطبقة الأزرار الشفافة دايماً فوقها بنفس المكان
let dispB = null;
function openWindows() {
  const disp = screen.getDisplayMatching(win.getBounds());
  dispB = disp.bounds;
  overlay = new BrowserWindow({ x: dispB.x, y: dispB.y, width: dispB.width, height: dispB.height, transparent: true, frame: false, resizable: false, movable: false, hasShadow: false,
    skipTaskbar: false, focusable: true, show: false, title: 'IPTV Player', icon: path.join(WEB, 'icon.png'), backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), webSecurity: false, contextIsolation: true, backgroundThrottling: false } });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.loadURL('http://127.0.0.1:' + port + '/player.html');
  overlay.once('ready-to-show', () => { overlay.show(); overlay.focus(); });
  overlay.on('closed', () => { overlay = null; if (proc) closePlayer('closed'); });
  win.hide();
}

function startMpv(o) {
  const pipe = '\\\\.\\pipe\\iptv-mpv-' + process.pid + '-' + (++n);
  const g = dispB || screen.getPrimaryDisplay().bounds;
  const sf = screen.getDisplayMatching(g).scaleFactor || 1;
  const args = [o.url, '--border=no', '--ontop', '--force-window=immediate', '--title=IPTV Video', '--keepaspect-window=no', '--auto-window-resize=no',
    `--geometry=${Math.round(g.width * sf)}x${Math.round(g.height * sf)}+${Math.round(g.x * sf)}+${Math.round(g.y * sf)}`, '--input-ipc-server=' + pipe, '--idle=yes', '--keep-open=yes', '--osc=no', '--osd-level=0', '--input-default-bindings=no', '--input-vo-keyboard=no', '--cursor-autohide=no',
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
    s.on('connect', () => { sock = s; props.forEach((p, i) => mpvCmd(['observe_property', i + 1, p])); [300, 1200, 3000].forEach((ms) => setTimeout(() => { if (overlay && !overlay.isDestroyed()) { overlay.setAlwaysOnTop(true, 'screen-saver'); overlay.moveTop(); overlay.focus(); } }, ms)); });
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
  if (proc && sock && overlay && !overlay.isDestroyed()) {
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
ipcMain.on('p-fullscreen', () => {});


// ═════════ التحميل للمشاهدة بدون نت (مجلد Videos\IPTV) ═════════
const https = require('https');
const DL_DIR = path.join(app.getPath('videos'), 'IPTV');
const dls = {}; // id -> { req, file, got, size, status }
const dlSend = (m) => { if (win && !win.isDestroyed()) win.webContents.send('dl', m); };
function dlStart({ id, url, name, ua }) {
  fs.mkdirSync(DL_DIR, { recursive: true });
  const ext = (url.match(/\.(\w{2,4})(\?|$)/) || [])[1] || 'mp4';
  const file = path.join(DL_DIR, name.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 120) + '.' + ext);
  let got = 0; try { got = fs.statSync(file).size; } catch (e) {}
  const d = dls[id] = { file, got, size: 0, status: 'downloading' };
  const go = (u, hops) => {
    const lib = u.startsWith('https') ? https : http;
    const req = lib.get(u, { headers: { 'User-Agent': ua || 'VLC/3.0.20 LibVLC/3.0.20', ...(got ? { Range: 'bytes=' + got + '-' } : {}) } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && hops < 6) { res.resume(); return go(new URL(res.headers.location, u).toString(), hops + 1); }
      if (res.statusCode >= 400) { res.resume(); d.status = 'error'; return dlSend({ id, status: 'error', error: 'HTTP ' + res.statusCode, file }); }
      if (res.statusCode === 200) got = 0; // السيرفر ما بيدعم الاستكمال: من الأول
      const len = +(res.headers['content-length'] || 0); d.size = got + len;
      const out = fs.createWriteStream(file, { flags: got ? 'a' : 'w' });
      let last = 0;
      res.on('data', (c) => { got += c.length; d.got = got; const now = Date.now(); if (now - last > 700) { last = now; dlSend({ id, status: 'downloading', got, size: d.size, file }); } });
      res.pipe(out);
      out.on('finish', () => { if (d.status !== 'downloading') return; if (got < 200000) { d.status = 'error'; return dlSend({ id, status: 'error', error: 'السيرفر رفض التحميل', file }); } d.status = 'done'; dlSend({ id, status: 'done', got, size: got, file }); });
      res.on('error', () => { if (d.status === 'downloading') { d.status = 'error'; dlSend({ id, status: 'error', error: 'انقطع الاتصال', file }); } });
    });
    req.on('error', (e) => { if (d.status === 'downloading') { d.status = 'error'; dlSend({ id, status: 'error', error: e.code || 'خطأ بالاتصال', file }); } });
    req.setTimeout(30000, () => req.destroy(new Error('ETIMEDOUT')));
    d.req = req;
  };
  go(url, 0);
  dlSend({ id, status: 'downloading', got, size: 0, file });
}
ipcMain.on('dl-start', (e, o) => dlStart(o));
ipcMain.on('dl-pause', (e, id) => { const d = dls[id]; if (d) { d.status = 'paused'; try { d.req.destroy(); } catch (x) {} dlSend({ id, status: 'paused', got: d.got, size: d.size, file: d.file }); } });
ipcMain.on('dl-remove', (e, { id, file }) => { const d = dls[id]; if (d) { d.status = 'removed'; try { d.req.destroy(); } catch (x) {} } delete dls[id]; setTimeout(() => { try { fs.unlinkSync(file); } catch (x) {} }, 300); });
ipcMain.on('dl-folder', () => { fs.mkdirSync(DL_DIR, { recursive: true }); shell.openPath(DL_DIR); });
ipcMain.handle('dl-exists', (e, file) => { try { return fs.statSync(file).size; } catch (x) { return 0; } });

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
