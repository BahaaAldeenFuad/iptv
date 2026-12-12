package com.bahaa.iptvtv

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import org.json.JSONArray
import org.json.JSONObject

// ═════════ تصفّح الأفلام / المسلسلات / قائمتي ═════════
class BrowseActivity : Activity() {
    private lateinit var grid: SimpleAdapter<Vod>
    private lateinit var title: TextView
    private var kind = "movie"

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        if (!Repo.loaded) { startActivity(Intent(this, SplashActivity::class.java)); finish(); return }
        kind = intent.getStringExtra("kind") ?: "movie"
        val r = root()
        val h = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val cats: List<Pair<String, String>> = when (kind) {
            "mylist" -> listOf("movie" to "🎬 أفلام", "series" to "📺 مسلسلات")
            else -> {
                val base = listOf("__new" to "🔥 أحدث الإضافات", "__ar" to "🌙 عربي", "__foreign" to "🌍 أجنبي مترجم", "__indian" to "🇮🇳 هندي", "__anime" to "🍥 انمي", "__all" to "📂 الكل")
                listOf("__search" to "🔍  بحث") + base + (if (kind == "movie") Repo.vodCats else Repo.serCats).map { it.id to Names.clean(it.name) }
            }
        }
        val catRv = RecyclerView(this).apply { layoutManager = LinearLayoutManager(context); setPadding(dp(14), dp(24), dp(8), dp(24)); clipToPadding = false; setBackgroundColor(0xFF111116.toInt()) }
        val right = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(20), dp(20), 0) }
        title = tv("", 26f, true).apply { setPadding(dp(8), 0, 0, dp(6)) }
        right.addView(title)
        val gridRv = RecyclerView(this).apply { layoutManager = GridLayoutManager(context, 6); clipToPadding = false; setPadding(0, 0, 0, dp(40)); itemAnimator = null }
        right.addView(gridRv, llp(MATCH, 0, 1f))
        grid = SimpleAdapter(emptyList(), { posterCard(dp(150), dp(220)).apply { layoutParams = RecyclerView.LayoutParams(MATCH, WRAP).apply { setMargins(dp(8), dp(10), dp(8), dp(10)) } } }, { v, vod, _ ->
            v.bindPoster(vod)
            v.setOnClickListener { startActivity(Intent(this, DetailActivity::class.java).putExtra("kind", vod.kind).putExtra("id", vod.id)) }
        })
        gridRv.adapter = grid
        var selected = cats.first { it.first != "__search" }.first
        lateinit var catAd: SimpleAdapter<Pair<String, String>>
        catAd = SimpleAdapter(cats, {
            tv("", 16f, true, Color.WHITE, 1).apply {
                layoutParams = RecyclerView.LayoutParams(MATCH, WRAP).apply { bottomMargin = dp(4) }
                setPadding(dp(16), dp(12), dp(16), dp(12)); tvFocus(8f, Color.TRANSPARENT, 0xFF2A2A33.toInt(), 1.0f)
            }
        }, { v, (id, name), _ ->
            (v as TextView).text = name; v.setTextColor(if (id == selected) RED else Color.WHITE)
            // التصنيف بيتغيّر لما توقف عليه، متل TiviMate
            v.setOnFocusChangeListener { vv, has ->
                vv.background = if (has) round(0xFF2A2A33.toInt(), dpf(8f), dp(2), Color.WHITE) else round(Color.TRANSPARENT, dpf(8f))
                if (has && id != "__search" && selected != id) {
                    selected = id; show(id, name)
                    // نلوّن المختار بدون إعادة رسم القائمة (عشان التركيز ما يضيع)
                    for (i in 0 until catRv.childCount) { val c = catRv.getChildAt(i) as TextView; val p = catRv.getChildAdapterPosition(c); if (p >= 0) c.setTextColor(if (cats[p].first == selected) RED else Color.WHITE) }
                }
            }
            v.setOnClickListener {
                if (id == "__search") startActivity(Intent(this, SearchActivity::class.java).putExtra("scope", kind))
                else gridRv.post { gridRv.getChildAt(0)?.requestFocus() }
            }
        })
        catRv.adapter = catAd
        h.addView(catRv, llp(dp(270), MATCH))
        h.addView(right, llp(0, MATCH, 1f))
        r.addView(h)
        setContentView(r)
        cats.first { it.first != "__search" }.let { show(it.first, it.second) }
        focusWhenReady(catRv, if (cats.first().first == "__search") 1 else 0)
    }

    override fun onResume() { super.onResume(); if (kind == "mylist" && ::grid.isInitialized) grid.notifyDataSetChanged() }

    private fun show(id: String, name: String) {
        val all = if (kind == "series") Repo.series else Repo.movies
        val list: List<Vod> = when {
            kind == "mylist" -> Store.myList().filter { it.startsWith("$id:") }.mapNotNull { Repo.findVod(id, it.substringAfter(":").toInt()) }
            id == "__new" -> all.filter { it.ar }.sortedByDescending { it.added }.take(300)
            id == "__ar" -> all.filter { it.region == "ar" }.sortedByDescending { it.added }
            id == "__foreign" -> all.filter { it.ar && it.region == "foreign" }.sortedByDescending { it.added }
            id == "__indian" -> all.filter { it.region == "indian" }.sortedByDescending { it.added }
            id == "__anime" -> all.filter { it.region == "anime" }.sortedByDescending { it.added }
            id == "__all" -> all
            else -> all.filter { it.cat == id }.sortedByDescending { it.added }
        }
        title.text = "$name  (${list.size})"
        grid.set(list)
    }
}

