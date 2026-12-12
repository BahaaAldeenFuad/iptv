// ═════════ IPTV للكمبيوتر — تصميم شبيه بنتفلكس ═════════
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const modal = $('#modal');
const D = window.iptvDesktop || null;

const S = {
  accounts: store.get('accounts', []),
  accId: store.get('accId', null),
  profiles: store.get('profiles', [{ id: 'p1', name: 'Bahaa', color: '#e50914' }]),
  pid: null,
  d: null,
  page: 'home',
  filter: { movie: 'all', series: 'all', liveCat: null, region: 'all', sort: 'added' },
  q: '',
  tmdbKey: store.get('tmdbKey', DEFAULT_TMDB),
  omdbKey: store.get('omdbKey', DEFAULT_OMDB),
};
const acc = () => S.accounts.find((a) => a.id === S.accId);
const P = (k, d) => store.get(k + '_' + S.pid, d);
let syncApplying = false;
const SYNC_KEYS = ['list', 'prog', 'myrate', 'eprate', 'tops', 'liveFav'];
const setP = (k, v) => { store.set(k + '_' + S.pid, v); if (!syncApplying && SYNC_KEYS.includes(k) && typeof syncSoon === 'function') syncSoon(); };
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), 2200); };

// ───── قائمتي / المتابعة ─────
const myList = () => P('list', {});
const inList = (x) => !!myList()[x.kind + x.id];
function toggleList(x) {
  const l = myList(); const k = x.kind + x.id;
  if (l[k]) { delete l[k]; toast('انشال من قائمتي'); } else { l[k] = { kind: x.kind, id: x.id, at: Date.now() }; toast('انضاف لقائمتي ✓'); }
  setP('list', l);
}
const progs = () => P('prog', {});
function saveProg(key, data) { const p = progs(); p[key] = { ...(p[key] || {}), ...data, at: Date.now() }; setP('prog', p); }
const findItem = (kind, id) => (kind === 'movie' ? S.d.movies : kind === 'series' ? S.d.series : S.d.live).find((x) => x.id === String(id));

// ═════════ التشغيل عن طريق mpv ═════════
let playing = null;
function play(o) {
  // o: { url, title, subtitle, key, start, meta, kind, episodes, idx, next, onEnd, onNext, onPick }
  if (!D) { toast('التشغيل بيشتغل بتطبيق الويندوز بس'); return; }
  playing = o;
  D.play({ url: o.url, ua: UA, start: o.start || 0, title: o.title, subtitle: o.subtitle || '', kind: o.kind, episodes: o.episodes || null, idx: o.idx, next: o.next || null });
}
if (D) D.on((m) => {
  if (!playing) return;
  if (m.type === 'time' && playing.key && m.d > 0) {
    const now = Date.now();
    if (!playing.lastSave || now - playing.lastSave > 5000) { playing.lastSave = now; saveProg(playing.key, { pos: m.t, dur: m.d, done: m.d - m.t < 60, ...playing.meta }); }
    playing.pos = m.t; playing.dur = m.d;
  } else if (m.type === 'end') {
    if (playing.key) saveProg(playing.key, { pos: playing.dur || 0, dur: playing.dur || 1, done: true, ...playing.meta });
    if (playing.onEnd) playing.onEnd(); else { D.stop(); playing = null; refreshPage(); }
  } else if (m.type === 'action') {
    if (m.act === 'next' && playing.onNext) playing.onNext();
    else if (m.act === 'play' && playing.onPick) playing.onPick(m.idx);
    else if (m.act === 'retry') play({ ...playing, start: playing.pos || playing.start });
  } else if (m.type === 'closed' || m.type === 'error') {
    if (m.type === 'error') return; // المشغّل بيعرض الخطأ وزر إعادة المحاولة
    if (playing && playing.key && playing.pos) saveProg(playing.key, { pos: playing.pos, dur: playing.dur, done: playing.dur - playing.pos < 60, ...playing.meta });
    playing = null; refreshPage();
  }
});
function stopPlay() { D && D.stop(); playing = null; }

function playMovie(x, fromStart) {
  const key = 'movie' + x.id; const p = progs()[key];
  play({ url: localFile('m' + x.id) || vodUrl(acc(), x.id, x.container_extension), title: x.title, subtitle: x.year || '', kind: 'movie', key, start: !fromStart && p && !p.done ? p.pos : 0, meta: { kind: 'movie', id: x.id, ext: x.container_extension || '' } });
}
function playEpisode(series, eps, idx, fromStart) {
  const ep = eps[idx]; if (!ep) return;
  const key = 'ep' + ep.id; const p = progs()[key];
  const label = (e) => `S${e.season} · E${e.episode_num}`;
  const pr = progs();
  const list = eps.map((e) => ({ season: String(e.season), label: label(e), title: e.title || '', thumb: (e.info && e.info.movie_image) || series.img, prog: pr['ep' + e.id] ? (pr['ep' + e.id].done ? 1 : pr['ep' + e.id].pos / pr['ep' + e.id].dur) : 0 }));
  const nx = eps[idx + 1];
  play({
    url: localFile('e' + ep.id) || epUrl(acc(), ep.id, ep.container_extension), title: series.title, subtitle: `${label(ep)}${ep.title ? ' — ' + ep.title : ''}`, kind: 'ep', key,
    start: !fromStart && p && !p.done ? p.pos : 0,
    meta: { kind: 'ep', series: series.id, season: ep.season, ep: ep.episode_num, idx, ext: ep.container_extension || '', img: (ep.info && ep.info.movie_image) || '' },
    episodes: list, idx, next: nx ? { label: `${label(nx)}${nx.title ? ' — ' + nx.title : ''}` } : null,
    onEnd: () => { if (nx) playEpisode(series, eps, idx + 1, true); else { D.stop(); playing = null; refreshPage(); } },
    onNext: () => nx && playEpisode(series, eps, idx + 1, true),
    onPick: (i) => playEpisode(series, eps, i),
  });
  const sp = P('sprog', {}); sp[series.id] = { idx, season: ep.season, at: Date.now() }; setP('sprog', sp);
}
function playLive(ch) {
  play({ url: liveUrl(acc(), ch.id), title: ch.title, subtitle: parseName(ch.cat).clean, kind: 'live' });
  const r = P('recentLive', []).filter((i) => i !== ch.id); r.unshift(ch.id); setP('recentLive', r.slice(0, 20));
}


// ═════════ التحميلات ═════════
const DLK = () => 'dls_' + (S.accId || '');
const dlList = () => store.get(DLK(), []);
const dlSave = (l) => store.set(DLK(), l);
const dlGet = (id) => dlList().find((z) => z.id === id);
function dlStart(o) {
  if (!D || !D.dlStart) return toast('التحميل بيشتغل بتطبيق الويندوز بس');
  const l = dlList().filter((z) => z.id !== o.id); l.unshift({ ...o, status: 'downloading', got: 0, size: 0, at: Date.now() }); dlSave(l);
  D.dlStart({ id: o.id, url: o.url, name: o.fname, ua: UA }); toast('⬇️ بلّش التحميل');
}
function dlPause(id) { D && D.dlPause(id); }
function dlResume(x) { dlStart({ ...x }); }
function dlRemove(x) { D && D.dlRemove({ id: x.id, file: x.file }); dlSave(dlList().filter((z) => z.id !== x.id)); toast('انحذف التحميل'); refreshPage(); }
const fmtSize = (b) => (!b ? '0 MB' : b > 1e9 ? (b / 1e9).toFixed(2) + ' GB' : (b / 1e6).toFixed(0) + ' MB');
if (D && D.onDl) D.onDl((m) => {
  const l = dlList(); const x = l.find((z) => z.id === m.id); if (!x) return;
  Object.assign(x, { status: m.status, got: m.got || x.got, size: m.size || x.size, file: m.file || x.file, error: m.error || null }); dlSave(l);
  if (m.status === 'done') toast('✅ خلص تحميل ' + x.title);
  const el = document.getElementById('dl_' + CSS.escape(m.id)); if (el) el.innerHTML = dlStatus(x);
  const b = document.querySelector(`[data-dlb="${CSS.escape(m.id)}"]`); if (b) b.textContent = dlIcon(x);
});
// بعد إعادة تشغيل التطبيق: اللي كان عم يتحمّل بيصير موقوف
(() => { const l = dlList(); let ch = false; l.forEach((x) => { if (x.status === 'downloading') { x.status = 'paused'; ch = true; } }); if (ch) dlSave(l); })();
function dlStatus(x) {
  if (x.status === 'done') return `✅ محمّل · ${fmtSize(x.size)}`;
  if (x.status === 'error') return `⚠️ فشل التحميل${x.error ? ' · ' + esc(x.error) : ''}`;
  const pct = x.size ? Math.round(x.got / x.size * 100) : 0;
  return `${x.status === 'paused' ? '⏸ موقوف' : '⬇️ عم يتحمّل'} ${pct}% · ${fmtSize(x.got)}${x.size ? ' / ' + fmtSize(x.size) : ''}<div class="dlbar"><i style="width:${pct}%"></i></div>`;
}
const dlIcon = (x) => (!x ? '⬇' : x.status === 'done' ? '✅' : x.status === 'downloading' ? '⏸' : x.status === 'error' ? '↻' : '⬇');
function dlToggle(o) {
  const x = dlGet(o.id);
  if (!x) return dlStart(o);
  if (x.status === 'downloading') return dlPause(o.id);
  if (x.status === 'done') return toast('محمّل ✓ (من قائمتي ← تحميلات)');
  dlResume(x);
}
const localFile = (id) => { const x = dlGet(id); return x && x.status === 'done' && x.file ? x.file : null; };

