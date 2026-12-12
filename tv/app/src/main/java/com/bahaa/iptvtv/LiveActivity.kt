package com.bahaa.iptvtv

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// ═════════ البث المباشر على طريقة TiviMate ═════════
// - الفيديو ملء الشاشة. ▲▼ تقليب القنوات. OK = قائمة القنوات. ◀ بالقائمة = الأقسام.
// - الأرقام = رقم القناة. OK مطوّل بالقائمة = مفضلة. Back = يسكّر القائمة / القناة السابقة / الرئيسية.
class LiveActivity : Activity() {
    private lateinit var player: ExoPlayer
    private lateinit var pv: PlayerView
    private lateinit var panel: LinearLayout
    private lateinit var catList: RecyclerView
    private lateinit var chList: RecyclerView
    private lateinit var epgBox: LinearLayout
    private lateinit var info: LinearLayout
    private lateinit var numBox: TextView
    private lateinit var spinner: ProgressBar
    private lateinit var catAdapter: SimpleAdapter<Pair<String, String>>
    private lateinit var chAdapter: SimpleAdapter<Live>

    private var cur: Live? = null
    private var prev: Live? = null
    private var curCat = "__all"
    private var zapList: List<Live> = emptyList()
    private var triedTs = false
    private var retries = 0
    private val epgCache = HashMap<Int, List<Epg>>()
    private val hm = SimpleDateFormat("HH:mm", Locale.US)
    private var numBuf = ""
    private var previewCh: Live? = null
    // معاينة: إذا وقفت على قناة بالقائمة شوي، بتشتغل وراها فوراً
    private val previewR = Runnable { val c = previewCh; if (c != null && panel.visibility == View.VISIBLE && c.id != cur?.id) tune(c, quiet = true) }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        if (!Repo.loaded) { startActivity(Intent(this, SplashActivity::class.java)); finish(); return }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val r = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }

        // المشغّل: بافر صغير للتقليب السريع
        val http = DefaultHttpDataSource.Factory().setUserAgent(UA).setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(12000).setReadTimeoutMs(15000)
        val load = DefaultLoadControl.Builder().setBufferDurationsMs(8000, 30000, 1200, 2500).build()
        player = ExoPlayer.Builder(this).setMediaSourceFactory(DefaultMediaSourceFactory(http)).setLoadControl(load).build()
        pv = PlayerView(this).apply { useController = false; player = this@LiveActivity.player; resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT; setKeepContentOnPlayerReset(true) }
        r.addView(pv, FrameLayout.LayoutParams(MATCH, MATCH))
        spinner = ProgressBar(this).apply { visibility = View.GONE }
        r.addView(spinner, FrameLayout.LayoutParams(dp(56), dp(56), Gravity.CENTER))

        // شريط المعلومات تحت
        info = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(40), dp(24), dp(40), dp(28)); visibility = View.GONE
            background = GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP, intArrayOf(0xEE000000.toInt(), 0x00000000))
        }
        r.addView(info, FrameLayout.LayoutParams(MATCH, WRAP, Gravity.BOTTOM))

        // رقم القناة اللي عم تنكتب
        numBox = tv("", 44f, true).apply { setPadding(dp(24), dp(10), dp(24), dp(10)); background = round(0xCC000000.toInt(), dpf(12f)); visibility = View.GONE }
        r.addView(numBox, FrameLayout.LayoutParams(WRAP, WRAP, Gravity.TOP or Gravity.END).apply { setMargins(0, dp(30), dp(40), 0) })

        // القائمة: أقسام | قنوات | البرامج
        panel = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; visibility = View.GONE
            background = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, intArrayOf(0xF2000000.toInt(), 0xE6000000.toInt(), 0x66000000))
        }
        catList = RecyclerView(this).apply { layoutManager = LinearLayoutManager(context); setPadding(dp(14), dp(24), dp(8), dp(24)); clipToPadding = false; setBackgroundColor(0x99000000.toInt()) }
        chList = RecyclerView(this).apply { layoutManager = LinearLayoutManager(context); setPadding(dp(8), dp(24), dp(8), dp(24)); clipToPadding = false; itemAnimator = null }
        epgBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(30), dp(30), dp(20)) }
        panel.addView(catList, llp(dp(250), MATCH))
        panel.addView(chList, llp(dp(430), MATCH))
        panel.addView(epgBox, llp(0, MATCH, 1f))
        r.addView(panel, FrameLayout.LayoutParams(MATCH, MATCH))
        setContentView(r)

        setupLists()
        player.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(state: Int) {
                spinner.visibility = if (state == Player.STATE_BUFFERING) View.VISIBLE else View.GONE
                if (state == Player.STATE_READY) retries = 0
            }
            override fun onPlayerError(error: PlaybackException) {
                val c = cur ?: return
                // m3u8 ما زبط؟ جرّب ts. بعدين إعادة محاولة كل ٣ ثواني
                if (!triedTs) { triedTs = true; start(c, ts = true); return }
                if (retries++ < 5) main.postDelayed({ if (cur == c) start(c, ts = true) }, 3000)
                else toast("القناة مش شغّالة حالياً")
            }
        })
        val last = Repo.liveById[intent.getIntExtra("tune", -1)] ?: Repo.liveById[Store.lastChannel] ?: Repo.live.firstOrNull()
        if (last != null) { curCat = last.cat; refreshChannels(); tune(last) } else showPanel()
    }

    // ───── القوائم ─────
    private fun catItems(): List<Pair<String, String>> {
        val out = ArrayList<Pair<String, String>>()
        out.add("__search" to "🔍 بحث عن قناة")
        out.add("__fav" to "⭐ المفضلة (${Store.favs().size})")
        out.add("__recent" to "🕘 آخر القنوات")
        out.add("__all" to "📺 كل القنوات")
        Repo.liveCats.forEach { out.add(it.id to Names.clean(it.name)) }
        return out
    }

    private fun setupLists() {
        catAdapter = SimpleAdapter(catItems(), { p ->
            tv("", 16f, true, Color.WHITE, 1).apply {
                layoutParams = RecyclerView.LayoutParams(MATCH, WRAP).apply { bottomMargin = dp(4) }
                setPadding(dp(16), dp(12), dp(16), dp(12)); tvFocus(8f, Color.TRANSPARENT, 0xFF2A2A33.toInt(), 1.0f)
            }
        }, { v, (id, name), _ ->
            (v as TextView).text = name
            v.setTextColor(if (id == curCat) RED else Color.WHITE)
            v.setOnClickListener {
                if (id == "__search") { startActivity(Intent(this, SearchActivity::class.java).putExtra("scope", "live")); return@setOnClickListener }
                curCat = id; refreshChannels(); focusChannel(0)
            }
            v.setOnFocusChangeListener { vv, has ->
                vv.background = if (has) round(0xFF2A2A33.toInt(), dpf(8f), dp(2), Color.WHITE) else round(Color.TRANSPARENT, dpf(8f))
            }
        })
        catList.adapter = catAdapter

        chAdapter = SimpleAdapter(emptyList(), { p ->
            LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                layoutParams = RecyclerView.LayoutParams(MATCH, dp(64)).apply { bottomMargin = dp(4) }
                setPadding(dp(12), 0, dp(12), 0); tvFocus(8f, Color.TRANSPARENT, 0xFF26262E.toInt(), 1.0f)
                addView(tv("", 14f, true, DIM).apply { id = 11; minWidth = dp(44) })
                addView(ImageView(context).apply { id = 12; scaleType = ImageView.ScaleType.FIT_CENTER }, llp(dp(64), dp(44)).apply { marginEnd = dp(12) })
                val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
                col.addView(tv("", 16f, true).apply { id = 13 })
                col.addView(tv("", 12f, false, DIM).apply { id = 14; setPadding(0, dp(3), 0, 0) })
                addView(col, llp(0, WRAP, 1f))
                addView(tv("", 16f, true, 0xFFF5C518.toInt()).apply { id = 15 })
            }
        }, { v, ch, pos ->
            v.findViewById<TextView>(11).text = ch.num.toString()
            v.findViewById<ImageView>(12).img(ch.logo)
            v.findViewById<TextView>(13).apply { text = ch.title; setTextColor(if (ch.id == cur?.id) RED else Color.WHITE) }
            val now = epgCache[ch.id]?.firstOrNull { it.end * 1000 > System.currentTimeMillis() }
            v.findViewById<TextView>(14).text = now?.title ?: (if (ch.archive) "⏪ أرشيف" else "")
            v.findViewById<TextView>(15).text = if (Store.favs().contains(ch.id)) "★" else ""
            v.setOnClickListener { if (cur?.id != ch.id) tune(ch); hidePanel(); showInfo(ch) }
            v.setOnLongClickListener { val on = Store.toggleFav(ch.id); toast(if (on) "⭐ انضافت للمفضلة" else "انشالت من المفضلة"); chAdapter.notifyItemChanged(pos); catAdapter.set(catItems()); true }
            v.setOnFocusChangeListener { vv, has ->
                vv.background = if (has) round(0xFF26262E.toInt(), dpf(8f), dp(2), Color.WHITE) else round(Color.TRANSPARENT, dpf(8f))
                if (has) { showEpgFor(ch); main.removeCallbacks(previewR); previewCh = ch; main.postDelayed(previewR, 700) }
            }
        })
        chList.adapter = chAdapter
    }

    private fun refreshChannels() {
        val l = Repo.liveIn(curCat)
        chAdapter.set(l)
        catAdapter.items = catItems(); for (i in 0 until catList.childCount) { val c = catList.getChildAt(i) as TextView; val p = catList.getChildAdapterPosition(c); if (p >= 0) { c.text = catAdapter.items[p].second; c.setTextColor(if (catAdapter.items[p].first == curCat) RED else Color.WHITE) } }
        if (l.isNotEmpty()) zapList = l
        loadEpgFor(l.take(40))
    }

    private fun focusChannel(i: Int) {
        if (chAdapter.itemCount == 0) return
        val idx = i.coerceIn(0, chAdapter.itemCount - 1)
        (chList.layoutManager as LinearLayoutManager).scrollToPositionWithOffset(idx, dp(160))
        chList.post { focusWhenReady(chList, idx) }
    }

    private fun showPanel() {
        panel.visibility = View.VISIBLE; info.visibility = View.GONE
        val idx = chAdapter.items.indexOfFirst { it.id == cur?.id }.coerceAtLeast(0)
        focusChannel(idx)
    }
    private fun hidePanel() { panel.visibility = View.GONE; pv.requestFocus() }

    // ───── البرامج (EPG) ─────
    private fun loadEpgFor(list: List<Live>) {
        val a = Repo.acc ?: return
        list.filter { !epgCache.containsKey(it.id) }.forEach { ch ->
            Net.pool.execute {
                val e = Xtream.shortEpg(a, ch.id, 8)
                ui {
                    epgCache[ch.id] = e
                    val i = chAdapter.items.indexOf(ch); if (i >= 0) chAdapter.notifyItemChanged(i)
                }
            }
        }
    }
    private fun showEpgFor(ch: Live) {
        epgBox.removeAllViews()
        epgBox.addView(tv("${ch.num}  ${ch.title}", 22f, true, Color.WHITE, 2))
        val list = epgCache[ch.id]
        if (list == null) { epgBox.addView(tv("جاري تحميل البرامج…", 14f, false, DIM).apply { setPadding(0, dp(12), 0, 0) }); loadEpgFor(listOf(ch)); main.postDelayed({ if (chList.focusedChild != null) { val f = chAdapter.items.getOrNull(chList.getChildAdapterPosition(chList.focusedChild)); if (f == ch) showEpgFor(ch) } }, 1500); return }
        if (list.isEmpty()) { epgBox.addView(tv("ما في دليل برامج لهالقناة", 14f, false, DIM).apply { setPadding(0, dp(12), 0, 0) }); return }
        val now = System.currentTimeMillis() / 1000
        list.filter { it.end > now }.take(7).forEachIndexed { i, e ->
            val row = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(14), dp(10), dp(14), dp(10)); if (i == 0) background = round(0x33E50914, dpf(8f)) }
            row.addView(tv("${hm.format(Date(e.start * 1000))} - ${hm.format(Date(e.end * 1000))}   ${if (i == 0) "● الآن" else ""}", 13f, true, if (i == 0) RED else DIM))
            row.addView(tv(e.title, 16f, true, Color.WHITE, 2).apply { setPadding(0, dp(4), 0, 0) })
            if (i == 0) {
                val pb = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100; progress = (((now - e.start).toFloat() / (e.end - e.start).coerceAtLeast(1)) * 100).toInt() }
                row.addView(pb, llp(MATCH, dp(6)).apply { topMargin = dp(6) })
                if (e.desc.isNotBlank()) row.addView(tv(e.desc, 13f, false, 0xFFBBBBBB.toInt(), 4).apply { setPadding(0, dp(6), 0, 0) })
            }
            epgBox.addView(row, llp(MATCH, WRAP).apply { topMargin = dp(if (i == 0) 16 else 6) })
        }
    }

    // ───── التشغيل ─────
    private fun start(ch: Live, ts: Boolean) {
        val a = Repo.acc ?: return
        val url = Xtream.liveUrl(a, ch.id, ts)
        val item = MediaItem.Builder().setUri(Uri.parse(url)).apply { if (!ts) setMimeType(MimeTypes.APPLICATION_M3U8) }.build()
        player.setMediaItem(item); player.prepare(); player.playWhenReady = true
    }
    private fun tune(ch: Live, quiet: Boolean = false) {
        if (cur?.id != ch.id) prev = cur
        cur = ch; triedTs = false; retries = 0
        Store.lastChannel = ch.id; Store.pushRecent(ch.id)
        start(ch, ts = false)
        if (!quiet) showInfo(ch)
        val i = chAdapter.items.indexOfFirst { it.id == ch.id }; if (i >= 0) chAdapter.notifyDataSetChanged()
    }
    private fun zap(dir: Int) {
        val list = zapList.ifEmpty { Repo.live }
        if (list.isEmpty()) return
        val i = list.indexOfFirst { it.id == cur?.id }
        val n = list[((if (i < 0) 0 else i + dir) % list.size + list.size) % list.size]
        tune(n)
    }

    private val hideInfo = Runnable { info.visibility = View.GONE }
    private fun showInfo(ch: Live) {
        info.removeAllViews()
        info.addView(tv(ch.num.toString(), 36f, true).apply { setPadding(0, 0, dp(20), 0) })
        info.addView(ImageView(this).apply { scaleType = ImageView.ScaleType.FIT_CENTER; img(ch.logo) }, llp(dp(110), dp(70)).apply { marginEnd = dp(20) })
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        col.addView(tv(ch.title + if (Store.favs().contains(ch.id)) "  ★" else "", 24f, true))
        val e = epgCache[ch.id]; val now = System.currentTimeMillis() / 1000
        val upcoming = e?.filter { it.end > now }
        val nowP = upcoming?.getOrNull(0); val next = upcoming?.getOrNull(1)
        if (nowP != null) {
            col.addView(tv("● الآن: ${nowP.title}   (${hm.format(Date(nowP.start * 1000))} - ${hm.format(Date(nowP.end * 1000))})", 16f, true, 0xFFEEEEEE.toInt()).apply { setPadding(0, dp(6), 0, 0) })
            val pb = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100; progress = (((now - nowP.start).toFloat() / (nowP.end - nowP.start).coerceAtLeast(1)) * 100).toInt() }
            col.addView(pb, llp(dp(520), dp(6)).apply { topMargin = dp(6) })
        }
        if (next != null) col.addView(tv("التالي: ${next.title}  ${hm.format(Date(next.start * 1000))}", 14f, false, DIM).apply { setPadding(0, dp(6), 0, 0) })
        info.addView(col, llp(0, WRAP, 1f))
        info.addView(tv(hm.format(Date()), 26f, true, DIM))
        info.visibility = View.VISIBLE
        main.removeCallbacks(hideInfo); main.postDelayed(hideInfo, 5000)
        if (e == null) { loadEpgFor(listOf(ch)); main.postDelayed({ if (cur == ch && info.visibility == View.VISIBLE) showInfo(ch) }, 1500) }
    }

    // ───── الريموت ─────
    private val applyNum = Runnable {
        val n = numBuf.toIntOrNull(); numBuf = ""; numBox.visibility = View.GONE
        val ch = n?.let { num -> Repo.live.firstOrNull { it.num == num } }
        if (ch != null) { zapList = Repo.live; tune(ch) } else toast("ما في قناة بهالرقم")
    }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.action != KeyEvent.ACTION_DOWN) return super.dispatchKeyEvent(e)
        val k = e.keyCode
        if (k in KeyEvent.KEYCODE_0..KeyEvent.KEYCODE_9 && panel.visibility != View.VISIBLE) {
            numBuf += (k - KeyEvent.KEYCODE_0).toString()
            numBox.text = numBuf; numBox.visibility = View.VISIBLE
            main.removeCallbacks(applyNum); main.postDelayed(applyNum, 1600)
            return true
        }
        if (panel.visibility == View.VISIBLE) {
            when (k) {
                KeyEvent.KEYCODE_BACK -> { hidePanel(); return true }
                KeyEvent.KEYCODE_DPAD_LEFT -> if (chList.hasFocus()) {
                    val idx = catAdapter.items.indexOfFirst { it.first == curCat }.coerceAtLeast(0)
                    (catList.layoutManager as LinearLayoutManager).scrollToPositionWithOffset(idx, dp(160))
                    catList.post { focusWhenReady(catList, idx) }
                    return true
                }
                KeyEvent.KEYCODE_DPAD_RIGHT -> if (catList.hasFocus()) { focusChannel(0); return true }
                KeyEvent.KEYCODE_MENU -> {
                    val f = chList.focusedChild; if (f != null) { val ch = chAdapter.items.getOrNull(chList.getChildAdapterPosition(f)); if (ch != null) f.performLongClick() }; return true
                }
            }
            return super.dispatchKeyEvent(e)
        }
        when (k) {
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_CHANNEL_UP -> { zap(-1); return true }
            KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_CHANNEL_DOWN -> { zap(1); return true }
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER -> { showPanel(); return true }
            KeyEvent.KEYCODE_DPAD_LEFT -> { showPanel(); return true }
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_INFO -> { cur?.let { showInfo(it) }; return true }
            KeyEvent.KEYCODE_MENU -> { startActivity(Intent(this, HomeActivity::class.java)); return true }
            KeyEvent.KEYCODE_LAST_CHANNEL -> { prev?.let { tune(it) }; return true }
            KeyEvent.KEYCODE_BACK -> {
                // أول Back: القناة السابقة إذا في، بعدها الرئيسية
                if (info.visibility == View.VISIBLE) { info.visibility = View.GONE; return true }
                startActivity(Intent(this, HomeActivity::class.java)); return true
            }
        }
        return super.dispatchKeyEvent(e)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        Repo.liveById[i.getIntExtra("tune", -1)]?.let { curCat = it.cat; refreshChannels(); tune(it); hidePanel() }
    }

    override fun onStop() { super.onStop(); if (::player.isInitialized) player.pause() }
    override fun onStart() { super.onStart(); if (::player.isInitialized && cur != null) { player.seekToDefaultPosition(); player.prepare(); player.play() } }
    override fun onDestroy() { super.onDestroy(); if (::player.isInitialized) player.release() }
}
