// ═════════ أزرار المشغّل (فوق mpv) — نفس فكرة مشغّل الآيفون ═════════
const $ = (s) => document.querySelector(s);
const P = window.iptvPlayer || { ready() {}, cmd() {}, close() {}, action() {}, fullscreen() {}, onState() {}, onInfo() {} };
let S = { t: 0, d: 0, pause: false, vol: 100, mute: false, speed: 1, tracks: [], w: 0, h: 0, fps: 0 };
let info = {};
let dragging = false;
let skipFrom = null, skipped = false, ncHidden = false, ncTimer = null, sleepAt = null, sleepEnd = false, ended = false;
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const isLive = () => info.kind === 'live' || !(S.d > 0);

// ───── إظهار/إخفاء الأزرار ─────
let idleT = null;
function wake() {
  $('#root').classList.add('show'); document.body.classList.remove('idle');
  clearTimeout(idleT);
  idleT = setTimeout(() => { if (S.pause || dragging || !$('#panel').classList.contains('hidden')) return; $('#root').classList.remove('show'); document.body.classList.add('idle'); }, 3000);
}
document.addEventListener('mousemove', wake);
function osd(t) { const o = $('#osd'); o.textContent = t; o.classList.remove('hidden'); clearTimeout(osd.t); osd.t = setTimeout(() => o.classList.add('hidden'), 900); }

// ───── الأوامر ─────
const togglePause = () => { P.cmd(['cycle', 'pause']); wake(); };
const seekRel = (s) => { if (isLive()) return; P.cmd(['seek', s, 'relative', 'exact']); osd((s > 0 ? '⏩ +' : '⏪ ') + s + 'ث'); wake(); };
const seekAbs = (t) => { P.cmd(['seek', t, 'absolute', 'exact']); };
const setVol = (v) => { v = Math.max(0, Math.min(130, Math.round(v))); P.cmd(['set_property', 'volume', v]); if (S.mute) P.cmd(['set_property', 'mute', false]); osd('🔊 ' + v + '%'); };
const close = () => { P.close(); };
const next = () => { if (info.next) { ended = false; P.action({ act: 'next' }); } };

$('#back').onclick = close;
$('#pp').onclick = togglePause;
$('#rw').onclick = () => seekRel(-10);
$('#ff').onclick = () => seekRel(10);
$('#fsBtn').onclick = () => P.fullscreen();
$('#volBtn').onclick = () => P.cmd(['cycle', 'mute']);
$('#vol').oninput = (e) => setVol(+e.target.value);
$('#nextBtn').onclick = next;
$('#retry').onclick = () => { $('#err').classList.add('hidden'); P.action({ act: 'retry' }); };
$('#skip').onclick = () => { seekRel(85); skipped = true; $('#skip').classList.add('hidden'); };
$('#ncPlay').onclick = next;
$('#ncHide').onclick = () => { ncHidden = true; $('#nextcard').classList.add('hidden'); clearInterval(ncTimer); ncTimer = null; };

// نقرة = إيقاف/تشغيل، نقرتين = ملء الشاشة
let clickT = null;
$('#root').addEventListener('click', (e) => {
  if (e.target !== $('#root') && !e.target.classList.contains('shade')) return;
  if (!$('#panel').classList.contains('hidden')) { $('#panel').classList.add('hidden'); return; }
  if (clickT) { clearTimeout(clickT); clickT = null; P.fullscreen(); return; }
  clickT = setTimeout(() => { clickT = null; togglePause(); }, 250);
});
document.addEventListener('wheel', (e) => { if (!$('#panel').classList.contains('hidden')) return; setVol(S.vol + (e.deltaY < 0 ? 5 : -5)); wake(); });

// ───── شريط التقديم ─────
const seekEl = $('#seek');
const fracAt = (x) => { const r = seekEl.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)); };
seekEl.addEventListener('mousemove', (e) => { if (!S.d) return; const f = fracAt(e.clientX); const tip = $('#tip'); tip.classList.remove('hidden'); tip.style.left = f * 100 + '%'; tip.textContent = fmt(f * S.d); });
seekEl.addEventListener('mouseleave', () => !dragging && $('#tip').classList.add('hidden'));
seekEl.addEventListener('mousedown', (e) => {
  if (!S.d) return; dragging = true; seekEl.classList.add('drag');
  const mv = (ev) => { const f = fracAt(ev.clientX); paintBar(f); $('#tip').classList.remove('hidden'); $('#tip').style.left = f * 100 + '%'; $('#tip').textContent = fmt(f * S.d); };
  const up = (ev) => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); dragging = false; seekEl.classList.remove('drag'); $('#tip').classList.add('hidden'); seekAbs(fracAt(ev.clientX) * S.d); };
  mv(e); document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
});
function paintBar(f) { $('#fill').style.width = f * 100 + '%'; $('#knob').style.left = f * 100 + '%'; }