// ═════════ التوب ═════════
const TOP_LISTS = [['movie_all', '🌟 توب كل الأفلام'], ['series_all', '🌟 توب كل المسلسلات'], ['movie_ar', '🎬 أفلام عربي'], ['movie_foreign', '🎬 أفلام أجنبي'], ['movie_indian', '🎬 أفلام هندي'], ['movie_anime', '🎬 أفلام انمي'], ['series_ar', '📺 مسلسلات عربي'], ['series_foreign', '📺 مسلسلات أجنبي'], ['series_indian', '📺 مسلسلات هندي'], ['series_anime', '📺 مسلسلات انمي']];
const tops = () => P('tops', {});
const inTop = (x) => (tops()[x.kind + '_all'] || []).includes(x.id);
function toggleTop(x) {
  const t = tops(); const k1 = x.kind + '_' + x.region, k2 = x.kind + '_all';
  if (inTop(x)) { [k1, k2].forEach((k) => { t[k] = (t[k] || []).filter((i) => i !== x.id); }); toast('انشال من التوب'); }
  else { [k1, k2].forEach((k) => { t[k] = [...(t[k] || []).filter((i) => i !== x.id), x.id]; }); toast(`🏆 انضاف للتوب (#${t[k2].length})`); }
  setP('tops', t);
}

// ═════════ تقييماتي ═════════
const myRates = () => P('myrate', {});
const rateOf = (k) => { const v = myRates()[k]; return v == null ? null : typeof v === 'number' ? v : v.v; };
const epRates = () => P('eprate', {});
const EP_SCALE = [[9.5, '#1da1f2', '#fff', 'تحفة'], [9, '#1b6b3a', '#fff', 'رهيب'], [8, '#2ebd59', '#000', 'ممتاز'], [7, '#f5c518', '#000', 'جيد'], [6, '#f39c12', '#000', 'متوسط'], [5, '#e74c3c', '#fff', 'سيء'], [0, '#5b2c6f', '#fff', 'زبالة']];
const epColor = (v) => { const r = EP_SCALE.find(([m]) => v >= m) || EP_SCALE[EP_SCALE.length - 1]; return r; };
function ratePicker(title, cur, onPick) {
  const box = document.createElement('div'); box.className = 'rp';
  let v = cur != null ? cur : 8;
  box.innerHTML = `<div class="rpb"><div style="color:#aaa;margin-bottom:12px">${esc(title)}</div>
    <div class="rpv"><button data-d="-0.1">−</button><input id="rpin" type="number" min="1" max="10" step="0.1"><button data-d="0.1">+</button></div>
    <div id="rplbl" style="font-weight:800;margin:6px 0 10px"></div>
    <input id="rpsl" type="range" min="1" max="10" step="0.1" style="width:100%;direction:ltr">
    <div class="rpg" style="margin-top:12px">${[6, 7, 7.5, 8, 8.5, 9, 9.3, 9.5, 9.8, 10].map((q) => { const c = epColor(q); return `<button data-q="${q}" style="background:${c[1]};color:${c[2]}">${q.toFixed(1)}</button>`; }).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:14px">${cur != null ? '<button class="btn more" data-a="del" style="flex:1;justify-content:center">حذف</button>' : ''}<button class="btn more" data-a="x" style="flex:1;justify-content:center">إلغاء</button><button class="btn red" data-a="ok" style="flex:1;justify-content:center">حفظ</button></div></div>`;
  document.body.appendChild(box);
  const inp = box.querySelector('#rpin'), sl = box.querySelector('#rpsl'), lbl = box.querySelector('#rplbl');
  const set = (x) => { v = Math.max(1, Math.min(10, Math.round(x * 10) / 10)); inp.value = v.toFixed(1); sl.value = v; const c = epColor(v); inp.style.background = c[1]; inp.style.color = c[2]; lbl.textContent = c[3]; lbl.style.color = c[1]; };
  set(v);
  inp.oninput = () => { const x = parseFloat(inp.value); if (!isNaN(x)) { const c = epColor(Math.max(1, Math.min(10, x))); inp.style.background = c[1]; inp.style.color = c[2]; lbl.textContent = c[3]; lbl.style.color = c[1]; sl.value = x; v = Math.max(1, Math.min(10, Math.round(x * 10) / 10)); } };
  inp.onkeydown = (e) => { if (e.key === 'Enter') { box.remove(); onPick(v); } };
  sl.oninput = () => set(+sl.value);
  setTimeout(() => { inp.focus(); inp.select(); });
  box.onclick = (e) => {
    const t = e.target; if (t === box) return box.remove();
    if (t.dataset.d) return set(v + +t.dataset.d);
    if (t.dataset.q) return set(+t.dataset.q);
    if (t.dataset.a === 'x') return box.remove();
    if (t.dataset.a === 'del') { box.remove(); return onPick(null); }
    if (t.dataset.a === 'ok') { box.remove(); onPick(v); }
  };
}
function setEpRate(series, ep, v, counts) {
  const r = epRates(); const o = r[series.id] || { eps: {} };
  const k = ep.season + '_' + ep.episode_num;
  if (v == null) delete o.eps[k]; else o.eps[k] = v;
  if (!Object.keys(o.eps).length) delete r[series.id]; else r[series.id] = { ...o, name: series.title, img: series.img, counts: { ...(o.counts || {}), ...counts }, at: Date.now() };
  setP('eprate', r);
}

