// تطبيق IPTV شخصي — Xtream Codes
// نسخة مستقلة (IPA) مع مشغّل VLC
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, ScrollView, Image, Modal,
  ActivityIndicator, StyleSheet, Dimensions, StatusBar, Alert, SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// نستورد المشغّل وحده، لأن باقي المكتبة يحمّل أدوات قديمة تسبب إغلاق التطبيق
import VLCPlayer from 'react-native-vlc-media-player/VLCPlayer';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width: W } = Dimensions.get('window');
const C = { bg: '#0a0c11', card: '#161a23', card2: '#222836', red: '#e53935', txt: '#fff', dim: '#8b93a7', gold: '#f5c518' };

// ───────── Xtream API ─────────
const qs = (a) => `username=${encodeURIComponent(a.username)}&password=${encodeURIComponent(a.password)}`;
const api = (a, action, extra = '') =>
  fetch(`${a.server}/player_api.php?${qs(a)}${action ? `&action=${action}` : ''}${extra}`).then((r) => r.json());
const liveUrl = (a, id) => `${a.server}/live/${a.username}/${a.password}/${id}.m3u8`;
const vodUrl = (a, id, ext) => `${a.server}/movie/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;
const epUrl = (a, id, ext) => `${a.server}/series/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;

// ───────── تنظيف الأسماء ─────────
const isSep = (n = '') => /^\s*[#=\-*]{3,}/.test(n);
const isAr = (n = '') => /(^|[^A-Z])(AR|ARAB|ARABIC)([^A-Z]|$)|عرب/i.test(n);
function parseName(n = '') {
  const m = n.match(/^\s*([A-Z]{2,4})\s*[|\-:]\s*/);
  const code = m ? m[1] : null;
  const name = (m ? n.slice(m[0].length) : n).replace(/#+/g, '').replace(/\s{2,}/g, ' ').trim();
  return { code, clean: name || n };
}
function flag(code) {
  if (!code) return '';
  if (code === 'AR' || code === 'ARAB') return '🌙';
  if (code === 'UK') code = 'GB';
  if (code.length !== 2) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
function b64(s) {
  try { return decodeURIComponent(escape(atob(s))); } catch (e) { try { return atob(s); } catch (e2) { return s; } }
}
const yearOf = (x) => x.year || (x.releaseDate || x.releasedate || '').slice(0, 4) || (x.name.match(/\((\d{4})\)/) || [])[1] || '';

// ───────── تخزين دائم ─────────
function usePersist(key, init) {
  const [v, setV] = useState(init);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setLoaded(false);
    AsyncStorage.getItem(key).then((s) => { setV(s ? JSON.parse(s) : init); setLoaded(true); });
  }, [key]);
  const set = useCallback((fn) => setV((prev) => {
    const nv = typeof fn === 'function' ? fn(prev) : fn;
    AsyncStorage.setItem(key, JSON.stringify(nv));
    return nv;
  }), [key]);
  return [v, set, loaded];
}

// ───────── عرض الأخطاء بدل إغلاق التطبيق ─────────
let lastFatal = null; const fatalListeners = new Set();
if (global.ErrorUtils) {
  const prev = global.ErrorUtils.getGlobalHandler();
  global.ErrorUtils.setGlobalHandler((e, isFatal) => {
    lastFatal = String((e && (e.stack || e.message)) || e);
    fatalListeners.forEach((f) => f(lastFatal));
    if (!isFatal && prev) prev(e, isFatal);
  });
}
function ErrorScreen({ msg }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#200' }} contentContainerStyle={{ padding: 24, paddingTop: 70 }}>
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 12 }}>صار خطأ — صوّر الشاشة وابعتها</Text>
      <Text selectable style={{ color: '#fcc', fontSize: 12 }}>{msg}</Text>
    </ScrollView>
  );
}
class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: lastFatal }; }
  componentDidMount() { this.l = (m) => this.setState({ err: m }); fatalListeners.add(this.l); }
  componentWillUnmount() { fatalListeners.delete(this.l); }
  static getDerivedStateFromError(e) { return { err: String((e && (e.stack || e.message)) || e) }; }
  render() { return this.state.err ? <ErrorScreen msg={this.state.err} /> : this.props.children; }
}

// ───────── التطبيق ─────────
export default function App() {
  return <Boundary><Root /></Boundary>;
}

function Root() {
  const [accounts, setAccounts, l1] = usePersist('accounts', []);
  const [activeId, setActiveId, l2] = usePersist('activeId', null);
  const [adding, setAdding] = useState(false);
  if (!l1 || !l2) return <Center><ActivityIndicator color={C.red} /></Center>;
  const acc = accounts.find((a) => a.id === activeId) || accounts[0];
  if (!acc || adding)
    return (
      <Login
        onCancel={accounts.length ? () => setAdding(false) : null}
        onDone={(a) => { setAccounts((p) => [...p, a]); setActiveId(a.id); setAdding(false); }}
      />
    );
  return (
    <Main
      key={acc.id} acc={acc} accounts={accounts} switchTo={setActiveId}
      addAccount={() => setAdding(true)}
      removeAccount={(id) => { setAccounts((p) => p.filter((a) => a.id !== id)); setActiveId(null); }}
    />
  );
}

const Center = ({ children }) => (
  <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
    <StatusBar barStyle="light-content" />{children}
  </View>
);