// ═════════ التفاصيل ═════════
class DetailActivity : Activity() {
    private lateinit var vod: Vod
    private lateinit var body: LinearLayout
    private var episodes: List<JSONObject> = emptyList()
    private var plot = ""
    private var backdrop = ""

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        val v = Repo.findVod(intent.getStringExtra("kind") ?: "movie", intent.getIntExtra("id", 0))
        if (v == null) { finish(); return }
        vod = v
        val r = root()
        val bg = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; alpha = 0.35f; img(vod.img); id = 77 }
        r.addView(bg, FrameLayout.LayoutParams(MATCH, MATCH))
        r.addView(View(this).apply { background = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, intArrayOf(0xF00B0B0F.toInt(), 0xB00B0B0F.toInt(), 0x400B0B0F)) }, FrameLayout.LayoutParams(MATCH, MATCH))
        val scroll = ScrollView(this)
        body = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(60), dp(40), dp(60), dp(40)) }
        scroll.addView(body)
        r.addView(scroll, FrameLayout.LayoutParams(MATCH, MATCH))
        setContentView(r)
        render()
        val a = Repo.acc ?: return
        Net.pool.execute {
            try {
                if (vod.kind == "series") {
                    val j = JSONObject(Net.text("${Xtream.base(a)}&action=get_series_info&series_id=${vod.id}"))
                    val info = j.optJSONObject("info")
                    plot = info?.optString("plot") ?: ""
                    backdrop = info?.optJSONArray("backdrop_path")?.optString(0) ?: ""
                    val eps = ArrayList<JSONObject>()
                    val eo = j.optJSONObject("episodes")
                    if (eo != null) eo.keys().asSequence().sortedBy { it.toIntOrNull() ?: 0 }.forEach { s ->
                        val arr = eo.optJSONArray(s) ?: JSONArray()
                        for (i in 0 until arr.length()) eps.add(arr.getJSONObject(i).put("_season", s))
                    }
                    episodes = eps
                } else {
                    val j = JSONObject(Net.text("${Xtream.base(a)}&action=get_vod_info&vod_id=${vod.id}"))
                    val info = j.optJSONObject("info")
                    plot = info?.optString("plot") ?: info?.optString("description") ?: ""
                    backdrop = info?.optJSONArray("backdrop_path")?.optString(0) ?: ""
                }
            } catch (e: Exception) { }
            ui { if (backdrop.isNotEmpty()) findViewById<ImageView>(77).img(backdrop); render() }
        }
    }

    override fun onResume() { super.onResume(); if (::body.isInitialized && ::vod.isInitialized) render() }

    private fun button(label: String, primary: Boolean = false, f: () -> Unit) = tv(label, 18f, true, if (primary) Color.BLACK else Color.WHITE).apply {
        setPadding(dp(26), dp(14), dp(26), dp(14)); gravity = Gravity.CENTER
        tvFocus(10f, if (primary) Color.WHITE else 0x66FFFFFF, if (primary) 0xFFDDDDDD.toInt() else 0xAAFFFFFF.toInt(), 1.05f)
        layoutParams = llp(WRAP, WRAP).apply { marginEnd = dp(12) }
        setOnClickListener { f() }
    }

    private fun render() {
        val focusedTag = currentFocus?.tag
        body.removeAllViews()
        body.addView(tv(vod.title, 40f, true, Color.WHITE, 2))
        body.addView(tv(vod.raw, 14f, false, DIM, 1).apply { setPadding(0, dp(6), 0, 0) })
        val meta = listOf(if (vod.rating > 0) "★ %.1f".format(vod.rating) else "", vod.year, if (vod.region == "ar") "عربي" else if (vod.ar) "مترجم" else "", Names.clean(((if (vod.kind == "movie") Repo.vodCats else Repo.serCats).firstOrNull { it.id == vod.cat }?.name) ?: "")).filter { it.isNotEmpty() }.joinToString("   ·   ")
        body.addView(tv(meta, 16f, true, 0xFF46D369.toInt()).apply { setPadding(0, dp(12), 0, 0) })
        if (plot.isNotBlank()) body.addView(tv(plot, 17f, false, 0xFFDDDDDD.toInt(), 5).apply { setPadding(0, dp(14), 0, 0); layoutParams = llp(dp(820), WRAP) })
        val btns = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, dp(22), 0, dp(10)) }
        var firstBtn: View? = null
        if (vod.kind == "movie") {
            val p = Store.prog("movie${vod.id}")
            val resume = p != null && p.optDouble("pos") > 30 && p.optDouble("dur") - p.optDouble("pos") > 60
            firstBtn = button(if (resume) "▶  كمّل (${fmt((p!!.optDouble("dur") - p.optDouble("pos")).toLong())} باقي)" else "▶  تشغيل", true) { playMovie(false) }.also { it.tag = "play"; btns.addView(it) }
            if (resume) btns.addView(button("↺  من البداية") { playMovie(true) }.also { it.tag = "restart" })
        } else if (episodes.isNotEmpty()) {
            val idx = resumeIndex()
            val e = episodes[idx]
            firstBtn = button("▶  ${if (idx > 0 || Store.prog("ep${e.optString("id")}") != null) "كمّل" else "تشغيل"} S${e.optString("_season")}:E${e.optString("episode_num")}", true) { playEpisode(idx) }.also { it.tag = "play"; btns.addView(it) }
        }
        val inL = Store.inList(vod.kind, vod.id)
        btns.addView(button(if (inL) "✓  بقائمتي" else "＋  قائمتي") { Store.toggleList(vod.kind, vod.id); toast(if (Store.inList(vod.kind, vod.id)) "انضاف لقائمتي" else "انشال من قائمتي"); render() }.also { it.tag = "list" })
        body.addView(btns)
        if (vod.kind == "series") {
            if (episodes.isEmpty()) body.addView(tv("جاري تحميل الحلقات…", 16f, false, DIM).apply { setPadding(0, dp(20), 0, 0) })
            var lastSeason = ""
            episodes.forEachIndexed { i, e ->
                val s = e.optString("_season")
                if (s != lastSeason) { lastSeason = s; body.addView(tv("الموسم $s", 22f, true).apply { setPadding(0, dp(24), 0, dp(8)) }) }
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(14), dp(10), dp(14), dp(10))
                    tvFocus(10f, 0x55000000, 0xFF2A2A33.toInt(), 1.02f); tag = "ep$i"
                    layoutParams = llp(dp(900), WRAP).apply { bottomMargin = dp(6) }
                    setOnClickListener { playEpisode(i) }
                }
                val info = e.optJSONObject("info")
                row.addView(tv(e.optString("episode_num"), 22f, true, DIM).apply { minWidth = dp(46) })
                val thumb = FrameLayout(this)
                thumb.addView(ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; img(info?.optString("movie_image")?.takeIf { it.isNotEmpty() } ?: vod.img) }, FrameLayout.LayoutParams(MATCH, MATCH))
                val p = Store.prog("ep${e.optString("id")}")
                if (p != null) {
                    val frac = (p.optDouble("pos") / p.optDouble("dur", 1.0)).coerceIn(0.0, 1.0)
                    thumb.addView(View(this).apply { setBackgroundColor(RED) }, FrameLayout.LayoutParams((dp(160) * frac).toInt(), dp(4), Gravity.BOTTOM))
                }
                row.addView(thumb, llp(dp(160), dp(90)).apply { marginEnd = dp(16) })
                val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
                col.addView(tv(e.optString("title").ifBlank { "Episode ${e.optString("episode_num")}" }, 17f, true))
                val dur = info?.optString("duration") ?: ""
                if (dur.isNotEmpty()) col.addView(tv(dur.take(5), 13f, false, DIM).apply { setPadding(0, dp(4), 0, 0) })
                val ep = info?.optString("plot") ?: ""
                if (ep.isNotBlank()) col.addView(tv(ep, 13f, false, 0xFFAAAAAA.toInt(), 2).apply { setPadding(0, dp(4), 0, 0) })
                row.addView(col, llp(0, WRAP, 1f))
                body.addView(row)
            }
        }
        val restore = if (focusedTag != null) body.findViewWithTag<View>(focusedTag) else null
        (restore ?: firstBtn ?: btns.getChildAt(0))?.requestFocus()
    }

    private fun resumeIndex(): Int {
        // آخر حلقة اتحضرت: إذا خلصت، اللي بعدها
        var best = -1; var at = 0L
        episodes.forEachIndexed { i, e -> val p = Store.prog("ep${e.optString("id")}"); if (p != null && p.optLong("at") > at) { at = p.optLong("at"); best = i } }
        if (best < 0) return 0
        val p = Store.prog("ep${episodes[best].optString("id")}")!!
        return if (p.optDouble("dur") - p.optDouble("pos") < 60 && best + 1 < episodes.size) best + 1 else best
    }

    private fun playMovie(fromStart: Boolean) {
        val a = Repo.acc ?: return
        val p = Store.prog("movie${vod.id}")
        startActivity(Intent(this, PlayerActivity::class.java)
            .putExtra("url", Xtream.vodUrl(a, vod.id, vod.ext)).putExtra("title", vod.title).putExtra("key", "movie${vod.id}")
            .putExtra("meta", JSONObject().put("kind", "movie").put("id", vod.id).toString())
            .putExtra("start", if (fromStart || p == null) 0L else (p.optDouble("pos") * 1000).toLong()))
    }

    private fun playEpisode(i: Int) {
        val a = Repo.acc ?: return
        val urls = ArrayList<String>(); val titles = ArrayList<String>(); val keys = ArrayList<String>(); val metas = ArrayList<String>()
        episodes.forEach { e ->
            urls.add(Xtream.epUrl(a, e.optString("id"), e.optString("container_extension")))
            titles.add("${vod.title} · S${e.optString("_season")}E${e.optString("episode_num")}${if (e.optString("title").isNotBlank()) " — " + e.optString("title") else ""}")
            keys.add("ep${e.optString("id")}")
            metas.add(JSONObject().put("kind", "ep").put("sid", vod.id).put("season", e.optString("_season")).put("ep", e.optString("episode_num")).toString())
        }
        val p = Store.prog(keys[i])
        val start = if (p != null && p.optDouble("dur") - p.optDouble("pos") > 60) (p.optDouble("pos") * 1000).toLong() else 0L
        startActivity(Intent(this, PlayerActivity::class.java)
            .putStringArrayListExtra("urls", urls).putStringArrayListExtra("titles", titles).putStringArrayListExtra("keys", keys).putStringArrayListExtra("metas", metas)
            .putExtra("index", i).putExtra("start", start))
    }
}