// ═════════ الدخول ═════════
function renderLogin(err = '') {
  app.innerHTML = `<div class="center" style="background:linear-gradient(rgba(0,0,0,.6),rgba(0,0,0,.8)),radial-gradient(circle at 30% 20%,#3a0b0e,#000)">
    <div class="logo" style="font-size:48px">IPTV</div>
    <form class="form" id="lf">
      <h2>تسجيل الدخول</h2>
      <input name="server" placeholder="http://server.com:8080" required>
      <input name="username" placeholder="Username" required>
      <input name="password" placeholder="Password" type="password" required>
      ${err ? `<div class="err">${esc(err)}</div>` : ''}
      <button class="btn red" style="justify-content:center;margin-top:10px" type="submit">دخول</button>
      ${S.accounts.length ? '<button type="button" class="ghost" onclick="renderProfiles()">رجوع</button>' : ''}
    </form></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    let server = f.get('server').trim().replace(/\/+$/, ''); if (!/^https?:\/\//.test(server)) server = 'http://' + server;
    const a = { id: 'a' + Date.now(), server, username: f.get('username').trim(), password: f.get('password').trim() };
    app.innerHTML = '<div class="loading"><div class="spin"></div>جاري التحقق…</div>';
    try {
      const r = await api(a);
      if (!r || !r.user_info || r.user_info.auth === 0) throw new Error('بيانات الدخول غلط');
      a.name = a.username; a.exp = r.user_info.exp_date;
      S.accounts.push(a); store.set('accounts', S.accounts); S.accId = a.id; store.set('accId', a.id);
      renderProfiles();
    } catch (e2) { renderLogin(e2.message || 'تعذّر الاتصال بالسيرفر'); }
  };
}

// ═════════ البروفايلات ═════════
function renderProfiles() {
  const a = acc();
  app.innerHTML = `<div class="center"><h1>مين عم يتفرّج؟</h1>
    <div class="profiles">${S.profiles.map((p) => `<div class="prof" data-id="${p.id}"><div class="sq" style="background:${p.color}">${esc((p.name || '?')[0].toUpperCase())}</div><div>${esc(p.name)}</div></div>`).join('')}
      <div class="prof" id="addp"><div class="sq" style="background:#141414;border:2px solid #666;color:#666">+</div><div>إضافة</div></div></div>
    <div style="display:flex;gap:12px;align-items:center;color:#777">السيرفر: <select class="dd" id="accsel">${S.accounts.map((x) => `<option value="${x.id}" ${a && x.id === a.id ? 'selected' : ''}>${esc(x.name)} — ${esc(x.server.replace(/^https?:\/\//, ''))}</option>`).join('')}</select>
      <button class="ghost" onclick="renderLogin()">+ سيرفر</button></div></div>`;
  app.querySelectorAll('.prof[data-id]').forEach((el) => el.onclick = () => { S.pid = el.dataset.id; store.set('lastPid', S.pid); boot(); });
  $('#addp').onclick = () => {
    const name = prompt('اسم البروفايل'); if (!name) return;
    const colors = ['#e50914', '#2b7bff', '#f5c518', '#46d369', '#a259ff', '#ff7a00'];
    S.profiles.push({ id: 'p' + Date.now(), name, color: colors[S.profiles.length % colors.length] }); store.set('profiles', S.profiles); renderProfiles();
  };
  $('#accsel').onchange = (e) => { S.accId = e.target.value; store.set('accId', S.accId); S.d = null; };
}

// ═════════ تحميل البيانات ═════════
async function boot() {
  app.innerHTML = '<div class="loading"><div class="spin"></div>جاري تحميل القنوات والأفلام…</div>';
  const a = acc();
  try {
    const cacheKey = 'data_' + a.id;
    const cached = store.get(cacheKey + '_t', 0) > Date.now() - 6 * 3600e3 ? await idbGet(cacheKey) : null;
    let raw = cached;
    if (!raw) {
      const acts = ['get_live_categories', 'get_live_streams', 'get_vod_categories', 'get_vod_streams', 'get_series_categories', 'get_series'];
      raw = await Promise.all(acts.map((x) => api(a, x).catch(() => [])));
      idbSet(cacheKey, raw).then(() => store.set(cacheKey + '_t', Date.now()));
    }
    S.d = prepare(...raw);
    go(S.page || 'home');
    if (typeof syncNow === 'function') syncNow(true);
  } catch (e) {
    app.innerHTML = `<div class="loading">تعذّر تحميل البيانات<button class="btn red" onclick="boot()">إعادة المحاولة</button></div>`;
  }
}
// IndexedDB للبيانات الكبيرة (localStorage ما بيكفي)
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('iptv', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = rej; }); }
async function idbGet(k) { try { const db = await idb(); return await new Promise((res) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch (e) { return null; } }
async function idbSet(k, v) { try { const db = await idb(); await new Promise((res) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }
async function refreshData() { await idbSet('data_' + acc().id, null); store.set('data_' + acc().id + '_t', 0); boot(); }

// ═════════ الشريط العلوي ═════════
function navHtml() {
  const p = S.profiles.find((x) => x.id === S.pid) || S.profiles[0];
  const L = [['home', 'الرئيسية'], ['series', 'مسلسلات'], ['movie', 'أفلام'], ['live', 'مباشر'], ['matches', '⚽ المباريات'], ['new', 'جديد ورائج'], ['mylist', 'قائمتي']];
  return `<div class="nav ${S.page !== 'home' ? 'solid' : ''}" id="nav">
    <div class="logo">IPTV</div>
    ${L.map(([k, l]) => `<a class="${S.page === k ? 'on' : ''}" onclick="go('${k}')">${l}</a>`).join('')}
    <div class="sp"></div>
    <div class="searchbox ${S.page === 'search' ? '' : 'hidden'}" id="sbox"><span>🔍</span><input id="sq" placeholder="عناوين، أشخاص، قنوات" value="${esc(S.q)}"><button class="x ${S.q ? '' : 'hidden'}" id="sx">✕</button></div>
    <button class="ic ${S.page === 'search' ? 'hidden' : ''}" onclick="go('search')">🔍</button>
    <button class="ic" title="تحديث" onclick="refreshData()">⟳</button>
    <div class="avatar" style="background:${p.color}" onclick="toggleMenu(event)">${esc((p.name || '?')[0].toUpperCase())}</div>
  </div>`;
}
function bindNav() {
  const sq = $('#sq');
  if (sq) {
    if (S.page === 'search') setTimeout(() => { sq.focus(); sq.setSelectionRange(sq.value.length, sq.value.length); });
    sq.oninput = () => { S.q = sq.value; $('#sx').classList.toggle('hidden', !S.q); clearTimeout(bindNav.t); bindNav.t = setTimeout(() => renderSearchResults(), 200); };
    $('#sx').onclick = () => { S.q = ''; sq.value = ''; $('#sx').classList.add('hidden'); renderSearchResults(); sq.focus(); };
  }
}
window.addEventListener('scroll', () => { const n = $('#nav'); if (n && S.page === 'home') n.classList.toggle('solid', scrollY > 60); });
function toggleMenu(e) {
  e.stopPropagation();
  let m = $('.menu'); if (m) { m.remove(); return; }
  m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = `${S.profiles.filter((p) => p.id !== S.pid).map((p) => `<div onclick="S.pid='${p.id}';boot()"><span class="avatar" style="background:${p.color};width:26px;height:26px">${esc(p.name[0])}</span>${esc(p.name)}</div>`).join('')}
    <div onclick="renderProfiles()">👥 إدارة البروفايلات</div><hr>
    <div onclick="openSettings()">⚙️ الإعدادات</div>
    <div onclick="renderLogin()">➕ إضافة سيرفر</div>
    <div onclick="refreshData()">⟳ تحديث القوائم</div>`;
  document.body.appendChild(m);
  setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }));
}

// ═════════ البطاقات والصفوف ═════════
function cardHtml(x, extra = {}) {
  const p = extra.prog;
  const rt = x.rating ? `<div class="rt">★ ${x.rating.toFixed(1)}</div>` : '';
  const tag = extra.tag ? `<div class="tag">${extra.tag}</div>` : '';
  const img = x.img ? `<img loading="lazy" src="${esc(x.img)}" onerror="this.remove()">` : '';
  return `<div class="card" data-k="${x.kind}" data-id="${x.id}" title="${esc(x.raw)}"><div class="noimg">${esc(x.title)}</div>${img}${rt}${tag}
    ${extra.name ? `<div class="nm">${esc(extra.name)}</div>` : ''}${extra.rm ? `<button class="crm" title="شيل من متابعة المشاهدة" data-rm-k="${x.kind}" data-rm-id="${x.id}">✕</button>` : ''}${p ? `<div class="prog"><i style="width:${Math.min(100, p * 100)}%"></i></div>` : ''}</div>`;
}
function rowHtml(title, items, opts = {}) {
  if (!items.length) return '';
  const id = 'r' + Math.random().toString(36).slice(2, 8);
  const inner = opts.top10
    ? items.slice(0, 10).map((x, i) => `<div class="card" data-k="${x.kind}" data-id="${x.id}" title="${esc(x.raw)}"><span class="num">${i + 1}</span>${x.img ? `<img loading="lazy" src="${esc(x.img)}">` : ''}</div>`).join('')
    : items.slice(0, 40).map((x) => cardHtml(x, opts.extra ? opts.extra(x) : {})).join('');
  return `<div class="row ${opts.top10 ? 'top10' : ''}"><h2>${title}${opts.all ? ` <span class="all" onclick="${opts.all}">عرض الكل ›</span>` : ''}</h2>
    <div class="slider"><button class="arrow r" onclick="slide('${id}',1)">‹</button><div class="track" id="${id}">${inner}</div><button class="arrow l" onclick="slide('${id}',-1)">›</button></div></div>`;
}
function slide(id, dir) { const t = document.getElementById(id); t.scrollBy({ left: -dir * t.clientWidth * 0.85, behavior: 'smooth' }); }
function removeContinue(kind, id) {
  const p = progs();
  Object.keys(p).forEach((k) => { const v = p[k]; if ((kind === 'movie' && v.kind === 'movie' && v.id === id) || (kind === 'series' && v.kind === 'ep' && String(v.series) === String(id))) delete p[k]; });
  setP('prog', p);
  if (kind === 'series') { const sp = P('sprog', {}); delete sp[id]; setP('sprog', sp); }
  toast('انشال من متابعة المشاهدة'); refreshPage();
}
function bindCards(root = app) {
  root.querySelectorAll('[data-rm-id]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); removeContinue(b.dataset.rmK, b.dataset.rmId); });
  root.querySelectorAll('.card[data-id]').forEach((el) => el.onclick = () => {
    const x = findItem(el.dataset.k, el.dataset.id); if (!x) return;
    if (x.kind === 'live') playLive(x); else openDetail(x);
  });
}

// ═════════ الرئيسية ═════════
const byAdded = (l) => [...l].sort((a, b) => b.added - a.added);
const arAvail = (x) => x.ar && x.region !== 'ar'; // أجنبي متوفر بالعربي
function continueItems() {
  const p = progs(); const out = []; const seen = new Set();
  Object.entries(p).sort((a, b) => b[1].at - a[1].at).forEach(([k, v]) => {
    if (v.done && v.kind === 'movie') return;
    if (v.kind === 'movie') { const x = findItem('movie', v.id); if (x && v.pos > 30 && !seen.has(k)) { seen.add(k); out.push({ x, prog: v.pos / v.dur }); } }
    else if (v.kind === 'ep') { const x = findItem('series', v.series); if (x && !seen.has('s' + v.series)) { seen.add('s' + v.series); out.push({ x, prog: v.done ? 1 : v.pos / v.dur, name: `S${v.season}:E${v.ep}` }); } }
  });
  return out.slice(0, 20);
}
async function renderHome() {
  const d = S.d;
  const newMov = byAdded(d.movies.filter((x) => x.ar));
  const newSer = byAdded(d.series.filter((x) => x.ar));
  const heroPool = [...newMov.slice(0, 15), ...newSer.slice(0, 15)].filter((x) => arAvail(x) && x.img);
  const hero = heroPool[Math.floor(Math.random() * heroPool.length)] || newMov[0] || d.movies[0];
  const cont = continueItems();
  const ml = Object.values(myList()).sort((a, b) => b.at - a.at).map((v) => findItem(v.kind, v.id)).filter(Boolean);
  const year = new Date().getFullYear();
  const top10m = [...d.movies.filter((x) => x.ar && +x.year >= year - 1)].sort((a, b) => b.rating - a.rating);
  const top10s = [...d.series.filter((x) => x.ar && +x.year >= year - 1)].sort((a, b) => b.rating - a.rating);
  const region = (l, r) => byAdded(l.filter((x) => x.region === r));
  const catRows = d.vodCats.slice(0, 6).map((c) => [c.category_name, byAdded(d.movies.filter((x) => x.category_id === c.category_id))])
    .concat(d.serCats.slice(0, 6).map((c) => [c.category_name, byAdded(d.series.filter((x) => x.category_id === c.category_id))]));
  app.innerHTML = `${navHtml()}
    <div class="hero" id="hero" style="background-image:url('${esc(hero ? hero.img : '')}')">
      <div class="info">
        <h1>${esc(hero ? hero.title : '')}</h1>
        <div class="meta"><span class="match">${hero && hero.rating ? '★ ' + hero.rating.toFixed(1) : ''}</span><span>${hero ? hero.year : ''}</span><span class="badge">${hero && hero.kind === 'series' ? 'مسلسل' : 'فيلم'}</span><span class="badge">${hero && hero.region === 'ar' ? 'عربي' : 'مترجم'}</span></div>
        <p id="heroPlot">${esc(hero && hero.plot || '')}</p>
        <div class="btns"><button class="btn play" id="hp">▶ تشغيل</button><button class="btn more" id="hm">ⓘ مزيد من المعلومات</button></div>
      </div>
    </div>
    <div class="rows">
      ${rowHtml('متابعة المشاهدة', cont.map((c) => c.x), { extra: (x) => { const c = cont.find((z) => z.x === x); return { prog: c.prog, name: c.name, rm: true }; } })}
      ${rowHtml('قائمتي', ml, { all: "go('mylist')" })}
      ${rowHtml('أفضل 10 أفلام هالفترة', top10m, { top10: true })}
      ${rowHtml('أفلام جديدة', newMov, { all: "go('movie')", extra: () => ({ tag: 'جديد' }) })}
      ${rowHtml('مسلسلات جديدة', newSer, { all: "go('series')", extra: () => ({ tag: 'جديد' }) })}
      ${rowHtml('أفضل 10 مسلسلات هالفترة', top10s, { top10: true })}
      ${rowHtml('🌙 أفلام عربية', region(d.movies, 'ar'))}
      ${rowHtml('🌙 مسلسلات عربية', region(d.series, 'ar'))}
      ${rowHtml('🌍 أجنبي مترجم', byAdded(d.movies.filter(arAvail)))}
      ${rowHtml('🇮🇳 هندي', region(d.movies, 'indian'))}
      ${rowHtml('🍥 انمي', region(d.series, 'anime').concat(region(d.movies, 'anime')))}
      ${catRows.map(([n, l]) => rowHtml(esc(parseName(n).clean), l)).join('')}
    </div>`;
  bindNav(); bindCards();
  if (hero) {
    $('#hp').onclick = () => (hero.kind === 'movie' ? playMovie(hero) : openDetail(hero));
    $('#hm').onclick = () => openDetail(hero);
    tmdbFind(hero).then((t) => {
      if (!t || S.page !== 'home') return;
      const h = $('#hero'); if (!h) return;
      if (t.backdrop_path) h.style.backgroundImage = `url('${tmdbImg(t.backdrop_path, 'original')}')`;
      if (t.overview) $('#heroPlot').textContent = t.overview;
    });
  }
}

// ═════════ أفلام / مسلسلات ═════════
function renderCatalog(kind) {
  const d = S.d; const cats = kind === 'movie' ? d.vodCats : d.serCats; const all = kind === 'movie' ? d.movies : d.series;
  const f = S.filter;
  const cat = f[kind];
  let list = cat === 'all' ? all : all.filter((x) => x.category_id === cat);
  if (f.region !== 'all') list = list.filter((x) => x.region === f.region);
  const cq = (f.cq || {})[kind] || '';
  if (cq) { const h = matchQ(cq); list = list.filter((x) => h(x.raw)); }
  const sorts = { added: (a, b) => b.added - a.added, rating: (a, b) => b.rating - a.rating, year: (a, b) => (+b.year || 0) - (+a.year || 0), name: (a, b) => a.title.localeCompare(b.title) };
  list = [...list].sort(sorts[f.sort]);
  const regions = [['all', 'الكل'], ['ar', '🌙 عربي'], ['foreign', '🌍 أجنبي'], ['indian', '🇮🇳 هندي'], ['anime', '🍥 انمي']];
  app.innerHTML = `${navHtml()}<div class="page">
    <div class="pagehead"><h1>${kind === 'movie' ? 'أفلام' : 'مسلسلات'}</h1>
      <select class="dd" id="catsel"><option value="all">كل الأقسام</option>${cats.map((c) => `<option value="${c.category_id}" ${cat === c.category_id ? 'selected' : ''}>${esc(c.category_name)}</option>`).join('')}</select>
      <div class="chips">${regions.map(([k, l]) => `<button class="chip ${f.region === k ? 'on' : ''}" onclick="S.filter.region='${k}';refreshPage()">${l}</button>`).join('')}</div>
      <div class="sp" style="flex:1"></div>
      <select class="dd" id="sortsel">${[['added', 'آخر إضافة'], ['rating', 'التقييم'], ['year', 'السنة'], ['name', 'الاسم']].map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span style="color:#777">${list.length}</span>${searchBox('cq', cq, kind === 'movie' ? 'ابحث بالأفلام…' : 'ابحث بالمسلسلات…')}
    </div>
    <div class="grid" id="grid"></div></div>`;
  bindNav();
  $('#catsel').onchange = (e) => { S.filter[kind] = e.target.value; refreshPage(); };
  $('#sortsel').onchange = (e) => { S.filter.sort = e.target.value; refreshPage(); };
  bindSearch('cq', (v) => { S.filter.cq = { ...(S.filter.cq || {}), [kind]: v }; renderCatalog(kind); const el = $('#cq'); el.focus(); el.setSelectionRange(v.length, v.length); });
  // نعرض على دفعات عشان القوائم الطويلة
  const grid = $('#grid'); let n = 0;
  const more = () => { grid.insertAdjacentHTML('beforeend', list.slice(n, n + 120).map((x) => cardHtml(x)).join('')); n += 120; bindCards(grid); };
  more();
  window.onscroll = () => { if (S.page === kind && innerHeight + scrollY > document.body.scrollHeight - 800 && n < list.length) more(); };
}

// ═════════ جديد ورائج ═════════
function renderNew() {
  const d = S.d;
  app.innerHTML = `${navHtml()}<div class="page"><div class="rows">
    ${rowHtml('🔥 وصل حديثاً — أفلام', byAdded(d.movies.filter((x) => x.ar)), { extra: () => ({ tag: 'جديد' }) })}
    ${rowHtml('🔥 وصل حديثاً — مسلسلات', byAdded(d.series.filter((x) => x.ar)), { extra: () => ({ tag: 'جديد' }) })}
    ${rowHtml('⭐ الأعلى تقييماً — أفلام', [...d.movies.filter((x) => x.ar)].sort((a, b) => b.rating - a.rating))}
    ${rowHtml('⭐ الأعلى تقييماً — مسلسلات', [...d.series.filter((x) => x.ar)].sort((a, b) => b.rating - a.rating))}
  </div></div>`;
  bindNav(); bindCards();
}

// ═════════ قائمتي (قائمتي / توبي / تقييماتي / تحميلات) ═════════
const searchBox = (id, val, ph) => `<div class="psearch"><span>🔍</span><input id="${id}" value="${esc(val || '')}" placeholder="${ph}"><button class="${val ? '' : 'hidden'}" data-clr="${id}">✕</button></div>`;
function bindSearch(id, onChange) {
  const el = document.getElementById(id); if (!el) return;
  const clr = document.querySelector(`[data-clr="${id}"]`);
  el.oninput = () => { clr.classList.toggle('hidden', !el.value); clearTimeout(el._t); el._t = setTimeout(() => onChange(el.value), 180); };
  clr.onclick = () => { el.value = ''; clr.classList.add('hidden'); onChange(''); el.focus(); };
}
const matchQ = (q) => { const w = norm(q || '').split(' ').filter(Boolean); return (txt) => { const k = norm(txt || ''); return w.every((x) => k.includes(x)); }; };
function renderMyList() {
  const F = S.filter; const tab = F.mlTab || 'list'; const t = F.mlKind || 'movie'; const q = F.mlQ || '';
  const has = matchQ(q);
  const tabs = [['list', '🔖 قائمتي'], ['top', '🏆 توبي'], ['rates', '⭐ تقييماتي'], ['dl', '⬇️ تحميلات']];
  let body = '';
  if (tab === 'list') {
    const items = Object.values(myList()).filter((v) => v.kind === t).sort((a, b) => b.at - a.at).map((v) => findItem(v.kind, v.id)).filter((x) => x && has(x.raw));
    const n = (k) => Object.values(myList()).filter((v) => v.kind === k).length;
    body = `<div class="pagehead" style="padding-top:0"><div class="chips"><button class="chip ${t === 'movie' ? 'on' : ''}" data-mk="movie">🎬 أفلام ${n('movie')}</button><button class="chip ${t === 'series' ? 'on' : ''}" data-mk="series">📺 مسلسلات ${n('series')}</button></div></div>
      ${items.length ? `<div class="grid">${items.map((x) => cardHtml(x)).join('')}</div>` : `<div class="empty">${q ? 'ما في نتائج' : 'قائمتك فاضية. اضغط ＋ على أي فيلم أو مسلسل لتضيفه.'}</div>`}`;
  } else if (tab === 'top') {
    const key = F.topKey || 'movie_all'; const ids = tops()[key] || [];
    const kind = key.split('_')[0];
    const items = ids.map((id) => findItem(kind, id)).filter(Boolean);
    body = `<div class="pagehead" style="padding-top:0"><select class="dd" id="topsel">${TOP_LISTS.map(([k, l]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${l} (${(tops()[k] || []).length})</option>`).join('')}</select><span style="color:#888">اسحب لترتيب القائمة</span></div>
      ${items.length ? `<div class="toplist" id="toplist">${items.map((x, i) => has(x.raw) ? `<div class="trow" draggable="true" data-i="${i}" data-id="${x.id}"><span class="tn">${i + 1}</span><img src="${esc(x.img)}" onerror="this.style.visibility='hidden'"><div class="tt2"><b class="ltr">${esc(x.title)}</b><small>${x.year} ${x.rating ? '· ★ ' + x.rating.toFixed(1) : ''}</small></div><button class="tb2" data-open="${x.id}">ⓘ</button><button class="tb2" data-del="${x.id}">✕</button></div>` : '').join('')}</div>` : '<div class="empty">التوب فاضي. اضغط 🏆 على أي فيلم أو مسلسل لتضيفه.</div>'}`;
  } else if (tab === 'rates') {
    const r = epRates(); const list = Object.entries(r).filter(([, v]) => has(v.name)).sort((a, b) => b[1].at - a[1].at);
    body = `<div class="pagehead" style="padding-top:0;gap:12px;flex-wrap:wrap">${EP_SCALE.map(([, c, , l]) => `<span style="display:flex;align-items:center;gap:5px;color:#ccc;font-size:13px"><i style="width:10px;height:10px;border-radius:50%;background:${c};display:inline-block"></i>${l}</span>`).join('')}</div>
      ${list.length ? `<div class="ratecards">${list.map(([id, v]) => rateCard(id, v)).join('')}</div>` : `<div class="empty">${q ? 'ما في نتائج' : 'لسا ما قيّمت ولا حلقة. افتح مسلسل واضغط ☆ جنب الحلقة.'}</div>`}`;
  } else {
    const l = dlList().filter((x) => has(x.title + ' ' + (x.sub || '')));
    body = `<div class="pagehead" style="padding-top:0"><button class="btn more" style="font-size:14px;padding:8px 16px" onclick="D&&D.dlFolder()">📂 افتح مجلد التحميلات</button></div>
      ${l.length ? `<div class="dlist">${l.map((x) => `<div class="drow"><img src="${esc(x.img || '')}" onerror="this.style.visibility='hidden'"><div class="dx"><b class="ltr">${esc(x.title)}</b> <span style="color:#aaa">${esc(x.sub || '')}</span><div class="ds" id="dl_${esc(x.id)}">${dlStatus(x)}</div></div>
        ${x.status === 'done' ? `<button class="tb2" data-play="${esc(x.id)}">▶</button>` : `<button class="tb2" data-tog="${esc(x.id)}">${x.status === 'downloading' ? '⏸' : '↻'}</button>`}<button class="tb2" data-rm="${esc(x.id)}">🗑</button></div>`).join('')}</div>` : '<div class="empty">ما في تحميلات. اضغط ⬇ على أي فيلم أو حلقة.</div>'}`;
  }
  app.innerHTML = `${navHtml()}<div class="page"><div class="pagehead"><h1>قائمتي</h1><div class="chips">${tabs.map(([k, l]) => `<button class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div><div style="flex:1"></div>${searchBox('mlq', q, 'ابحث هون…')}</div>${body}</div>`;
  bindNav(); bindCards();
  bindSearch('mlq', (v) => { S.filter.mlQ = v; renderMyList(); const el = $('#mlq'); el.focus(); el.setSelectionRange(v.length, v.length); });
  app.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { S.filter.mlTab = b.dataset.tab; renderMyList(); });
  app.querySelectorAll('[data-mk]').forEach((b) => b.onclick = () => { S.filter.mlKind = b.dataset.mk; renderMyList(); });
  const ts = $('#topsel'); if (ts) ts.onchange = (e) => { S.filter.topKey = e.target.value; renderMyList(); };
  // التوب: سحب وترتيب
  const tl = $('#toplist');
  if (tl) {
    const key = S.filter.topKey || 'movie_all'; let from = null;
    tl.querySelectorAll('.trow').forEach((r) => {
      r.ondragstart = () => { from = +r.dataset.i; r.classList.add('drag'); };
      r.ondragend = () => r.classList.remove('drag');
      r.ondragover = (e) => { e.preventDefault(); r.classList.add('over'); };
      r.ondragleave = () => r.classList.remove('over');
      r.ondrop = (e) => { e.preventDefault(); const to = +r.dataset.i; if (from == null || from === to) return; const t2 = tops(); const a = [...(t2[key] || [])]; const [m] = a.splice(from, 1); a.splice(to, 0, m); t2[key] = a; setP('tops', t2); renderMyList(); };
    });
    tl.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { const t2 = tops(); t2[key] = (t2[key] || []).filter((i) => i !== b.dataset.del); setP('tops', t2); renderMyList(); });
    tl.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => openDetail(findItem(key.split('_')[0], b.dataset.open)));
  }
  app.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => { const x = findItem('series', b.dataset.rs); x ? openDetail(x) : toast('المسلسل مش موجود على السيرفر'); });
  app.querySelectorAll('[data-play]').forEach((b) => b.onclick = () => { const x = dlGet(b.dataset.play); play({ url: x.file, title: x.title, subtitle: x.sub || '', kind: x.kind === 'ep' ? 'file' : 'movie', key: x.kind === 'movie' ? 'movie' + x.ref : null, meta: { kind: 'movie', id: x.ref } }); });
  app.querySelectorAll('[data-tog]').forEach((b) => b.onclick = () => { const x = dlGet(b.dataset.tog); if (x.status === 'downloading') dlPause(x.id); else dlResume(x); setTimeout(renderMyList, 300); });
  app.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { const x = dlGet(b.dataset.rm); if (confirm('تحذف "' + x.title + ' ' + (x.sub || '') + '"؟')) dlRemove(x); });
}
function rateCard(id, v) {
  const keys = Object.keys(v.eps);
  const seasons = [...new Set([...Object.keys(v.counts || {}), ...keys.map((k) => k.split('_')[0])])].sort((a, b) => a - b);
  const maxEp = Math.max(1, ...seasons.map((s) => Math.max((v.counts || {})[s] || 0, ...keys.filter((k) => k.split('_')[0] === s).map((k) => +k.split('_')[1]))));
  const avg = (s) => { const a = keys.filter((k) => !s || k.split('_')[0] === s).map((k) => v.eps[k]); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  const all = avg(); const ac = epColor(all);
  const cell = (val) => { if (val === undefined) return '<td></td>'; const c = val != null ? epColor(val) : [0, '#c4c4c4', '#333']; return `<td><span style="background:${c[1]};color:${c[2]}">${val != null ? val.toFixed(1) : '?'}</span></td>`; };
  return `<div class="rcard"><div class="rhead"><img src="${esc(v.img || '')}" onerror="this.style.visibility='hidden'"><div style="flex:1"><b class="ltr">${esc(v.name)}</b><small>${keys.length} حلقة مقيّمة</small></div>
    <span class="ravg" style="background:${ac[1]};color:${ac[2]}">${all.toFixed(1)}</span><button class="tb2" data-rs="${id}">ⓘ</button></div>
    <div style="overflow-x:auto"><table class="heat"><tr><th></th>${seasons.map((s) => `<th>S${s}</th>`).join('')}</tr>
    ${Array.from({ length: maxEp }, (_, i) => i + 1).map((e) => `<tr><th>E${e}</th>${seasons.map((s) => { const val = v.eps[s + '_' + e]; const exists = e <= Math.max((v.counts || {})[s] || 0, val != null ? e : 0); return cell(exists ? (val != null ? val : null) : undefined); }).join('')}</tr>`).join('')}
    <tr class="avgr"><th>AVG.</th>${seasons.map((s) => { const a = avg(s); return `<td>${a != null ? `<b>${a.toFixed(1)}</b><i style="background:${epColor(a)[1]}"></i>` : '-'}</td>`; }).join('')}</tr></table></div></div>`;
}

// ═════════ المباشر ═════════
function renderLive() {
  const d = S.d;
  const favs = P('liveFav', []);
  const recent = P('recentLive', []);
  const cats = [['__fav', '⭐ المفضلة', favs.length], ['__recent', '🕘 آخر ما شاهدت', recent.length], ...d.liveCats.map((c) => [c.category_id, parseName(c.category_name).clean, 0])];
  if (!S.filter.liveCat) S.filter.liveCat = favs.length ? '__fav' : (d.liveCats[0] || {}).category_id;
  const cid = S.filter.liveCat;
  const lq = S.filter.lq || '';
  const list0 = cid === '__fav' ? favs.map((id) => findItem('live', id)).filter(Boolean) : cid === '__recent' ? recent.map((id) => findItem('live', id)).filter(Boolean) 
    : d.live.filter((x) => x.category_id === cid);
  const list = lq ? d.live.filter((x) => matchQ(lq)(x.raw)).slice(0, 300) : list0;
  app.innerHTML = `${navHtml()}<div class="live">
    <div class="cats">${cats.map(([k, l, c]) => `<div class="${k === cid ? 'on' : ''}" data-c="${esc(k)}"><span>${esc(l)}</span>${c ? `<small>${c}</small>` : ''}</div>`).join('')}</div>
    <div style="flex:1;display:flex;flex-direction:column;overflow:hidden"><div style="padding:16px 2% 0">${searchBox('lq', lq, 'ابحث عن قناة بكل الأقسام…')}</div>
    <div class="chs">${list.map((ch) => `<div class="ch" data-id="${ch.id}"><div class="fav" data-f="${ch.id}">${favs.includes(ch.id) ? '★' : '☆'}</div>
      <div class="lg">${ch.img ? `<img loading="lazy" src="${esc(ch.img)}" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'📺'}))">` : '📺'}</div>
      <div class="t">${esc(ch.title)}</div><div class="epg" id="epg${ch.id}"></div></div>`).join('') || '<div class="empty">ما في قنوات هون</div>'}</div></div></div>`;
  bindNav();
  app.querySelectorAll('.cats div').forEach((el) => el.onclick = () => { S.filter.liveCat = el.dataset.c; S.filter.lq = ''; renderLive(); });
  bindSearch('lq', (v) => { S.filter.lq = v; renderLive(); const el = $('#lq'); el.focus(); el.setSelectionRange(v.length, v.length); });
  app.querySelectorAll('.ch').forEach((el) => el.onclick = (e) => {
    if (e.target.dataset.f) { const f = P('liveFav', []); const id = e.target.dataset.f; setP('liveFav', f.includes(id) ? f.filter((z) => z !== id) : [...f, id]); e.target.textContent = f.includes(id) ? '☆' : '★'; return; }
    playLive(findItem('live', el.dataset.id));
  });
  // البرنامج الحالي لأول القنوات
  const token = (renderLive.tok = Math.random());
  (async () => {
    for (let i = 0; i < Math.min(list.length, 60); i += 6) {
      if (renderLive.tok !== token) return;
      await Promise.all(list.slice(i, i + 6).map((ch) => api(acc(), 'get_short_epg', `&stream_id=${ch.id}&limit=1`).then((r) => {
        const e = r && r.epg_listings && r.epg_listings[0]; const el = document.getElementById('epg' + ch.id);
        if (e && el) el.textContent = b64(e.title);
      }).catch(() => {})));
    }
  })();
}

// ═════════ البحث ═════════
function renderSearch() {
  app.innerHTML = `${navHtml()}<div class="page"><div id="sres"></div></div>`;
  bindNav(); renderSearchResults();
}
function renderSearchResults() {
  const box = $('#sres'); if (!box) return;
  const q = norm(S.q);
  if (!q) {
    const hist = store.get('shist', []);
    box.innerHTML = hist.length ? `<div class="pagehead"><h1 style="font-size:22px">آخر عمليات البحث</h1><div class="chips">${hist.map((h) => `<button class="chip" onclick="S.q=${esc(JSON.stringify(h))};renderSearch()">${esc(h)}</button>`).join('')}</div></div>` : '<div class="empty">اكتب اسم فيلم، مسلسل، قناة أو ممثل</div>';
    return;
  }
  const words = q.split(' ');
  const hit = (x) => { const k = norm(x.raw); return words.every((w) => k.includes(w)); };
  const mv = S.d.movies.filter(hit), sr = S.d.series.filter(hit), lv = S.d.live.filter(hit);
  clearTimeout(renderSearchResults.h);
  renderSearchResults.h = setTimeout(() => { const h = store.get('shist', []).filter((z) => z !== S.q.trim()); h.unshift(S.q.trim()); store.set('shist', h.slice(0, 10)); }, 1500);
  box.innerHTML = (mv.length + sr.length + lv.length) ? `<div class="rows" style="margin-top:0">
    ${rowHtml(`أفلام (${mv.length})`, mv)}${rowHtml(`مسلسلات (${sr.length})`, sr)}${rowHtml(`قنوات (${lv.length})`, lv)}</div>
    <div id="sact"></div>`
    : `<div class="empty">ما في نتائج لـ "${esc(S.q)}"</div><div id="sact"></div>`;
  bindCards(box);
  const myq = S.q;
  if (S.tmdbKey && q.length > 2) tmdb(S.tmdbKey, '/search/person', `&query=${encodeURIComponent(S.q)}`).then((r) => {
    if (myq !== S.q) return; const el = $('#sact'); if (!el) return;
    const ps = ((r && r.results) || []).filter((p) => p.profile_path).slice(0, 12);
    el.innerHTML = ps.length ? `<div class="sec" style="padding-right:4%">ممثلين</div><div class="cast" style="padding:0 4%">${ps.map((p) => `<div class="p" data-pid="${p.id}"><img src="${tmdbImg(p.profile_path, 'w185')}"><div>${esc(p.name)}</div></div>`).join('')}</div>` : '';
    el.querySelectorAll('.p').forEach((x) => x.onclick = () => openActor(+x.dataset.pid));
  }).catch(() => {});
}

// ═════════ TMDB ═════════
const tmdbCache = {};
async function tmdbFind(x) {
  const k = x.kind + x.id; if (tmdbCache[k] !== undefined) return tmdbCache[k];
  try {
    const type = x.kind === 'series' ? 'tv' : 'movie';
    let id = +(x.tmdb || x.tmdb_id || 0);
    if (!id) {
      const name = x.title.replace(/\s*\[.*?\]\s*/g, '').trim();
      const r = await tmdb(S.tmdbKey, `/search/${type}`, `&query=${encodeURIComponent(name)}${x.year ? (type === 'tv' ? '&first_air_date_year=' : '&year=') + x.year : ''}`);
      id = r && r.results && r.results[0] && r.results[0].id;
    }
    if (!id) return (tmdbCache[k] = null);
    const t = await tmdb(S.tmdbKey, `/${type}/${id}`, '&append_to_response=credits,external_ids');
    return (tmdbCache[k] = t);
  } catch (e) { return (tmdbCache[k] = null); }
}

// ═════════ نافذة التفاصيل ═════════
function closeModal() { modal.classList.add('hidden'); modal.innerHTML = ''; document.body.style.overflow = ''; }
modal.onclick = (e) => { if (e.target === modal) closeModal(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal(); });

async function openDetail(x) {
  document.body.style.overflow = 'hidden';
  modal.classList.remove('hidden');
  const isS = x.kind === 'series';
  const paint = (info, t, eps) => {
    const bd = (t && t.backdrop_path && tmdbImg(t.backdrop_path, 'w1280')) || (info && info.backdrop_path && [].concat(info.backdrop_path)[0]) || x.img;
    const plot = (t && t.overview) || (info && (info.plot || info.description)) || '';
    const genre = (t && t.genres && t.genres.map((g) => g.name).join('، ')) || (info && info.genre) || '';
    const cast = (t && t.credits && t.credits.cast || []).slice(0, 14);
    const rating = (t && t.vote_average) || x.rating;
    const runtime = t && (t.runtime || (t.episode_run_time || [])[0]);
    const p = !isS && progs()['movie' + x.id];
    const sp = isS && P('sprog', {})[x.id];
    const seasons = eps ? Object.keys(eps).sort((a, b) => +a - +b) : [];
    const curS = openDetail.season && seasons.includes(openDetail.season) ? openDetail.season : (sp && seasons.includes(String(sp.season)) ? String(sp.season) : seasons[0]);
    const flat = seasons.flatMap((s) => eps[s].map((e) => ({ ...e, season: s })));
    const playLabel = isS ? (sp ? `▶ كمّل S${sp.season}` : '▶ تشغيل') : (p && !p.done && p.pos > 30 ? `▶ كمّل (${fmtTime(p.dur - p.pos)} باقي)` : '▶ تشغيل');
    modal.innerHTML = `<div class="det">
      <button class="close" onclick="closeModal()">✕</button>
      <div class="bd" style="background-image:url('${esc(bd)}')"><div class="tt">
        <h1>${esc(x.title)}</h1><div class="raw">${esc(x.raw)}</div>
        <div class="btns"><button class="btn play" id="dp">${playLabel}</button>
          ${!isS && p && p.pos > 30 ? '<button class="circle" id="dr" title="من البداية">↺</button>' : ''}
          <button class="circle ${inList(x) ? 'on' : ''}" id="dl" title="قائمتي">${inList(x) ? '✓' : '＋'}</button>
          <button class="circle ${inTop(x) ? 'on' : ''}" id="dtop" title="التوب">🏆</button>
          <button class="circle ${rateOf(x.kind + x.id) != null ? 'on' : ''}" id="drate" title="تقييمي" style="width:auto;padding:0 12px;border-radius:21px">${rateOf(x.kind + x.id) != null ? '⭐ ' + rateOf(x.kind + x.id).toFixed(1) : '⭐ قيّم'}</button>
          ${!isS ? `<button class="circle" id="ddl" data-dlb="m${x.id}" title="تحميل">${dlIcon(dlGet('m' + x.id))}</button>` : ''}</div></div></div>
      <div class="body"><div>
        <div class="meta2"><span class="match">${rating ? '★ ' + (+rating).toFixed(1) : ''}</span><span id="imdb"></span><span>${x.year}</span>${runtime ? `<span>${fmtTime(runtime * 60)}</span>` : ''}<span class="badge">${x.region === 'ar' ? 'عربي' : x.ar ? 'مترجم' : 'أجنبي'}</span>${isS ? `<span>${seasons.length} مواسم</span>` : ''}</div>
        <p>${esc(plot)}</p></div>
        <div class="side">${cast.length ? `<div>طاقم التمثيل: ${cast.slice(0, 4).map((c) => `<span class="lk" data-pid="${c.id}">${esc(c.name)}</span>`).join('، ')}</div>` : ''}
          ${genre ? `<div>التصنيف: <b>${esc(genre)}</b></div>` : ''}<div>القسم: <b>${esc(parseName(x.cat).clean)}</b></div></div></div>
      ${isS && seasons.length ? `<div class="eps"><div class="hd"><h3>الحلقات</h3><select class="dd" id="ssel">${seasons.map((s) => `<option value="${s}" ${s === curS ? 'selected' : ''}>الموسم ${s} (${eps[s].length})</option>`).join('')}</select></div>
        ${(eps[curS] || []).map((e) => { const ep = progs()['ep' + e.id]; const fi = flat.findIndex((z) => z.id === e.id); const im = (e.info && e.info.movie_image) || x.img;
          return `<div class="ep" data-i="${fi}"><div class="n">${e.episode_num}</div><div class="th" style="background-image:url('${esc(im)}')">${ep ? `<div class="prog"><i style="width:${ep.done ? 100 : Math.min(100, ep.pos / ep.dur * 100)}%"></i></div>` : ''}</div>
          <div class="x"><div class="t"><span class="ltr">${esc(e.title || 'Episode ' + e.episode_num)}</span><span style="color:#aaa;font-weight:400">${e.info && e.info.duration ? esc(e.info.duration.slice(0, 5)) : ''}</span></div><p>${esc((e.info && e.info.plot) || '')}</p></div>
          ${(() => { const rv = ((epRates()[x.id] || {}).eps || {})[curS + '_' + e.episode_num]; const c = rv != null ? epColor(rv) : null; return `<button class="erate" data-er="${fi}" style="${c ? `background:${c[1]};color:${c[2]}` : ''}">${rv != null ? rv.toFixed(1) : '☆'}</button>`; })()}
          <button class="edl" data-ed="${fi}" data-dlb="e${e.id}" title="تحميل">${dlIcon(dlGet('e' + e.id))}</button></div>`; }).join('')}</div>` : ''}
      ${cast.length ? `<div class="sec">طاقم التمثيل</div><div class="cast">${cast.map((c) => `<div class="p" data-pid="${c.id}">${c.profile_path ? `<img src="${tmdbImg(c.profile_path, 'w185')}">` : '<div class="ph"></div>'}<div>${esc(c.name)}</div><small>${esc(c.character || '')}</small></div>`).join('')}</div>` : ''}
    </div>`;
    $('#dl').onclick = () => { toggleList(x); paint(info, t, eps); };
    $('#dtop').onclick = () => { toggleTop(x); paint(info, t, eps); };
    $('#drate').onclick = () => ratePicker('تقييمي لـ ' + x.title, rateOf(x.kind + x.id), (v) => { const r = myRates(); if (v == null) delete r[x.kind + x.id]; else r[x.kind + x.id] = { v, at: Date.now() }; setP('myrate', r); paint(info, t, eps); });
    const ddl = $('#ddl'); if (ddl) ddl.onclick = () => dlToggle({ id: 'm' + x.id, kind: 'movie', title: x.title, sub: x.year, img: x.img, url: vodUrl(acc(), x.id, x.container_extension), fname: x.title + (x.year ? ' (' + x.year + ')' : ''), ref: x.id });
    const counts = eps ? Object.fromEntries(seasons.map((z) => [z, eps[z].length])) : {};
    modal.querySelectorAll('[data-er]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); const e = flat[+b.dataset.er]; const k = e.season + '_' + e.episode_num;
      ratePicker(`${x.title} · S${e.season}E${e.episode_num}`, ((epRates()[x.id] || {}).eps || {})[k], (v) => { setEpRate(x, e, v, counts); paint(info, t, eps); }); });
    modal.querySelectorAll('[data-ed]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); const e = flat[+b.dataset.ed];
      dlToggle({ id: 'e' + e.id, kind: 'ep', title: x.title, sub: `S${e.season}E${e.episode_num}`, img: (e.info && e.info.movie_image) || x.img, url: epUrl(acc(), e.id, e.container_extension), fname: `${x.title} S${String(e.season).padStart(2, '0')}E${String(e.episode_num).padStart(2, '0')}`, ref: x.id }); });
    $('#dp').onclick = () => {
      if (!isS) return playMovie(x);
      if (!flat.length) return toast('الحلقات لسا عم تتحمّل');
      let i = 0; if (sp) { i = Math.max(0, flat.findIndex((z) => String(z.season) === String(sp.season)) + 0); const last = flat.findIndex((z, j) => j >= 0 && progs()['ep' + z.id] && !progs()['ep' + z.id].done && String(z.season) === String(sp.season)); if (last >= 0) i = last; else if (sp.idx != null && flat[sp.idx + 1]) i = sp.idx + 1; }
      playEpisode(x, flat, i);
    };
    const dr = $('#dr'); if (dr) dr.onclick = () => playMovie(x, true);
    const ss = $('#ssel'); if (ss) ss.onchange = (e) => { openDetail.season = e.target.value; paint(info, t, eps); };
    modal.querySelectorAll('.ep').forEach((el) => el.onclick = () => playEpisode(x, flat, +el.dataset.i));
    modal.querySelectorAll('[data-pid]').forEach((el) => el.onclick = () => openActor(+el.dataset.pid, () => openDetail(x)));
    const im = t && t.external_ids && t.external_ids.imdb_id;
    if (im && S.omdbKey) omdb(S.omdbKey, `&i=${im}`).then((o) => { const el = $('#imdb'); if (el && o && o.imdbRating && o.imdbRating !== 'N/A') el.innerHTML = `<b style="background:#f5c518;color:#000;padding:0 5px;border-radius:3px">IMDb</b> ${o.imdbRating}`; }).catch(() => {});
  };
  openDetail.season = null;
  paint(null, null, null);
  const [info, t] = await Promise.all([
    api(acc(), isS ? 'get_series_info' : 'get_vod_info', isS ? `&series_id=${x.id}` : `&vod_id=${x.id}`).catch(() => null),
    tmdbFind(x),
  ]);
  if (modal.classList.contains('hidden')) return;
  const eps = isS && info && info.episodes ? Object.fromEntries(Object.entries(info.episodes).map(([s, l]) => [s, (l || []).map((e) => ({ ...e, id: String(e.id) }))])) : null;
  if (!isS && info && info.movie_data && info.movie_data.container_extension) x.container_extension = info.movie_data.container_extension;
  paint(info && info.info, t, eps);
}