function Login({ onDone, onCancel }) {
  const [f, setF] = useState({ name: '', server: '', username: '', password: '' });
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    let server = f.server.trim().replace(/\/+$/, '');
    if (!/^https?:\/\//.test(server)) server = 'http://' + server;
    const a = { id: String(Date.now()), name: f.name.trim() || f.username.trim(), server, username: f.username.trim(), password: f.password.trim() };
    setBusy(true);
    try {
      const r = await api(a, '');
      if (!r || !r.user_info || String(r.user_info.auth) === '0') throw new Error('auth');
      onDone(a);
    } catch (e) {
      Alert.alert('فشل الدخول', 'تأكد من رابط السيرفر واسم المستخدم وكلمة المرور.');
    }
    setBusy(false);
  };
  const field = (k, ph, extra = {}) => (
    <TextInput
      style={st.input} placeholder={ph} placeholderTextColor={C.dim} value={f[k]}
      onChangeText={(t) => setF({ ...f, [k]: t })} autoCapitalize="none" autoCorrect={false} {...extra}
    />
  );
  return (
    <Center>
      <Ionicons name="tv" size={56} color={C.red} />
      <Text style={[st.h1, { marginVertical: 16 }]}>إضافة حساب Xtream</Text>
      {field('name', 'اسم الحساب (اختياري)')}
      {field('server', 'http://server.com:8080', { keyboardType: 'url' })}
      {field('username', 'اسم المستخدم')}
      {field('password', 'كلمة المرور', { secureTextEntry: true })}
      <TouchableOpacity style={[st.btnRed, { width: '100%', marginTop: 8 }]} onPress={submit} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.btnTxt}>دخول</Text>}
      </TouchableOpacity>
      {onCancel && <TouchableOpacity onPress={onCancel} style={{ marginTop: 16 }}><Text style={{ color: C.dim }}>إلغاء</Text></TouchableOpacity>}
    </Center>
  );
}

function prepare(lc, ls, vc, vs, sc, ss) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  const sortCats = (cats) => arr(cats)
    .map((c) => ({ ...c, ...parseName(c.category_name) }))
    .sort((a, b) => (isAr(b.category_name) ? 1 : 0) - (isAr(a.category_name) ? 1 : 0));
  const group = (items) => { const m = {}; items.forEach((i) => { (m[i.category_id] = m[i.category_id] || []).push(i); }); return m; };
  // العربي أولاً: إذا كانت الفئة عربية أو الاسم يبدأ بـ AR أو فيه حروف عربية
  const arSet = (cats) => new Set(arr(cats).filter((c) => isAr(c.category_name)).map((c) => c.category_id));
  const mark = (set) => (s) => ({ ...s, clean: parseName(s.name).clean, ar: set.has(s.category_id) || isAr(s.name) || /[؀-ۿ]/.test(s.name) ? 1 : 0 });
  const arFirst = (l) => l.sort((a, b) => b.ar - a.ar);
  const live = arFirst(arr(ls).filter((s) => !isSep(s.name)).map(mark(arSet(lc))));
  const movies = arFirst(arr(vs).map(mark(arSet(vc))));
  const series = arFirst(arr(ss).map(mark(arSet(sc))));
  return {
    liveCats: sortCats(lc), live, liveBy: group(live),
    movieCats: sortCats(vc), movies, movieBy: group(movies),
    movieRecent: [...movies].sort((a, b) => b.ar - a.ar || (+b.added || 0) - (+a.added || 0)).slice(0, 40),
    seriesCats: sortCats(sc), series, seriesBy: group(series),
    seriesRecent: [...series].sort((a, b) => b.ar - a.ar || (+b.last_modified || 0) - (+a.last_modified || 0)).slice(0, 40),
  };
}

