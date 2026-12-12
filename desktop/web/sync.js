// ═════════ المزامنة مع الآيفون عن طريق Firebase (Firestore REST) ═════════
// نفس الخوارزمية موجودة بتطبيق الآيفون. البيانات بصيغة مشتركة:
// { list:{'movie:ID':{s,at}}, prog:{'movie:ID'|'ep:ID':{pos,dur,at,...}}, rate:{'movie:ID':{v,at}}, eprate:{SID:{eps,counts,name,img,at}}, top:{key:{ids,at}}, live:{ids,at} }
const FB_KEY = 'AIzaSyAVi-y75snUp4wvnjP2sj1xqM_K_OvUQBM';
const FB_PROJECT = 'iptv-sync-6560f';
const fbUrl = (code) => `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/sync/${encodeURIComponent(code)}?key=${FB_KEY}`;
async function fbGet(code) {
  const r = await fetch(fbUrl(code));
  if (r.status === 404) return {};
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  try { return JSON.parse(((j.fields || {}).data || {}).stringValue || '{}'); } catch (e) { return {}; }
}
async function fbPut(code, obj) {
  const r = await fetch(fbUrl(code), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(obj) }, at: { integerValue: String(Date.now()) } } }) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
}
const newSyncCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 28; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const pkey = (name) => String(name || 'p').trim().toLowerCase();

// دمج: لكل عنصر الأحدث بيربح، والحذف بينحفظ كـ {del:1}
function syncMerge(local, remote, last) {
  local = local || {}; remote = remote || {}; last = last || {};
  const now = Date.now(); const out = {};
  for (const sec of ['list', 'prog', 'rate', 'eprate']) {
    const L = local[sec] || {}, R = remote[sec] || {}, Z = last[sec] || {}; const o = {};
    new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(Z)]).forEach((k) => {
      let l = L[k]; const r = R[k], z = Z[k];
      if (!l && z && !z.del) l = { del: 1, at: now }; // انحذف هون من آخر مزامنة
      else if (!l && z && z.del) l = z;
      const pick = !l ? r : !r ? l : ((l.at || 0) >= (r.at || 0) ? l : r);
      if (pick && !(pick.del && now - (pick.at || 0) > 60 * 864e5)) o[k] = pick;
    });
    out[sec] = o;
  }
  const lw = (lv, rv, zv) => { // قوائم كاملة (التوب والمفضلة)
    const changed = JSON.stringify(lv || []) !== JSON.stringify((zv && zv.ids) || []);
    const l = { ids: lv || [], at: changed ? now : ((zv && zv.at) || 0) };
    return !rv ? l : (l.at >= (rv.at || 0) ? l : rv);
  };
  out.top = {};
  const tk = new Set([...Object.keys(local.top || {}), ...Object.keys(remote.top || {})]);
  tk.forEach((k) => { out.top[k] = lw((local.top || {})[k], (remote.top || {})[k], (last.top || {})[k]); });
  out.live = lw(local.live, remote.live, last.live);
  return out;
}
const live_ = (m) => Object.fromEntries(Object.entries(m || {}).filter(([, v]) => v && !v.del));

// ───── تحويل بيانات الكمبيوتر للصيغة المشتركة وبالعكس ─────
function deskToShared() {
  const out = { list: {}, prog: {}, rate: {}, eprate: {}, top: {}, live: P('liveFav', []) };
  Object.values(myList()).forEach((v) => { out.list[v.kind + ':' + v.id] = { s: v.s || 'later', at: v.at || 0 }; });
  Object.entries(progs()).forEach(([k, v]) => {
    if (v.kind === 'movie') { const x = findItem('movie', v.id); out.prog['movie:' + v.id] = { pos: v.pos, dur: v.dur, at: v.at, ext: v.ext || (x && x.container_extension) || '', title: x ? x.title : '', img: x ? x.img : '' }; }
    else if (v.kind === 'ep') { const x = findItem('series', v.series); out.prog['ep:' + k.slice(2)] = { pos: v.pos, dur: v.dur, at: v.at, sid: String(v.series), season: v.season, ep: v.ep, ext: v.ext || '', title: x ? x.title : '', img: v.img || (x ? x.img : '') }; }
  });
  Object.entries(myRates()).forEach(([k, v]) => { const m = k.match(/^(movie|series)(.+)$/); if (!m) return; const o = typeof v === 'number' ? { v, at: 0 } : v; if (o && o.v != null) out.rate[m[1] + ':' + m[2]] = o; });
  Object.entries(epRates()).forEach(([sid, v]) => { out.eprate[sid] = { eps: v.eps, counts: v.counts || {}, name: v.name, img: v.img, at: v.at || 0 }; });
  out.top = tops();
  return out;
}
function deskFromShared(sh) {
  syncApplying = true;
  const l = {}; Object.entries(live_(sh.list)).forEach(([k, v]) => { const [kind, id] = k.split(':'); l[kind + id] = { kind, id, at: v.at, s: v.s }; }); setP('list', l);
  const p = {}; Object.entries(live_(sh.prog)).forEach(([k, v]) => {
    const [kind, id] = k.split(':');
    if (kind === 'movie') p['movie' + id] = { pos: v.pos, dur: v.dur, done: v.dur - v.pos < 60, kind: 'movie', id, at: v.at, ext: v.ext };
    else if (v.sid) p['ep' + id] = { pos: v.pos, dur: v.dur, done: v.dur - v.pos < 60, kind: 'ep', series: v.sid, season: v.season, ep: v.ep, at: v.at, ext: v.ext, img: v.img };
  }); setP('prog', p);
  const r = {}; Object.entries(live_(sh.rate)).forEach(([k, v]) => { const [kind, id] = k.split(':'); r[kind + id] = { v: v.v, at: v.at }; }); setP('myrate', r);
  setP('eprate', live_(sh.eprate));
  const t = {}; Object.entries(sh.top || {}).forEach(([k, v]) => { t[k] = v.ids || []; }); setP('tops', t);
  setP('liveFav', (sh.live && sh.live.ids) || []);
  syncApplying = false;
}

let syncBusy = false, syncTimer = null;
async function syncNow(quiet) {
  const code = store.get('syncCode', null);
  if (!code || !S.pid || !S.d || syncBusy) return;
  syncBusy = true;
  try {
    const prof = S.profiles.find((x) => x.id === S.pid) || {};
    const pk = pkey(prof.name);
    const doc = await fbGet(code);
    const remote = ((doc.profiles || {})[pk]) || {};
    const last = P('syncLast', {});
    const merged = syncMerge(deskToShared(), remote, last);
    deskFromShared(merged);
    setP('syncLast', merged);
    if (JSON.stringify(merged) !== JSON.stringify(remote)) {
      doc.profiles = { ...(doc.profiles || {}), [pk]: merged };
      await fbPut(code, doc);
    }
    store.set('syncAt', Date.now());
    if (!quiet) toast('☁️ تمت المزامنة');
    if (!modal.innerHTML) refreshPage();
  } catch (e) { if (!quiet) toast('تعذّرت المزامنة: ' + (e.message || e)); }
  syncBusy = false;
}
// بعد أي تعديل: مزامنة بعد ٤ ثواني
function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(true), 4000); }
setInterval(() => syncNow(true), 5 * 60e3);
window.addEventListener('focus', () => syncNow(true));