// ═════════ صفحة الممثل ═════════
async function openActor(pid, back) {
  document.body.style.overflow = 'hidden';
  modal.classList.remove('hidden');
  modal.innerHTML = '<div class="actor"><div class="loading" style="min-height:300px"><div class="spin"></div></div></div>';
  const [p, cr] = await Promise.all([tmdb(S.tmdbKey, `/person/${pid}`), tmdb(S.tmdbKey, `/person/${pid}/combined_credits`)]).catch(() => [null, null]);
  if (!p) { modal.innerHTML = '<div class="actor"><div class="empty">تعذّر الاتصال بـ TMDB</div></div>'; return; }
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set();
  const works = ((cr && cr.cast) || [])
    .filter((w) => !(w.genre_ids || []).some((g) => [10767, 10763, 10764].includes(g)) && !/\bself\b|himself|herself|themselves|narrator/i.test(w.character || '') && !(w.media_type === 'tv' && (w.genre_ids || []).includes(99)))
    .filter((w) => w.poster_path && !seen.has(w.id) && seen.add(w.id))
    .map((w) => {
      const title = w.title || w.name || ''; const date = w.release_date || w.first_air_date || '';
      const m = S.d.titles.get(norm(title)) || S.d.titles.get(norm(w.original_title || w.original_name || ''));
      return { title, date, kind: w.media_type, poster: tmdbImg(w.poster_path, 'w185'), ch: w.character, local: m && m.ar ? m : null, soon: !date || date > today };
    }).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fd = (x) => { if (!x) return ''; const [y, m, d] = x.split('-'); return `${+d} ${MON[+m - 1]} ${y}`; };
  let tab = 'movie';
  const draw = () => {
    const list = works.filter((w) => w.kind === tab);
    modal.innerHTML = `<div class="actor"><button class="close" style="position:absolute;top:14px;left:14px;z-index:5;width:36px;height:36px;border-radius:50%;background:#181818;color:#fff;font-size:20px" id="ac">${back ? '‹' : '✕'}</button>
      <div class="top">${p.profile_path ? `<img src="${tmdbImg(p.profile_path, 'h632')}">` : ''}<div class="tt">
        <h1>${esc(p.name)}</h1><div style="color:#aaa;direction:ltr;text-align:right">${esc(p.known_for_department || '')}</div>
        <div class="facts">${p.birthday ? `<div><small>BORN</small>${fd(p.birthday)}</div>` : ''}${p.deathday ? `<div><small>DIED</small>${fd(p.deathday)}</div>` : ''}${p.place_of_birth ? `<div><small>PLACE OF BIRTH</small><span class="ltr">${esc(p.place_of_birth)}</span></div>` : ''}</div>
        <div style="margin-top:14px;color:var(--green);font-weight:700">${works.filter((w) => w.local).length} عمل متوفر عندك</div></div></div>
      ${p.biography ? `<div class="bio">${esc(p.biography.slice(0, 700))}${p.biography.length > 700 ? '…' : ''}</div>` : ''}
      <div class="tabs"><button class="chip ${tab === 'movie' ? 'on' : ''}" data-t="movie">🎬 Movies ${works.filter((w) => w.kind === 'movie').length}</button><button class="chip ${tab === 'tv' ? 'on' : ''}" data-t="tv">📺 TV Shows ${works.filter((w) => w.kind === 'tv').length}</button></div>
      <div class="works">${list.map((w, i) => `<div class="w ${w.local ? 'ok' : ''} ${w.soon ? 'soon' : ''}" data-i="${works.indexOf(w)}"><div class="im"><img loading="lazy" src="${w.poster}">${w.local ? '<div class="ok">▶</div>' : ''}${w.soon ? '<div class="cs">Coming soon</div>' : ''}</div>
        <div class="t">${esc(w.title)}</div><small>${[w.date.slice(0, 4), w.ch].filter(Boolean).map(esc).join(' · ')}</small></div>`).join('')}</div></div>`;
    $('#ac').onclick = () => (back ? back() : closeModal());
    modal.querySelectorAll('.tabs .chip').forEach((b) => b.onclick = () => { tab = b.dataset.t; draw(); });
    modal.querySelectorAll('.w.ok').forEach((el) => el.onclick = () => { const w = works[+el.dataset.i]; openDetail(w.local); });
  };
  draw();
}