function Main({ acc, accounts, switchTo, addAccount, removeAccount }) {
  const [tab, setTab] = useState('home');
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [fav, setFav] = usePersist('fav_' + acc.id, { live: {}, movie: {}, series: {} });
  const [prog, setProg] = usePersist('prog_' + acc.id, {});
  const [recent, setRecent] = usePersist('recent_' + acc.id, []);
  const [hidden, setHidden] = usePersist('hidden_' + acc.id, []);
  const [player, setPlayer] = useState(null);
  const [detail, setDetail] = useState(null);
  const [menu, setMenu] = useState(false);

  const load = useCallback(async () => {
    setErr(null); setD(null);
    try {
      const r = await Promise.all(['get_live_categories', 'get_live_streams', 'get_vod_categories', 'get_vod_streams', 'get_series_categories', 'get_series'].map((x) => api(acc, x)));
      setD(prepare(...r));
    } catch (e) { setErr(String(e.message || e)); }
  }, [acc]);
  useEffect(() => { load(); }, [load]);

  const toggleFav = (type, id, item) => setFav((p) => {
    const t = { ...(p[type] || {}) };
    if (t[id]) delete t[id]; else t[id] = item;
    return { ...p, [type]: t };
  });
  const saveProg = useCallback((p, pos, dur) =>
    setProg((x) => ({ ...x, [p.key]: { meta: p.meta, url: p.url, pos, dur, t: Date.now() } })), []);

  if (err) return <Center><Text style={st.h2}>تعذّر تحميل البيانات</Text><Text style={{ color: C.dim, marginVertical: 8 }}>{err}</Text><TouchableOpacity style={st.btnRed} onPress={load}><Text style={st.btnTxt}>إعادة المحاولة</Text></TouchableOpacity></Center>;
  if (!d) return <Center><ActivityIndicator color={C.red} size="large" /><Text style={{ color: C.dim, marginTop: 12 }}>جاري تحميل القنوات والأفلام…</Text></Center>;

  const common = { d, acc, fav, toggleFav, prog, openPlayer: setPlayer, openDetail: setDetail };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      {tab === 'home' && <Home {...common} onMenu={() => setMenu(true)} />}
      {tab === 'live' && <Live {...common} recent={recent} setRecent={setRecent} hidden={hidden} setHidden={setHidden} />}
      {tab === 'movie' && <Vod {...common} type="movie" />}
      {tab === 'series' && <Vod {...common} type="series" />}
      <TabBar tab={tab} setTab={setTab} />
      {detail && <Detail {...common} x={detail} onClose={() => setDetail(null)} />}
      {player && <PlayerModal p={player} onClose={() => setPlayer(null)} onProgress={saveProg} />}
      <Modal visible={menu} transparent animationType="slide" onRequestClose={() => setMenu(false)}>
        <View style={st.sheetWrap}><View style={st.sheet}>
          <Text style={st.h2}>الحسابات</Text>
          {accounts.map((a) => (
            <TouchableOpacity key={a.id} style={st.sheetRow} onPress={() => { setMenu(false); switchTo(a.id); }}>
              <Ionicons name={a.id === acc.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={C.red} />
              <Text style={st.sheetTxt}>{a.name}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={st.sheetRow} onPress={() => { setMenu(false); addAccount(); }}><Ionicons name="add-circle" size={20} color="#fff" /><Text style={st.sheetTxt}>إضافة حساب</Text></TouchableOpacity>
          <TouchableOpacity style={st.sheetRow} onPress={() => { setMenu(false); load(); }}><Ionicons name="refresh" size={20} color="#fff" /><Text style={st.sheetTxt}>تحديث القوائم</Text></TouchableOpacity>
          <TouchableOpacity style={st.sheetRow} onPress={() => Alert.alert('حذف الحساب', `حذف ${acc.name}؟`, [{ text: 'إلغاء' }, { text: 'حذف', style: 'destructive', onPress: () => { setMenu(false); removeAccount(acc.id); } }])}><Ionicons name="trash" size={20} color={C.red} /><Text style={[st.sheetTxt, { color: C.red }]}>حذف الحساب الحالي</Text></TouchableOpacity>
          <TouchableOpacity style={[st.btnDark, { marginTop: 12 }]} onPress={() => setMenu(false)}><Text style={st.btnTxt}>إغلاق</Text></TouchableOpacity>
        </View></View>
      </Modal>
    </View>
  );
}

function TabBar({ tab, setTab }) {
  const tabs = [['home', 'home', 'الرئيسية'], ['live', 'radio', 'مباشر'], ['movie', 'film', 'أفلام'], ['series', 'albums', 'مسلسلات']];
  return (
    <View style={st.tabBar}>
      {tabs.map(([k, ic, label]) => (
        <TouchableOpacity key={k} style={[st.tab, tab === k && st.tabOn]} onPress={() => setTab(k)}>
          <Ionicons name={tab === k ? ic : ic + '-outline'} size={22} color={tab === k ? C.red : '#fff'} />
          <Text style={{ color: tab === k ? C.red : '#fff', fontSize: 11, fontWeight: '700', marginTop: 2 }}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ───────── المشغّل (VLC — يشغّل كل الصيغ: mkv, ts, m3u8, mp4…) ─────────
const UA = 'VLC/3.0.20 LibVLC/3.0.20';
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

function VPlayer({ url, style, resume = 0, onTime, onClose, title }) {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [started, setStarted] = useState(false);
  const [err, setErr] = useState('');
  const [show, setShow] = useState(true);
  const [key, setKey] = useState(0);
  const [barW, setBarW] = useState(1);
  const tries = useRef(0);
  const resumed = useRef(false);
  const hideT = useRef(null);
  const poke = () => { setShow(true); clearTimeout(hideT.current); hideT.current = setTimeout(() => setShow(false), 4000); };
  useEffect(() => { poke(); return () => clearTimeout(hideT.current); }, []);
  const seekTo = (sec) => { if (dur > 0 && ref.current) { ref.current.seek(Math.max(0, Math.min(0.999, sec / dur))); setT(sec); } };

  return (
    <View style={[{ backgroundColor: '#000' }, style]}>
      <VLCPlayer
        key={key} ref={ref} style={StyleSheet.absoluteFill} paused={paused} autoplay resizeMode="contain"
        source={{ uri: url, initType: 2, initOptions: ['--http-user-agent=' + UA, '--network-caching=2000', '--http-reconnect'] }}
        onProgress={(e) => {
          const ct = (e.currentTime || 0) / 1000, d = (e.duration || 0) / 1000;
          setT(ct); setDur(d); if (!started) setStarted(true); setErr(''); tries.current = 0;
          if (!resumed.current && resume > 5 && d > 0) { resumed.current = true; ref.current && ref.current.seek(resume / d); }
          onTime && onTime(ct, d);
        }}
        onPlaying={() => { setStarted(true); setErr(''); }}
        onError={() => {
          if (tries.current < 4) { tries.current++; setErr(`إعادة الاتصال… (${tries.current})`); setTimeout(() => setKey((k) => k + 1), 1500); }
          else setErr('تعذّر التشغيل. تأكد من الاشتراك أو جرّب لاحقاً.');
        }}
      />
      <TouchableOpacity activeOpacity={1} style={StyleSheet.absoluteFill} onPress={() => (show ? setShow(false) : poke())}>
        {(!started || err) && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {!err && <ActivityIndicator color="#fff" size="large" />}
            {!!err && <Text style={{ color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 10, textAlign: 'center' }}>{err}</Text>}
          </View>
        )}
        {show && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
            <SafeAreaView style={{ flexDirection: 'row', alignItems: 'center', padding: 10 }}>
              {onClose && <TouchableOpacity onPress={onClose} style={st.iconBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>}
              {!!title && <Text style={[st.h3, { flex: 1, marginLeft: 10 }]} numberOfLines={1}>{title}</Text>}
            </SafeAreaView>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
              {dur > 0 && <TouchableOpacity onPress={() => { seekTo(t - 10); poke(); }}><Ionicons name="play-back" size={34} color="#fff" /></TouchableOpacity>}
              <TouchableOpacity onPress={() => { setPaused(!paused); poke(); }}><Ionicons name={paused ? 'play' : 'pause'} size={48} color="#fff" /></TouchableOpacity>
              {dur > 0 && <TouchableOpacity onPress={() => { seekTo(t + 10); poke(); }}><Ionicons name="play-forward" size={34} color="#fff" /></TouchableOpacity>}
            </View>
            {dur > 0 ? (
              <SafeAreaView style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
                <TouchableOpacity activeOpacity={1} onLayout={(e) => setBarW(e.nativeEvent.layout.width)} onPress={(e) => { seekTo((e.nativeEvent.locationX / barW) * dur); poke(); }} style={{ paddingVertical: 10 }}>
                  <View style={{ height: 4, backgroundColor: '#555', borderRadius: 2 }}>
                    <View style={{ height: 4, width: `${Math.min(100, (t / dur) * 100)}%`, backgroundColor: C.red, borderRadius: 2 }} />
                  </View>
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: '#fff', fontSize: 12 }}>{fmt(t)}</Text>
                  <Text style={{ color: '#fff', fontSize: 12 }}>{fmt(dur)}</Text>
                </View>
              </SafeAreaView>
            ) : (
              <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.red, marginRight: 6 }} /><Text style={{ color: '#fff', fontWeight: '700' }}>مباشر</Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function PlayerModal({ p, onClose, onProgress }) {
  const last = useRef({ t: 0, d: 0, saved: 0 });
  const save = () => { const { t, d } = last.current; if (p.key && d > 0 && t > 3) onProgress(p, t, d); };
  useEffect(() => () => save(), []);
  return (
    <Modal visible animationType="fade" supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']} onRequestClose={onClose}>
      <StatusBar hidden />
      <VPlayer
        url={p.url} title={p.title} resume={p.resume || 0} onClose={onClose} style={{ flex: 1 }}
        onTime={(t, d) => { last.current.t = t; last.current.d = d; if (Date.now() - last.current.saved > 5000) { last.current.saved = Date.now(); save(); } }}
      />
    </Modal>
  );
}

function MiniPlayer({ url }) {
  return <VPlayer url={url} style={{ width: '100%', height: W * 0.5625 }} />;
}

// ───────── الرئيسية ─────────
function Home({ d, fav, prog, openPlayer, openDetail, onMenu, acc }) {
  const hero = d.movieRecent.slice(0, 10);
  const [idx, setIdx] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    if (!hero.length) return;
    const iv = setInterval(() => setIdx((i) => { const n = (i + 1) % hero.length; ref.current?.scrollToIndex({ index: n, animated: true }); return n; }), 6000);
    return () => clearInterval(iv);
  }, [hero.length]);
  const cw = Object.entries(prog).map(([k, v]) => ({ k, ...v })).filter((v) => v.dur && v.pos / v.dur < 0.95).sort((a, b) => b.t - a.t).slice(0, 20);
  const liveFav = Object.values(fav.live || {});
  const movieFav = Object.values(fav.movie || {});
  const seriesFav = Object.values(fav.series || {});

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
      <View>
        <FlatList
          ref={ref} data={hero} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          keyExtractor={(x) => String(x.stream_id)}
          getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })}
          onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item, index }) => (
            <View style={{ width: W, height: W * 1.35 }}>
              <Image source={{ uri: item.stream_icon }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <LinearGradient colors={['rgba(10,12,17,0.5)', 'transparent', 'rgba(10,12,17,0.85)', C.bg]} locations={[0, 0.3, 0.75, 1]} style={StyleSheet.absoluteFill} />
              <View style={{ position: 'absolute', bottom: 40, width: '100%', alignItems: 'center', paddingHorizontal: 20 }}>
                <View style={st.pill}><Text style={{ color: '#fff', fontWeight: '800', letterSpacing: 2, fontSize: 12 }}>جديد #{index + 1}</Text></View>
                <Text style={[st.h1, { fontSize: 32, textAlign: 'center', marginVertical: 8 }]} numberOfLines={2}>{item.clean}</Text>
                <Text style={{ color: '#ddd', marginBottom: 14 }}>{[yearOf(item), item.rating ? `★ ${(+item.rating).toFixed(1)}` : ''].filter(Boolean).join(' · ')}</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity style={st.btnRed} onPress={() => openPlayer({ url: vodUrl(acc, item.stream_id, item.container_extension), title: item.clean, key: 'm' + item.stream_id, meta: { title: item.clean, image: item.stream_icon }, resume: prog['m' + item.stream_id]?.pos || 0 })}>
                    <Ionicons name="play" size={18} color="#fff" /><Text style={st.btnTxt}> تشغيل</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={st.btnDark} onPress={() => openDetail({ type: 'movie', item })}>
                    <Ionicons name="information-circle-outline" size={18} color="#fff" /><Text style={st.btnTxt}> التفاصيل</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        />
        <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 }}>
            <TouchableOpacity style={st.accPill} onPress={onMenu}>
              <Text style={st.h3}>{acc.name}</Text>
              <View style={{ backgroundColor: C.red, borderRadius: 12, marginLeft: 8, padding: 2 }}><Ionicons name="chevron-down" size={16} color="#fff" /></View>
            </TouchableOpacity>
            <TouchableOpacity style={st.iconBtn} onPress={onMenu}><Ionicons name="settings-outline" size={22} color="#fff" /></TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={st.dots}>{hero.map((_, i) => <View key={i} style={[st.dot, i === idx && st.dotOn]} />)}</View>
      </View>

      {cw.length > 0 && <Row title="متابعة المشاهدة">
        <FlatList horizontal data={cw} keyExtractor={(x) => x.k} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: 240 }} onPress={() => openPlayer({ url: item.url, title: item.meta.title, key: item.k, meta: item.meta, resume: item.pos })}>
              <Image source={{ uri: item.meta.image }} style={{ width: 240, height: 135, borderRadius: 14, backgroundColor: C.card }} />
              <View style={st.progBg}><View style={[st.progFg, { width: `${Math.min(100, (item.pos / item.dur) * 100)}%` }]} /></View>
              <Text style={[st.h3, { marginTop: 6 }]} numberOfLines={1}>{item.meta.title}</Text>
              <Text style={{ color: C.dim }}>متابعة</Text>
            </TouchableOpacity>
          )} />
      </Row>}

      {liveFav.length > 0 && <Row title="قنواتي المفضلة">
        <FlatList horizontal data={liveFav} keyExtractor={(x) => String(x.stream_id)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: 90, alignItems: 'center' }} onPress={() => openPlayer({ url: liveUrl(acc, item.stream_id), title: item.clean })}>
              <Logo uri={item.stream_icon} name={item.clean} size={80} />
              <Text style={{ color: '#fff', fontSize: 12, marginTop: 4 }} numberOfLines={1}>{item.clean}</Text>
            </TouchableOpacity>
          )} />
      </Row>}

      {movieFav.length > 0 && <PosterRow title="أفلامي المفضلة" items={movieFav} type="movie" onOpen={openDetail} />}
      {seriesFav.length > 0 && <PosterRow title="مسلسلاتي المفضلة" items={seriesFav} type="series" onOpen={openDetail} />}
      <PosterRow title="مسلسلات أُضيفت حديثاً" items={d.seriesRecent} type="series" onOpen={openDetail} />
    </ScrollView>
  );
}