// ═════════ البحث ═════════
class SearchActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        if (!Repo.loaded) { finish(); return }
        val scope = intent.getStringExtra("scope") ?: "all"
        val r = root()
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(40), dp(30), dp(40), 0) }
        val input = EditText(this).apply {
            hint = when (scope) { "movie" -> "🔍  ابحث بالأفلام"; "series" -> "🔍  ابحث بالمسلسلات"; "live" -> "🔍  ابحث عن قناة"; else -> "🔍  اكتب اسم فيلم، مسلسل أو قناة" }; setTextColor(Color.WHITE); setHintTextColor(DIM); textSize = 20f; isSingleLine = true
            inputType = InputType.TYPE_CLASS_TEXT; imeOptions = EditorInfo.IME_ACTION_SEARCH
            background = round(0xFF22222A.toInt(), dpf(12f)); setPadding(dp(20), dp(16), dp(20), dp(16))
        }
        col.addView(input, llp(MATCH, WRAP))
        val count = tv("", 14f, false, DIM).apply { setPadding(dp(6), dp(10), 0, dp(4)) }
        col.addView(count)
        val rv = RecyclerView(this).apply { layoutManager = GridLayoutManager(context, 6); clipToPadding = false; setPadding(0, 0, 0, dp(40)) }
        data class Hit(val vod: Vod?, val live: Live?)
        val ad = SimpleAdapter<Hit>(emptyList(), { posterCard(dp(150), dp(220)).apply { layoutParams = RecyclerView.LayoutParams(MATCH, WRAP).apply { setMargins(dp(8), dp(10), dp(8), dp(10)) } } }, { v, h, _ ->
            if (h.vod != null) {
                v.bindPoster(h.vod, (if (h.vod.kind == "series") "مسلسل" else "فيلم") + (if (h.vod.year.isNotEmpty()) " · ${h.vod.year}" else ""))
                v.setOnClickListener { startActivity(Intent(this, DetailActivity::class.java).putExtra("kind", h.vod.kind).putExtra("id", h.vod.id)) }
            } else if (h.live != null) {
                v.findViewById<ImageView>(1).apply { scaleType = ImageView.ScaleType.FIT_CENTER; img(h.live.logo) }
                v.findViewById<TextView>(4).text = h.live.title
                v.findViewById<TextView>(2).text = h.live.title
                v.findViewById<TextView>(3).text = "📺 قناة ${h.live.num}"
                v.setOnClickListener { Store.lastChannel = h.live.id; startActivity(Intent(this, LiveActivity::class.java).putExtra("tune", h.live.id).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)); if (scope == "live") finish() }
            }
        })
        rv.adapter = ad
        col.addView(rv, llp(MATCH, 0, 1f))
        r.addView(col)
        setContentView(r)
        var pending: Runnable? = null
        fun search(q0: String) {
            val q = Names.norm(q0)
            if (q.isEmpty()) { ad.set(emptyList()); count.text = ""; return }
            val words = q.split(" ")
            Net.pool.execute {
                val hit = { s: String -> val n = Names.norm(s); words.all { n.contains(it) } }
                val rank = compareByDescending<Vod> { if (it.ar) 1 else 0 }.thenByDescending { it.added }
                val mv = if (scope == "all" || scope == "movie" || scope == "mylist") Repo.movies.filter { hit(it.raw) }.sortedWith(rank).take(150) else emptyList()
                val sr = if (scope == "all" || scope == "series" || scope == "mylist") Repo.series.filter { hit(it.raw) }.sortedWith(rank).take(150) else emptyList()
                val lv = if (scope == "all" || scope == "live") Repo.live.filter { hit(it.raw) }.take(150) else emptyList()
                val all = mv.map { Hit(it, null) } + sr.map { Hit(it, null) } + lv.map { Hit(null, it) }
                ui { if (input.text.toString() == q0) { ad.set(all); count.text = "أفلام ${mv.size} · مسلسلات ${sr.size} · قنوات ${lv.size}" } }
            }
        }
        input.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: Editable?) { pending?.let { main.removeCallbacks(it) }; val q = s.toString(); pending = Runnable { search(q) }.also { main.postDelayed(it, 300) } }
        })
        input.setOnEditorActionListener { _, _, _ -> rv.post { rv.getChildAt(0)?.requestFocus() }; true }
        input.requestFocus()
    }
}