// ───── الكيبورد ─────
document.addEventListener('keydown', (e) => {
  wake();
  const k = e.key;
  if (k === ' ' || k === 'k' || k === 'K') { e.preventDefault(); togglePause(); }
  else if (k === 'ArrowRight') seekRel(e.shiftKey ? 30 : 10);
  else if (k === 'ArrowLeft') seekRel(e.shiftKey ? -30 : -10);
  else if (k === 'ArrowUp') setVol(S.vol + 5);
  else if (k === 'ArrowDown') setVol(S.vol - 5);
  else if (k === 'f' || k === 'F' || k === 'F11') P.fullscreen();
  else if (k === 'm' || k === 'M') P.cmd(['cycle', 'mute']);
  else if (k === 'n' || k === 'N') next();
  else if (k === 's' || k === 'S') { if (!$('#skip').classList.contains('hidden')) $('#skip').click(); }
  else if (k === 'Escape') { if (!$('#panel').classList.contains('hidden')) $('#panel').classList.add('hidden'); else close(); }
  else if (k === '[' ) setSpeed(Math.max(0.5, S.speed - 0.25));
  else if (k === ']') setSpeed(Math.min(2, S.speed + 0.25));
});

// ───── القوائم الجانبية ─────
function panel(html) { const p = $('#panel'); p.innerHTML = html; p.classList.remove('hidden'); wake(); p.querySelectorAll('[data-x]').forEach((b) => b.onclick = () => p.classList.add('hidden')); return p; }
const closeX = '<button data-x style="font-size:22px">✕</button>';
function setSpeed(v) { P.cmd(['set_property', 'speed', v]); osd('السرعة ' + v + 'x'); }
$('#speedBtn').onclick = () => {
  const p = panel(`<h3>سرعة التشغيل ${closeX}</h3>${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((v) => `<div class="opt ${Math.abs(S.speed - v) < 0.01 ? 'on' : ''}" data-v="${v}">${v === 1 ? 'عادي' : v + 'x'}</div>`).join('')}`);
  p.querySelectorAll('.opt').forEach((o) => o.onclick = () => { setSpeed(+o.dataset.v); p.classList.add('hidden'); });
};
const langName = (l) => ({ ar: 'العربية', ara: 'العربية', en: 'English', eng: 'English', fr: 'Français', fre: 'Français', fra: 'Français', tr: 'Türkçe', tur: 'Türkçe', es: 'Español', spa: 'Español', de: 'Deutsch', ger: 'Deutsch' }[l] || (l ? l.toUpperCase() : ''));
const trackName = (t, i) => [t.title, langName(t.lang)].filter(Boolean).join(' · ') || ('#' + (i + 1));
function drawCC() {
  const aud = S.tracks.filter((t) => t.type === 'audio'), sub = S.tracks.filter((t) => t.type === 'sub');
  const subOn = sub.some((t) => t.sel);
  const p = panel(`<h3>الصوت والترجمة ${closeX}</h3>
    <h4>🔈 الصوت</h4>${aud.map((t, i) => `<div class="opt ${t.sel ? 'on' : ''}" data-a="${t.id}">${esc(trackName(t, i))}</div>`).join('') || '<div class="opt">لا يوجد</div>'}
    <h4>💬 الترجمة</h4><div class="opt ${subOn ? '' : 'on'}" data-s="no">بدون ترجمة</div>${sub.map((t, i) => `<div class="opt ${t.sel ? 'on' : ''}" data-s="${t.id}">${esc(trackName(t, i))}</div>`).join('')}
    <h4>حجم الترجمة</h4><div class="row2"><button data-z="-0.1">−</button><span>${Math.round((S.subScale || 1) * 100)}%</span><button data-z="0.1">+</button></div>
    <h4>توقيت الترجمة</h4><div class="row2"><button data-dl="-0.25">−</button><span class="ltr">${(S.subDelay || 0).toFixed(2)}s</span><button data-dl="0.25">+</button></div>`);
  p.querySelectorAll('[data-a]').forEach((o) => o.onclick = () => { P.cmd(['set_property', 'aid', +o.dataset.a]); setTimeout(drawCC, 250); });
  p.querySelectorAll('[data-s]').forEach((o) => o.onclick = () => { P.cmd(['set_property', 'sid', o.dataset.s === 'no' ? 'no' : +o.dataset.s]); setTimeout(drawCC, 250); });
  p.querySelectorAll('[data-z]').forEach((o) => o.onclick = () => { P.cmd(['add', 'sub-scale', +o.dataset.z]); setTimeout(drawCC, 200); });
  p.querySelectorAll('[data-dl]').forEach((o) => o.onclick = () => { P.cmd(['add', 'sub-delay', +o.dataset.dl]); setTimeout(drawCC, 200); });
}
$('#ccBtn').onclick = drawCC;
$('#sleepBtn').onclick = () => {
  const left = sleepAt ? Math.max(0, Math.round((sleepAt - Date.now()) / 60000)) : null;
  const p = panel(`<h3>مؤقت النوم ${closeX}</h3>
    ${left != null ? `<div style="color:#aaa;margin-bottom:10px">باقي ${left} دقيقة</div>` : sleepEnd ? '<div style="color:#aaa;margin-bottom:10px">رح يوقف بآخر الحلقة</div>' : ''}
    ${[[0, 'إيقاف المؤقت'], [15, '15 دقيقة'], [30, '30 دقيقة'], [45, '45 دقيقة'], [60, 'ساعة'], [-1, 'آخر الحلقة']].map(([v, l]) => `<div class="opt" data-v="${v}">${l}</div>`).join('')}`);
  p.querySelectorAll('.opt').forEach((o) => o.onclick = () => {
    const v = +o.dataset.v; sleepAt = v > 0 ? Date.now() + v * 60000 : null; sleepEnd = v === -1;
    $('#sleepBtn').classList.toggle('on', v !== 0); osd(v === 0 ? 'انلغى المؤقت' : '🌙 ' + o.textContent); p.classList.add('hidden');
  });
};
setInterval(() => { if (sleepAt && Date.now() >= sleepAt) { sleepAt = null; P.cmd(['set_property', 'pause', true]); $('#sleepBtn').classList.remove('on'); osd('🌙 انتهى مؤقت النوم'); } }, 5000);
const ASP = [['no', 'الأصلي'], ['fill', 'ملء الشاشة'], ['16:9', '16:9'], ['4:3', '4:3']];
let aspI = 0;
$('#aspBtn').onclick = () => {
  aspI = (aspI + 1) % ASP.length; const [k, l] = ASP[aspI];
  if (k === 'fill') { P.cmd(['set_property', 'panscan', 1.0]); P.cmd(['set_property', 'video-aspect-override', 'no']); }
  else { P.cmd(['set_property', 'panscan', 0]); P.cmd(['set_property', 'video-aspect-override', k === 'no' ? 'no' : k]); }
  osd('⤢ ' + l);
};
$('#epsBtn').onclick = () => {
  const eps = info.episodes || [];
  const seasons = [...new Set(eps.map((e) => e.season))];
  let cur = (eps[info.idx] || {}).season || seasons[0];
  const draw = () => {
    const p = panel(`<h3>الحلقات ${closeX}</h3>
      ${seasons.length > 1 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${seasons.map((s) => `<button class="tb ${s === cur ? 'on' : ''}" data-se="${s}">الموسم ${s}</button>`).join('')}</div>` : ''}
      ${eps.map((e, i) => e.season !== cur ? '' : `<div class="ep ${i === info.idx ? 'on' : ''}" data-i="${i}"><div class="th" style="background-image:url('${esc(e.thumb || '')}')">${e.prog ? `<i style="width:${Math.min(100, e.prog * 100)}%"></i>` : ''}</div>
        <div class="tx"><span class="ltr">${esc(e.label)}</span><small class="ltr">${esc(e.title || '')}</small></div></div>`).join('')}`);
    p.querySelectorAll('[data-se]').forEach((b) => b.onclick = () => { cur = b.dataset.se; draw(); });
    p.querySelectorAll('.ep').forEach((el) => el.onclick = () => { p.classList.add('hidden'); ended = false; P.action({ act: 'play', idx: +el.dataset.i }); });
    const on = p.querySelector('.ep.on'); on && on.scrollIntoView({ block: 'center' });
  };
  draw();
};

// ───── التحديث من mpv ─────
function quality() {
  const h = S.h, w = S.w; if (!h) return '';
  return w >= 3200 || h >= 2000 ? '4K' : h >= 1000 ? '1080p' : h >= 700 ? '720p' : h >= 470 ? '480p' : 'SD';
}
function render() {
  $('#pp').textContent = S.pause ? '▶' : '❚❚';
  const live = isLive();
  $('#seekrow').style.visibility = live ? 'hidden' : 'visible';
  $('#rw').style.visibility = $('#ff').style.visibility = live ? 'hidden' : 'visible';
  $('#liveTag').classList.toggle('hidden', !(info.kind === 'live'));
  if (!dragging && S.d) paintBar(S.t / S.d);
  $('#cur').textContent = fmt(S.t); $('#rem').textContent = '-' + fmt(S.d - S.t);
  $('#buf').style.width = S.d ? Math.min(100, ((S.t + (S.cacheSec || 0)) / S.d) * 100) + '%' : '0';
  $('#vol').value = S.mute ? 0 : S.vol;
  $('#volBtn').textContent = S.mute || S.vol === 0 ? '🔇' : S.vol < 50 ? '🔉' : '🔊';
  $('#speedBtn').textContent = (S.speed || 1) + 'x';
  $('#speedBtn').classList.toggle('on', Math.abs((S.speed || 1) - 1) > 0.01);
  $('#spin').classList.toggle('hidden', !(S.buffering || (!S.d && !S.t && !S.error && info.kind !== 'live' && !S.loaded)));
  const q = quality();
  $('#badges').innerHTML = (q ? `<span class="${q === '4K' ? 'q4k' : ''}">${q}</span>` : '') + (S.fps ? `<span>${Math.round(S.fps)}fps</span>` : '') + ((S.tracks || []).some((t) => t.type === 'sub') ? '<span>CC</span>' : '');
  // تخطّي المقدمة: ١٠ ثواني بس أول الحلقة
  if (info.kind === 'ep' && S.d > 0 && !skipped) {
    if (S.t > 3 && S.t < 240 && skipFrom == null) skipFrom = S.t;
    const show = skipFrom != null && skipFrom < 120 && S.t - skipFrom < 10 && S.t < 240;
    $('#skip').classList.toggle('hidden', !show);
    if (skipFrom != null && S.t - skipFrom >= 10) skipped = true;
  } else $('#skip').classList.add('hidden');
  // كرت الحلقة التالية آخر ٤٠ ثانية
  const showNc = info.next && S.d > 300 && S.d - S.t < 40 && S.d - S.t > 0 && !ncHidden;
  $('#nextcard').classList.toggle('hidden', !showNc);
  if (showNc) { $('#ncName').textContent = info.next.label; $('#ncCount').textContent = '(' + Math.ceil(S.d - S.t) + ')'; }
  $('#skip').style.bottom = showNc ? '260px' : '130px';
}
P.onState((m) => {
  if (m.error) { $('#err').classList.remove('hidden'); $('#spin').classList.add('hidden'); }
  if (m.loaded) { $('#err').classList.add('hidden'); S.loaded = true; }
  Object.assign(S, m);
  if (m.t != null && m.d && m.d - m.t < 1 && info.next && !ended && !sleepEnd) { ended = true; }
  if (sleepEnd && m.t != null && m.d && m.d - m.t < 2) { sleepEnd = false; $('#sleepBtn').classList.remove('on'); P.cmd(['set_property', 'pause', true]); }
  render();
});
P.onInfo((m) => {
  if (!m) return;
  info = m; skipFrom = null; skipped = false; ncHidden = false; ended = false; S.loaded = false;
  $('#title').textContent = m.title || '';
  $('#sub').textContent = m.subtitle || '';
  $('#epsBtn').classList.toggle('hidden', !(m.episodes && m.episodes.length));
  $('#nextBtn').classList.toggle('hidden', !m.next);
  $('#err').classList.add('hidden');
  render(); wake();
});
P.ready();
wake();
