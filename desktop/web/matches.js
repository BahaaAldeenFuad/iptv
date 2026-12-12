// ═════════ المباريات (نفس مصدر الآيفون: ESPN) ═════════
const LEAGUES = [
  ['uefa.champions', 'دوري أبطال أوروبا'], ['eng.1', 'الدوري الإنجليزي'], ['esp.1', 'الدوري الإسباني'], ['ita.1', 'الدوري الإيطالي'], ['ksa.kings_cup', 'كأس الملك'], ['uefa.super_cup', 'السوبر الأوروبي'],
  ['ger.1', 'الدوري الألماني'], ['fra.1', 'الدوري الفرنسي'], ['ksa.1', 'الدوري السعودي'], ['uefa.europa', 'الدوري الأوروبي'],
  ['uefa.europa.conf', 'دوري المؤتمر الأوروبي'], ['afc.champions', 'دوري أبطال آسيا'], ['caf.champions', 'دوري أبطال أفريقيا'],
  ['eng.fa', 'كأس الاتحاد الإنجليزي'], ['eng.league_cup', 'كأس الرابطة الإنجليزية'], ['esp.copa_del_rey', 'كأس ملك إسبانيا'],
  ['ita.coppa_italia', 'كأس إيطاليا'], ['ger.dfb_pokal', 'كأس ألمانيا'], ['fifa.world', 'كأس العالم'], ['uefa.nations', 'دوري الأمم الأوروبية'],
  ['fifa.worldq.afc', 'تصفيات آسيا'], ['fifa.worldq.caf', 'تصفيات أفريقيا'], ['fifa.worldq.uefa', 'تصفيات أوروبا'],
  ['afc.asian.cup', 'كأس آسيا'], ['caf.nations', 'كأس أمم أفريقيا'], ['fifa.cwc', 'كأس العالم للأندية'], ['usa.1', 'الدوري الأمريكي'],
  ['por.1', 'الدوري البرتغالي'], ['ned.1', 'الدوري الهولندي'], ['tur.1', 'الدوري التركي'], ['eng.2', 'التشامبيونشيب'],
];
// أسماء عربية لأشهر الأندية والمنتخبات، عشان نلاقي المباراة بدليل القنوات العربي
const AR_TEAMS = {
  'real madrid': 'ريال مدريد', barcelona: 'برشلونة', 'atletico madrid': 'أتلتيكو مدريد', sevilla: 'إشبيلية', valencia: 'فالنسيا', 'real betis': 'ريال بيتيس', villarreal: 'فياريال', 'athletic club': 'أتلتيك بلباو', 'real sociedad': 'ريال سوسيداد',
  'manchester city': 'مانشستر سيتي', 'manchester united': 'مانشستر يونايتد', liverpool: 'ليفربول', arsenal: 'آرسنال', chelsea: 'تشيلسي', 'tottenham hotspur': 'توتنهام', 'newcastle united': 'نيوكاسل', 'aston villa': 'أستون فيلا', 'west ham united': 'وست هام', everton: 'إيفرتون',
  'bayern munich': 'بايرن ميونخ', 'borussia dortmund': 'بوروسيا دورتموند', 'bayer leverkusen': 'باير ليفركوزن', 'rb leipzig': 'لايبزيغ',
  juventus: 'يوفنتوس', 'ac milan': 'ميلان', internazionale: 'إنتر', 'inter milan': 'إنتر', napoli: 'نابولي', 'as roma': 'روما', lazio: 'لاتسيو', atalanta: 'أتالانتا',
  'paris saint-germain': 'باريس سان جيرمان', marseille: 'مارسيليا', lyon: 'ليون', monaco: 'موناكو',
  'al hilal': 'الهلال', 'al nassr': 'النصر', 'al ittihad': 'الاتحاد', 'al ahli': 'الأهلي', 'al shabab': 'الشباب', 'al ettifaq': 'الاتفاق', 'al taawoun': 'التعاون', 'al qadsiah': 'القادسية',
  'al ahly': 'الأهلي', zamalek: 'الزمالك', pyramids: 'بيراميدز', 'wydad casablanca': 'الوداد', 'raja casablanca': 'الرجاء', 'esperance': 'الترجي', 'al sadd': 'السد', 'al ain': 'العين',
  'saudi arabia': 'السعودية', egypt: 'مصر', morocco: 'المغرب', jordan: 'الأردن', qatar: 'قطر', 'united arab emirates': 'الإمارات', iraq: 'العراق', algeria: 'الجزائر', tunisia: 'تونس', syria: 'سوريا', palestine: 'فلسطين', lebanon: 'لبنان', oman: 'عمان', kuwait: 'الكويت', bahrain: 'البحرين',
  brazil: 'البرازيل', argentina: 'الأرجنتين', france: 'فرنسا', germany: 'ألمانيا', spain: 'إسبانيا', england: 'إنجلترا', portugal: 'البرتغال', italy: 'إيطاليا', netherlands: 'هولندا', belgium: 'بلجيكا', croatia: 'كرواتيا',
};
// القناة الناقلة بالمنطقة العربية حسب البطولة (حقوق البث الرسمية)
const BEIN = { name: 'beIN SPORTS', re: /bein/i };
const MENA_TV = {
  'eng.1': BEIN, 'esp.1': BEIN, 'fra.1': BEIN, 'tur.1': BEIN,
  'uefa.champions': BEIN, 'uefa.europa': BEIN, 'uefa.europa.conf': BEIN, 'uefa.super_cup': BEIN,
  'ksa.1': { name: 'ثمانية', re: /thmanyah|ثمانية|ثمانيه|thmanya/i }, 'ksa.kings_cup': { name: 'ثمانية', re: /thmanyah|ثمانية|ثمانيه|thmanya/i },
};
const arTeam = (n = '') => AR_TEAMS[n.toLowerCase()] || '';
const tnorm = (x = '') => x.toLowerCase().replace(/^(al|fc|cf|ac|as|ss|sc)\s+|\s+(fc|cf|sc)$/g, '').trim();
const pad2 = (n) => String(n).padStart(2, '0');
const espnDay = (off) => { const dt = new Date(Date.now() + off * 86400000); return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}`; };
const hm = (ts) => { const d = new Date(ts * 1000); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
let mState = { day: 0, games: null, open: null, timer: null, loadedDay: null };
async function loadGames() {
  const day = mState.day;
  const rs = await Promise.all(LEAGUES.map(([slug, ar]) => fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${espnDay(day)}`).then((r) => r.json()).then((j) => ({ slug, ar, j })).catch(() => null)));
  const out = [];
  rs.filter(Boolean).forEach(({ slug, ar, j }) => {
    const lg = j && j.leagues && j.leagues[0]; const logo = lg && lg.logos && lg.logos[0] && lg.logos[0].href;
    ((j && j.events) || []).forEach((ev) => {
      const c = (ev.competitions || [])[0] || {};
      const tm = (side) => { const x = (c.competitors || []).find((z) => z.homeAway === side) || {}; const t = x.team || {}; return { name: t.displayName || '', short: t.shortDisplayName || '', logo: t.logo, score: x.score, winner: x.winner }; };
      const stt = (ev.status && ev.status.type) || {};
      out.push({ id: ev.id, slug, league: ar, leagueLogo: logo, date: new Date(ev.date).getTime() / 1000, home: tm('home'), away: tm('away'), state: stt.state, detail: stt.shortDetail || stt.detail || '', clock: ev.status && ev.status.displayClock, venue: c.venue && c.venue.fullName, tv: [...new Set((c.broadcasts || []).flatMap((b) => b.names || []))] });
    });
  });
  if (day !== mState.day) return;
  mState.games = out.sort((a, b) => a.date - b.date); mState.loadedDay = day;
  if (S.page === 'matches') drawMatches();
}
function renderMatches() {
  app.innerHTML = `${navHtml()}<div class="page"><div class="pagehead"><h1>⚽ المباريات</h1><div class="chips">${[[-1, 'أمس'], [0, 'اليوم'], [1, 'بكرا'], [2, 'بعد بكرا']].map(([k, l]) => `<button class="chip ${mState.day === k ? 'on' : ''}" data-day="${k}">${l}</button>`).join('')}</div><div style="flex:1"></div><span id="mlive" style="color:#e50914;font-weight:800"></span></div><div id="mbody"></div></div>`;
  bindNav();
  app.querySelectorAll('[data-day]').forEach((b) => b.onclick = () => { mState.day = +b.dataset.day; mState.games = null; mState.open = null; renderMatches(); });
  if (mState.loadedDay !== mState.day) mState.games = null;
  drawMatches();
  loadGames();
  clearInterval(mState.timer);
  mState.timer = setInterval(() => { if (S.page !== 'matches') return clearInterval(mState.timer); if (document.hasFocus()) loadGames(); }, 45000);
}
function netChans(slug) {
  const b = MENA_TV[slug]; if (!b) return [];
  return S.d.live.filter((c) => b.re.test(c.raw) && !/news|أخبار|xtra|max/i.test(c.raw)).sort((a, z) => z.ar - a.ar).slice(0, 20);
}
function drawMatches() {
  const box = $('#mbody'); if (!box) return;
  const gs = mState.games;
  if (!gs) { box.innerHTML = '<div class="loading" style="min-height:300px"><div class="spin"></div></div>'; return; }
  if (!gs.length) { box.innerHTML = '<div class="empty">ما في مباريات بهاليوم بالبطولات المتابعة</div>'; return; }
  const live = gs.filter((g) => g.state === 'in').length;
  $('#mlive').textContent = live ? `🔴 ${live} مباشر الآن` : '';
  const groups = []; gs.forEach((g) => { let gr = groups.find((x) => x.slug === g.slug); if (!gr) { gr = { slug: g.slug, league: g.league, logo: g.leagueLogo, games: [] }; groups.push(gr); } gr.games.push(g); });
  groups.sort((a, b) => b.games.some((g) => g.state === 'in') - a.games.some((g) => g.state === 'in'));
  const team = (t, side) => `<div class="mt ${side}">${t.logo ? `<img src="${esc(t.logo)}">` : '<span class="nol"></span>'}<div><b>${esc(arTeam(t.name) || t.short || t.name)}</b>${arTeam(t.name) ? `<small class="ltr">${esc(t.short || t.name)}</small>` : ''}</div></div>`;
  box.innerHTML = `<div class="mgroups">${groups.map((gr) => `<div class="mgroup"><div class="mlg">${gr.logo ? `<img src="${esc(gr.logo)}">` : ''}<b>${esc(gr.league)}</b>${MENA_TV[gr.slug] ? `<span class="mnet">📺 ${esc(MENA_TV[gr.slug].name)}</span>` : ''}</div>
    ${gr.games.map((g) => { const isOpen = mState.open === g.id; const chans = isOpen ? netChans(g.slug) : [];
      return `<div class="mrow ${g.state === 'in' ? 'mlv' : ''}" data-g="${g.id}">${team(g.home, 'h')}<div class="msc">${g.state === 'pre' ? `<b>${hm(g.date)}</b>` : `<b class="ltr">${esc(g.home.score)} - ${esc(g.away.score)}</b><small style="color:${g.state === 'in' ? '#e50914' : '#888'}">${g.state === 'in' ? '🔴 ' + esc(g.clock || g.detail) : 'انتهت'}</small>`}</div>${team(g.away, 'a')}</div>
      ${isOpen ? `<div class="mdet">${g.venue ? `<div>🏟️ ${esc(g.venue)}</div>` : ''}${MENA_TV[g.slug] ? `<div>📺 الناقل بالمنطقة: <b>${esc(MENA_TV[g.slug].name)}</b></div>` : '<div style="color:#888">الناقل بالمنطقة مش معروف لهالبطولة</div>'}${g.tv.length ? `<div style="color:#888">قنوات عالمية: <span class="ltr">${esc(g.tv.join(', '))}</span></div>` : ''}
        ${chans.length ? `<div class="mchs">${chans.map((c) => `<button class="mch" data-ch="${c.id}">${c.img ? `<img src="${esc(c.img)}">` : '📺'}<span class="ltr">${esc(c.title)}</span></button>`).join('')}</div>` : ''}</div>` : ''}`; }).join('')}</div>`).join('')}</div>`;
  box.querySelectorAll('[data-g]').forEach((el) => el.onclick = () => { mState.open = mState.open === el.dataset.g ? null : el.dataset.g; drawMatches(); });
  box.querySelectorAll('[data-ch]').forEach((el) => el.onclick = (e) => { e.stopPropagation(); playLive(findItem('live', el.dataset.ch)); });
}