// ═════════ الإعدادات ═════════
function openSettings() {
  document.body.style.overflow = 'hidden'; modal.classList.remove('hidden');
  const a = acc();
  modal.innerHTML = `<div class="settings"><h2>الإعدادات</h2>
    <div style="color:#aaa">الحساب: <b style="color:#fff" class="ltr">${esc(a.username)}</b> — <span class="ltr">${esc(a.server)}</span>${a.exp ? ` · ينتهي ${new Date(a.exp * 1000).toLocaleDateString('en-GB')}` : ''}</div>
    <label>TMDB API Key</label><input id="tk" value="${esc(S.tmdbKey)}">
    <label>OMDb API Key (تقييمات IMDb)</label><input id="ok" value="${esc(S.omdbKey)}">
    <h3 style="margin-top:26px">☁️ المزامنة مع الآيفون</h3>
    ${store.get('syncCode', null) ? `<div style="color:#aaa;margin-top:8px">كود المزامنة (حطّه بالآيفون):</div>
      <div style="display:flex;gap:8px;margin-top:6px"><input id="scode" readonly value="${esc(store.get('syncCode'))}" style="font-family:monospace;letter-spacing:1px"><button class="btn more" id="scopy" style="font-size:14px">نسخ</button></div>
      <div style="color:#777;font-size:13px;margin-top:6px">آخر مزامنة: ${store.get('syncAt', 0) ? new Date(store.get('syncAt')).toLocaleString('en-GB') : '—'}</div>
      <div class="btns"><button class="btn red" id="snow" style="font-size:15px">مزامنة الآن</button><button class="btn more" id="soff" style="font-size:15px">إيقاف المزامنة</button></div>`
    : `<div style="color:#aaa;margin-top:8px">بتزامن قائمتي، والتوب، والتقييمات، ووين وقفت، والمفضلة بين الكمبيوتر والآيفون. البروفايلات بتنربط بالاسم.</div>
      <div class="btns"><button class="btn red" id="snew" style="font-size:15px">إنشاء كود جديد</button></div>
      <label>أو عندك كود من الآيفون؟</label><div style="display:flex;gap:8px"><input id="sin" placeholder="الصق الكود هون"><button class="btn more" id="slink" style="font-size:14px">ربط</button></div>`}
    <div class="btns" style="margin-top:28px"><button class="btn red" id="sv">حفظ</button><button class="btn more" onclick="closeModal()">إغلاق</button>
      <button class="btn more" id="rm" style="margin-right:auto">حذف هالسيرفر</button></div></div>`;
  $('#sv').onclick = () => { S.tmdbKey = $('#tk').value.trim(); S.omdbKey = $('#ok').value.trim(); store.set('tmdbKey', S.tmdbKey); store.set('omdbKey', S.omdbKey); toast('تم الحفظ'); closeModal(); };
  const on = (id, f) => { const el = $('#' + id); if (el) el.onclick = f; };
  on('snew', () => { store.set('syncCode', newSyncCode()); syncNow(); openSettings(); });
  on('slink', () => { const c = $('#sin').value.trim().toUpperCase().replace(/\s+/g, ''); if (c.length < 24) return toast('الكود قصير، تأكد منه'); store.set('syncCode', c); S.profiles.forEach((pp) => store.set('syncLast_' + pp.id, {})); syncNow(); openSettings(); });
  on('scopy', () => { navigator.clipboard.writeText(store.get('syncCode')); toast('انسخ الكود ✓'); });
  on('snow', () => syncNow());
  on('soff', () => { if (confirm('توقف المزامنة على هالجهاز؟ بياناتك بتضل هون.')) { store.set('syncCode', null); openSettings(); } });
  $('#rm').onclick = () => { if (!confirm('أكيد بدك تحذف هالسيرفر؟')) return; S.accounts = S.accounts.filter((z) => z.id !== a.id); store.set('accounts', S.accounts); S.accId = (S.accounts[0] || {}).id || null; store.set('accId', S.accId); closeModal(); start(); };
}

// ═════════ التنقّل ═════════
function go(page) {
  S.page = page; window.onscroll = null; scrollTo(0, 0); closeModal();
  const m = $('.menu'); m && m.remove();
  refreshPage();
}
function refreshPage() {
  if (!S.d) return;
  const y = scrollY;
  ({ home: renderHome, movie: () => renderCatalog('movie'), series: () => renderCatalog('series'), live: renderLive, matches: renderMatches, new: renderNew, mylist: renderMyList, search: renderSearch })[S.page]();
  if (S.page !== 'search') scrollTo(0, y);
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'f') { e.preventDefault(); go('search'); }
});

function start() {
  if (!S.accounts.length || !acc()) { if (S.accounts.length) { S.accId = S.accounts[0].id; return start(); } return renderLogin(); }
  renderProfiles();
}
start();