const Row = ({ title, right, onRight, children }) => (
  <View style={{ marginTop: 24 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 }}>
      <Text style={st.h2}>{title}</Text>
      {right && <TouchableOpacity onPress={onRight}><Text style={{ color: C.dim, fontSize: 15 }}>{right}</Text></TouchableOpacity>}
    </View>
    {children}
  </View>
);

function Logo({ uri, name = '', size = 56 }) {
  const [bad, setBad] = useState(false);
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri && !bad
        ? <Image source={{ uri }} style={{ width: size * 0.8, height: size * 0.8 }} resizeMode="contain" onError={() => setBad(true)} />
        : <Text style={{ color: '#fff', fontWeight: '800', fontSize: size / 3 }}>{name.slice(0, 2).toUpperCase()}</Text>}
    </View>
  );
}

const idOf = (type, x) => String(type === 'movie' ? x.stream_id : x.series_id);
const imgOf = (type, x) => (type === 'movie' ? x.stream_icon : x.cover);

function Poster({ item, type, onPress, w = 130 }) {
  const r = parseFloat(item.rating);
  return (
    <TouchableOpacity style={{ width: w }} onPress={onPress}>
      <View>
        <Image source={{ uri: imgOf(type, item) }} style={{ width: w, height: w * 1.48, borderRadius: 12, backgroundColor: C.card }} />
        {r > 0 && <View style={st.rating}><Text style={{ color: C.gold, fontWeight: '800', fontSize: 12 }}>★ {r.toFixed(1)}</Text></View>}
      </View>
      <Text style={{ color: '#fff', fontWeight: '600', marginTop: 6 }} numberOfLines={2}>{item.clean}</Text>
      <Text style={{ color: C.dim, fontSize: 12 }}>{yearOf(item)}</Text>
    </TouchableOpacity>
  );
}

