// ───── نفس منطق تطبيق الآيفون: السيرفر، تنظيف الأسماء، التصنيف ─────
const DEFAULT_TMDB = '9fe2ff257906c36b801a9c897c506cea';
const DEFAULT_OMDB = '2f17e8d6';
const UA = 'VLC/3.0.20 LibVLC/3.0.20';

const qs = (a) => `username=${encodeURIComponent(a.username)}&password=${encodeURIComponent(a.password)}`;
const api = (a, action, extra = '') =>
  fetch(`${a.server}/player_api.php?${qs(a)}${action ? `&action=${action}` : ''}${extra}`).then((r) => r.json());
const liveUrl = (a, id) => `${a.server}/live/${a.username}/${a.password}/${id}.m3u8`;
const vodUrl = (a, id, ext) => `${a.server}/movie/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;
const epUrl = (a, id, ext) => `${a.server}/series/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;

const tmdb = (key, path, q = '') =>
  fetch(`https://api.themoviedb.org/3${path}?api_key=${key}${q.includes('language=') ? '' : '&language=en-US'}${q}`).then((r) => r.json());
const omdb = (key, q) => fetch(`https://www.omdbapi.com/?apikey=${key}${q}`).then((r) => r.json());
const tmdbImg = (p, size = 'w342') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : '');

const isSep = (n = '') => /^\s*[#=\-*]{3,}/.test(n);
const isAr = (n = '') => /(^|[^A-Z])(AR|ARAB|ARABIC)([^A-Z]|$)|عرب/i.test(n);
const isIndian = (n = '') => /hindi|india|bollywood|tamil|telugu|malayalam|kannada|punjabi|هندي|هندية|بوليود|(^|[^A-Z])IN\s*[|\-:]/i.test(n);
const isAnime = (n = '') => /anime|انمي|أنمي|انيمي|كرتون|cartoon/i.test(n);
function parseName(n = '') {
  const m = n.match(/^\s*([A-Z0-9][A-Z0-9\-]{1,9})\s*(\||:|\s-\s)\s*/);
  let code = null;
  if (m) { const parts = m[1].split('-'); code = parts.reverse().find((p) => /^[A-Z]{2,4}$/.test(p)) || null; }
  const name = (m ? n.slice(m[0].length) : n).replace(/#+/g, '').replace(/\s{2,}/g, ' ').trim();
  return { code, clean: name || n };
}
function b64(s) { try { return decodeURIComponent(escape(atob(s))); } catch (e) { try { return atob(s); } catch (e2) { return s; } } }
const yearOf = (x) => String(x.year || (x.releaseDate || x.releasedate || '').slice(0, 4) || ((x.name || '').match(/\((\d{4})\)/) || [])[1] || '');
const norm = (s = '') => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
const ARAB_CAT = /عرب|خليج|مصر|سوري|لبنان|أردن|اردن|عراق|مغرب|تونس|جزائر|سعود|كويت|رمضان|شامي|arab|khaleej|egypt|syria|ramadan/i;
const FOREIGN_CAT = /مترجم|أجنب|اجنب|foreign|sub|dub|مدبلج|english|netflix|hbo|disney|apple|amazon|marvel|turk|ترك|korea|كوري|hindi|هندي|anime|انمي/i;
const arabOrig = (name = '', cat = '') => /[؀-ۿ]/.test(name.replace(/مترجم|مدبلج|عربي|دبلجة/g, '')) || (ARAB_CAT.test(cat) && !FOREIGN_CAT.test(cat));
// اسم نظيف للعرض الكبير: بدون بادئة، بدون سنة
const prettyTitle = (n = '') => parseName(n).clean.replace(/\s*\(\d{4}\)\s*$/, '').trim();

function prepare(lc, ls, vc, vs, sc, ss) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  const sortCats = (cats) => arr(cats).filter((c) => !isSep(c.category_name))
    .sort((a, b) => (isAr(b.category_name) ? 1 : 0) - (isAr(a.category_name) ? 1 : 0));
  const catNames = (cats) => { const m = {}; arr(cats).forEach((c) => { m[c.category_id] = c.category_name || ''; }); return m; };
  const mark = (names, kind) => (s) => {
    const cn = names[s.category_id] || '';
    const ar = isAr(cn) || isAr(s.name) || /[؀-ۿ]/.test(s.name || '') ? 1 : 0;
    const key = parseName(s.name).clean;
    const region = isAnime(cn) || isAnime(s.name) ? 'anime' : isIndian(cn) || isIndian(s.name) ? 'indian' : arabOrig(s.name || '', cn) ? 'ar' : 'foreign';
    const id = kind === 'series' ? s.series_id : s.stream_id;
    return { ...s, kind, id: String(id), title: prettyTitle(s.name || ''), raw: (s.name || '').trim(), key, cat: cn, ar, region,
      img: s.stream_icon || s.cover || '', added: +(s.added || s.last_modified || 0), rating: parseFloat(s.rating) || 0, year: yearOf(s) };
  };
  const arFirst = (l) => l.sort((a, b) => b.ar - a.ar);
  const live = arFirst(arr(ls).filter((s) => !isSep(s.name)).map(mark(catNames(lc), 'live')));
  const movies = arFirst(arr(vs).map(mark(catNames(vc), 'movie')));
  const series = arFirst(arr(ss).map(mark(catNames(sc), 'series')));
  const titles = new Map();
  movies.forEach((m) => { const k = norm(m.key); if (k && !titles.has(k)) titles.set(k, m); });
  series.forEach((m) => { const k = norm(m.key); if (k && !titles.has(k)) titles.set(k, m); });
  return { liveCats: sortCats(lc), vodCats: sortCats(vc), serCats: sortCats(sc), live, movies, series, titles };
}

// ───── تخزين ─────
const store = {
  get(k, d) { try { const v = localStorage.getItem('iptv_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('iptv_' + k, JSON.stringify(v)); } catch (e) {} },
};
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}س ${m}د` : `${m}د`; };