const PosterRow = ({ title, items, type, onOpen, onAll }) => (
  <Row title={title} right={onAll ? 'عرض الكل' : null} onRight={onAll}>
    <FlatList horizontal data={items.slice(0, 40)} keyExtractor={(x) => idOf(type, x)} showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} initialNumToRender={4}
      renderItem={({ item }) => <Poster item={item} type={type} onPress={() => onOpen({ type, item })} />} />
  </Row>
);

// ───────── البث المباشر ─────────
const ROW_H = 76;
function Live({ d, acc, fav, toggleFav, recent, setRecent, hidden, setHidden, openPlayer }) {
  const [cat, setCat] = useState(null); // null = شاشة الفئات
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [cur, setCur] = useState(null);
  const [epg, setEpg] = useState(null);
  const [manage, setManage] = useState(false);
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const cats = d.liveCats.filter((c) => !hiddenSet.has(c.category_id));

  const list = useMemo(() => {
    let l;
    if (cat === null && !q) return null;
    if (cat === null) l = d.live;
    else if (cat === 'fav') l = Object.values(fav.live || {});
    else if (cat === 'recent') l = recent;
    else if (cat === 'all') l = hidden.length ? d.live.filter((x) => !hiddenSet.has(x.category_id)) : d.live;
    else l = d.liveBy[cat] || [];
    if (q) { const s = q.toLowerCase(); l = l.filter((x) => x.name.toLowerCase().includes(s)); }
    return l;
  }, [cat, q, fav, recent, hiddenSet, d]);

  const select = (ch) => {
    setCur(ch); setEpg(null);
    setRecent((p) => [ch, ...p.filter((x) => x.stream_id !== ch.stream_id)].slice(0, 20));
    api(acc, 'get_short_epg', `&stream_id=${ch.stream_id}&limit=2`)
      .then((r) => setEpg((r.epg_listings || []).map((e) => ({ title: b64(e.title), start: +e.start_timestamp, end: +e.stop_timestamp }))))
      .catch(() => setEpg([]));
  };
  const special = { all: '📺 كل القنوات', fav: '❤️ المفضلة', recent: '🕘 شاهدتها مؤخراً' };
  const catLabel = special[cat] || (() => { const c = d.liveCats.find((x) => x.category_id === cat); return c ? `${flag(c.code)} ${c.clean}`.trim() : ''; })();
  const catRows = [
    { id: 'fav', label: special.fav, n: Object.keys(fav.live || {}).length },
    { id: 'recent', label: special.recent, n: recent.length },
    { id: 'all', label: special.all, n: d.live.length },
    ...cats.map((c) => ({ id: c.category_id, label: `${flag(c.code)} ${c.clean}`.trim(), n: (d.liveBy[c.category_id] || []).length })).filter((r) => r.n),
  ];
  const now = Date.now() / 1000;
  const isFav = (ch) => !!(fav.live || {})[ch.stream_id];

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={st.header}>
        {cat === null ? <Text style={st.h1}>مباشر</Text> : (
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }} onPress={() => { setCat(null); setQ(''); }}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
            <Text style={st.h2} numberOfLines={1}>{catLabel}</Text>
          </TouchableOpacity>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={st.iconBtn} onPress={() => { setSearching(!searching); setQ(''); }}><Ionicons name={searching ? 'close' : 'search'} size={22} color="#fff" /></TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} onPress={() => setManage(true)}><Ionicons name="eye-off-outline" size={22} color="#fff" /></TouchableOpacity>
        </View>
      </View>
      {searching && <TextInput style={[st.input, { marginHorizontal: 16, width: undefined }]} placeholder="ابحث عن قناة…" placeholderTextColor={C.dim} value={q} onChangeText={setQ} autoFocus autoCorrect={false} />}

      {cur && (
        <View style={{ marginBottom: 6 }}>
          <MiniPlayer key={cur.stream_id} url={liveUrl(acc, cur.stream_id)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: C.card }}>
            <Logo uri={cur.stream_icon} name={cur.clean} size={40} />
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={st.h3} numberOfLines={1}>{cur.clean}</Text>
              {epg && epg[0] ? (
                <>
                  <Text style={{ color: C.dim, fontSize: 12 }} numberOfLines={1}>الآن: {epg[0].title}{epg[1] ? `  ·  بعده: ${epg[1].title}` : ''}</Text>
                  <View style={[st.progBg, { marginTop: 4 }]}><View style={[st.progFg, { width: `${Math.max(0, Math.min(100, ((now - epg[0].start) / (epg[0].end - epg[0].start)) * 100))}%` }]} /></View>
                </>
              ) : <Text style={{ color: C.dim, fontSize: 12 }}>{epg ? 'لا يوجد دليل برامج' : '…'}</Text>}
            </View>
            <TouchableOpacity onPress={() => toggleFav('live', cur.stream_id, cur)} style={{ padding: 6 }}><Ionicons name={isFav(cur) ? 'heart' : 'heart-outline'} size={22} color={isFav(cur) ? C.red : '#fff'} /></TouchableOpacity>
            <TouchableOpacity onPress={() => { const c = cur; setCur(null); openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean }); }} style={{ padding: 6 }}><Ionicons name="expand" size={22} color="#fff" /></TouchableOpacity>
            <TouchableOpacity onPress={() => setCur(null)} style={{ padding: 6 }}><Ionicons name="close" size={22} color="#fff" /></TouchableOpacity>
          </View>
        </View>
      )}

      {list === null ? (
        <FlatList
          data={catRows} keyExtractor={(r) => 'c' + r.id}
          contentContainerStyle={{ paddingBottom: 120, paddingTop: 4 }}
          ListHeaderComponent={recent.length > 0 ? (
            <View style={{ marginBottom: 12 }}>
              <Text style={[st.h3, { marginHorizontal: 16, marginBottom: 8, color: C.dim }]}>شاهدتها مؤخراً</Text>
              <FlatList horizontal data={recent} keyExtractor={(x) => 'r' + x.stream_id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                renderItem={({ item }) => <TouchableOpacity onPress={() => select(item)}><Logo uri={item.stream_icon} name={item.clean} size={64} /></TouchableOpacity>} />
            </View>
          ) : null}
          renderItem={({ item: r }) => (
            <TouchableOpacity style={st.catRow} onPress={() => setCat(r.id)}>
              <Text style={[st.h3, { flex: 1 }]} numberOfLines={1}>{r.label}</Text>
              <Text style={{ color: C.dim, marginHorizontal: 8 }}>{r.n}</Text>
              <Ionicons name="chevron-forward" size={20} color={C.dim} />
            </TouchableOpacity>
          )}
        />
      ) : (
      <FlatList
        data={list} keyExtractor={(x) => String(x.stream_id)}
        getItemLayout={(_, i) => ({ length: ROW_H, offset: ROW_H * i, index: i })}
        initialNumToRender={12} windowSize={7} maxToRenderPerBatch={20}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>لا توجد قنوات</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={[st.chRow, cur && cur.stream_id === item.stream_id && { borderColor: C.red }]} onPress={() => select(item)} onLongPress={() => openPlayer({ url: liveUrl(acc, item.stream_id), title: item.clean })}>
            <Logo uri={item.stream_icon} name={item.clean} size={52} />
            <Text style={[st.h3, { flex: 1, marginHorizontal: 12 }]} numberOfLines={1}>{item.clean}</Text>
            <TouchableOpacity onPress={() => toggleFav('live', item.stream_id, item)} style={{ padding: 8 }}>
              <Ionicons name={isFav(item) ? 'heart' : 'heart-outline'} size={22} color={isFav(item) ? C.red : '#fff'} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
      )}

      <Modal visible={manage} animationType="slide" onRequestClose={() => setManage(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={st.header}>
            <Text style={st.h2}>إخفاء الفئات</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={st.btnDark} onPress={() => setHidden(d.liveCats.filter((c) => !isAr(c.category_name)).map((c) => c.category_id))}><Text style={st.btnTxt}>العربي فقط</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnDark} onPress={() => setHidden([])}><Text style={st.btnTxt}>إظهار الكل</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnRed} onPress={() => setManage(false)}><Text style={st.btnTxt}>تم</Text></TouchableOpacity>
            </View>
          </View>
          <FlatList data={d.liveCats} keyExtractor={(c) => String(c.category_id)} contentContainerStyle={{ paddingBottom: 40 }}
            renderItem={({ item: c }) => {
              const off = hiddenSet.has(c.category_id);
              return (
                <TouchableOpacity style={st.sheetRow} onPress={() => setHidden((p) => (off ? p.filter((x) => x !== c.category_id) : [...p, c.category_id]))}>
                  <Ionicons name={off ? 'square-outline' : 'checkbox'} size={22} color={off ? C.dim : C.red} />
                  <Text style={[st.sheetTxt, off && { color: C.dim }]}>{flag(c.code)} {c.clean}</Text>
                  <Text style={{ color: C.dim }}>{(d.liveBy[c.category_id] || []).length}</Text>
                </TouchableOpacity>
              );
            }} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// ───────── الأفلام والمسلسلات ─────────
function Vod({ d, type, fav, openDetail }) {
  const items = type === 'movie' ? d.movies : d.series;
  const cats = type === 'movie' ? d.movieCats : d.seriesCats;
  const by = type === 'movie' ? d.movieBy : d.seriesBy;
  const recentItems = type === 'movie' ? d.movieRecent : d.seriesRecent;
  const favs = Object.values(fav[type] || {});
  const [cat, setCat] = useState(null);
  const [pick, setPick] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);

  const grid = useMemo(() => {
    if (q) { const s = q.toLowerCase(); return items.filter((x) => x.name.toLowerCase().includes(s)).slice(0, 200); }
    if (cat === 'fav') return favs;
    if (cat) return by[cat] || [];
    return null;
  }, [q, cat, items, fav]);

  const rows = useMemo(() => [
    ...(favs.length ? [{ id: 'fav', title: 'المفضلة', items: favs }] : []),
    { id: 'recent', title: 'أُضيف حديثاً', items: recentItems },
    ...cats.map((c) => ({ id: c.category_id, title: `${flag(c.code)} ${c.clean}`.trim(), items: by[c.category_id] || [] })).filter((r) => r.items.length),
  ], [cats, by, fav]);

  const catName = cat === 'fav' ? 'المفضلة' : cat ? (cats.find((c) => c.category_id === cat) || {}).clean : 'كل الفئات';
  const colW = (W - 16 * 2 - 12 * 2) / 3;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={st.header}>
        <Text style={st.h1}>{type === 'movie' ? 'أفلام' : 'مسلسلات'}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={st.iconBtn} onPress={() => { setSearching(!searching); setQ(''); }}><Ionicons name={searching ? 'close' : 'search'} size={22} color="#fff" /></TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} onPress={() => setCat(cat === 'fav' ? null : 'fav')}><Ionicons name={cat === 'fav' ? 'heart' : 'heart-outline'} size={22} color={cat === 'fav' ? C.red : '#fff'} /></TouchableOpacity>
        </View>
      </View>
      {searching && <TextInput style={[st.input, { marginHorizontal: 16, width: undefined }]} placeholder="ابحث…" placeholderTextColor={C.dim} value={q} onChangeText={setQ} autoFocus autoCorrect={false} />}
      <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 6 }} onPress={() => setPick(true)}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={st.h2}>{catName}</Text><Ionicons name="chevron-down" size={20} color="#fff" style={{ marginLeft: 6 }} />
        </View>
        {cat ? <TouchableOpacity onPress={() => setCat(null)}><Text style={{ color: C.dim }}>رجوع</Text></TouchableOpacity> : <Text style={{ color: C.dim }}>{cats.length} فئة</Text>}
      </TouchableOpacity>

      {grid ? (
        <FlatList key="grid" data={grid} numColumns={3} keyExtractor={(x) => idOf(type, x)} columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ gap: 16, paddingBottom: 120, paddingTop: 8 }} initialNumToRender={12}
          ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>لا توجد نتائج</Text>}
          renderItem={({ item }) => <Poster item={item} type={type} w={colW} onPress={() => openDetail({ type, item })} />} />
      ) : (
        <FlatList key="rows" data={rows} keyExtractor={(r) => String(r.id)} initialNumToRender={3} windowSize={5} contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item: r }) => <PosterRow title={r.title} items={r.items} type={type} onOpen={openDetail} onAll={() => setCat(r.id === 'recent' ? null : r.id)} />} />
      )}

      <Modal visible={pick} animationType="slide" onRequestClose={() => setPick(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={st.header}><Text style={st.h2}>اختر الفئة</Text><TouchableOpacity style={st.btnRed} onPress={() => setPick(false)}><Text style={st.btnTxt}>إغلاق</Text></TouchableOpacity></View>
          <FlatList data={[{ category_id: null, clean: 'كل الفئات' }, ...cats]} keyExtractor={(c) => String(c.category_id)}
            renderItem={({ item: c }) => (
              <TouchableOpacity style={st.sheetRow} onPress={() => { setCat(c.category_id); setPick(false); }}>
                <Text style={[st.sheetTxt, cat === c.category_id && { color: C.red }]}>{flag(c.code)} {c.clean}</Text>
                {c.category_id && <Text style={{ color: C.dim }}>{(by[c.category_id] || []).length}</Text>}
              </TouchableOpacity>
            )} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// ───────── صفحة التفاصيل ─────────
function Detail({ x, acc, onClose, openPlayer, prog, fav, toggleFav }) {
  const { type, item } = x;
  const [info, setInfo] = useState(null);
  const [season, setSeason] = useState(null);
  const id = idOf(type, item);
  useEffect(() => {
    if (type === 'movie') api(acc, 'get_vod_info', `&vod_id=${id}`).then((r) => setInfo(r || {})).catch(() => setInfo({}));
    else api(acc, 'get_series_info', `&series_id=${id}`).then((r) => { setInfo(r || {}); const ss = Object.keys((r && r.episodes) || {}); setSeason(ss[0]); }).catch(() => setInfo({}));
  }, []);
  const i = (info && info.info) || {};
  const poster = imgOf(type, item);
  const bd = (Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path) || i.cover_big || i.movie_image || poster;
  const isFav = !!(fav[type] || {})[id];
  const episodes = (info && info.episodes && season && info.episodes[season]) || [];

  const playMovie = () => {
    const ext = (info && info.movie_data && info.movie_data.container_extension) || item.container_extension;
    const key = 'm' + id;
    openPlayer({ url: vodUrl(acc, id, ext), title: item.clean, key, meta: { title: item.clean, image: bd || poster }, resume: (prog[key] || {}).pos || 0 });
  };
  const playEp = (ep) => {
    const key = 'e' + ep.id;
    const title = `${item.clean} - م${season} ح${ep.episode_num}`;
    openPlayer({ url: epUrl(acc, ep.id, ep.container_extension), title, key, meta: { title, image: (ep.info && ep.info.movie_image) || bd || poster }, resume: (prog[key] || {}).pos || 0 });
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
          <View style={{ width: W, height: W * 0.75 }}>
            <Image source={{ uri: bd }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <LinearGradient colors={['transparent', C.bg]} style={StyleSheet.absoluteFill} />
          </View>
          <View style={{ paddingHorizontal: 16, marginTop: -40 }}>
            <Text style={[st.h1, { fontSize: 28 }]}>{item.clean}</Text>
            <Text style={{ color: C.dim, marginVertical: 6 }}>
              {[yearOf(i.releasedate ? { ...i, name: '' } : item), i.genre, i.duration, (i.rating || item.rating) ? `★ ${(+(i.rating || item.rating)).toFixed(1)}` : ''].filter(Boolean).join(' · ')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginVertical: 12 }}>
              {type === 'movie' && <TouchableOpacity style={[st.btnRed, { flex: 1 }]} onPress={playMovie} disabled={!info}>
                <Ionicons name="play" size={18} color="#fff" /><Text style={st.btnTxt}> {(prog['m' + id] || {}).pos ? 'متابعة' : 'تشغيل'}</Text>
              </TouchableOpacity>}
              <TouchableOpacity style={[st.btnDark, type !== 'movie' && { flex: 1 }]} onPress={() => toggleFav(type, id, item)}>
                <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={18} color={isFav ? C.red : '#fff'} /><Text style={st.btnTxt}> المفضلة</Text>
              </TouchableOpacity>
            </View>
            {!info && <ActivityIndicator color={C.red} />}
            {!!(i.plot || i.description) && <Text style={{ color: '#ccc', lineHeight: 21 }}>{i.plot || i.description}</Text>}
            {!!i.cast && <Text style={{ color: C.dim, marginTop: 8 }} numberOfLines={2}>بطولة: {i.cast}</Text>}

            {type === 'series' && info && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginVertical: 16 }}>
                  {Object.keys(info.episodes || {}).map((s) => (
                    <TouchableOpacity key={s} onPress={() => setSeason(s)} style={[st.chip, season === s && st.chipOn]}><Text style={{ color: '#fff', fontWeight: '700' }}>الموسم {s}</Text></TouchableOpacity>
                  ))}
                </ScrollView>
                {episodes.map((ep) => {
                  const pr = prog['e' + ep.id];
                  return (
                    <TouchableOpacity key={ep.id} style={{ flexDirection: 'row', marginBottom: 14 }} onPress={() => playEp(ep)}>
                      <View>
                        <Image source={{ uri: (ep.info && ep.info.movie_image) || poster }} style={{ width: 140, height: 80, borderRadius: 10, backgroundColor: C.card }} />
                        {pr && <View style={[st.progBg, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}><View style={[st.progFg, { width: `${Math.min(100, (pr.pos / pr.dur) * 100)}%` }]} /></View>}
                      </View>
                      <View style={{ flex: 1, marginLeft: 12, justifyContent: 'center' }}>
                        <Text style={st.h3} numberOfLines={2}>{ep.episode_num}. {ep.title}</Text>
                        {!!(ep.info && ep.info.duration) && <Text style={{ color: C.dim, fontSize: 12 }}>{ep.info.duration}</Text>}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </View>
        </ScrollView>
        <SafeAreaView style={{ position: 'absolute', top: 0, right: 0 }}>
          <TouchableOpacity onPress={onClose} style={[st.iconBtn, { margin: 16 }]}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ───────── الأنماط ─────────
const st = StyleSheet.create({
  h1: { color: '#fff', fontSize: 30, fontWeight: '900' },
  h2: { color: '#fff', fontSize: 21, fontWeight: '800' },
  h3: { color: '#fff', fontSize: 16, fontWeight: '700' },
  input: { width: '100%', backgroundColor: C.card, color: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, fontSize: 16 },
  btnRed: { backgroundColor: C.red, borderRadius: 30, paddingVertical: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnDark: { backgroundColor: 'rgba(40,44,56,0.9)', borderRadius: 30, paddingVertical: 12, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(30,34,44,0.9)', alignItems: 'center', justifyContent: 'center' },
  accPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30,34,44,0.9)', borderRadius: 24, paddingVertical: 8, paddingHorizontal: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  tabBar: { position: 'absolute', bottom: 28, left: 16, right: 16, flexDirection: 'row', backgroundColor: 'rgba(28,31,40,0.97)', borderRadius: 34, padding: 6, borderWidth: 1, borderColor: '#2a2f3c' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 28 },
  tabOn: { backgroundColor: '#0f1117' },
  pill: { backgroundColor: 'rgba(30,34,44,0.85)', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#555' },
  dotOn: { width: 22, backgroundColor: '#fff' },
  progBg: { height: 4, backgroundColor: '#333', borderRadius: 2, overflow: 'hidden', marginTop: -4 },
  progFg: { height: 4, backgroundColor: C.red },
  rating: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  chip: { backgroundColor: C.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  chipOn: { backgroundColor: C.red },
  chRow: { height: ROW_H - 8, marginHorizontal: 16, marginVertical: 4, backgroundColor: C.card, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderWidth: 1, borderColor: 'transparent' },
  catRow: { marginHorizontal: 16, marginVertical: 4, backgroundColor: C.card, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#232836' },
  sheetTxt: { color: '#fff', fontSize: 16, flex: 1 },
  playerTop: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', padding: 12 },
});
