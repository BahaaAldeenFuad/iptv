package com.bahaa.iptvtv

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView

val main = Handler(Looper.getMainLooper())
fun ui(f: () -> Unit) { main.post(f) }

// ═════════ البداية: تحميل البيانات ═════════
class SplashActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        val r = root()
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER }
        col.addView(tv("IPTV", 56f, true, RED).apply { gravity = Gravity.CENTER })
        val msg = tv("جاري تحميل القنوات والأفلام…", 18f, false, DIM).apply { gravity = Gravity.CENTER; setPadding(0, dp(20), 0, dp(20)) }
        col.addView(msg)
        col.addView(ProgressBar(this))
        r.addView(col, FrameLayout.LayoutParams(MATCH, MATCH))
        setContentView(r)
        if (Repo.acc == null) { startActivity(Intent(this, LoginActivity::class.java)); finish(); return }
        Net.pool.execute {
            try {
                Repo.load()
                ui {
                    val last = Store.lastChannel
                    if (Store.openOnLive && last > 0 && Repo.liveById[last] != null) startActivity(Intent(this, LiveActivity::class.java))
                    else startActivity(Intent(this, HomeActivity::class.java))
                    finish()
                }
            } catch (e: Exception) {
                ui {
                    msg.text = "تعذّر الاتصال بالسيرفر\n${e.message ?: ""}"
                    col.addView(Button(this).apply { text = "إعادة المحاولة"; setOnClickListener { recreate() } })
                    col.addView(Button(this).apply { text = "تسجيل الدخول من جديد"; setOnClickListener { Repo.logout(); startActivity(Intent(this@SplashActivity, LoginActivity::class.java)); finish() } })
                }
            }
        }
    }
}

// ═════════ تسجيل الدخول ═════════
class LoginActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        val r = root()
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(40), dp(30), dp(40), dp(30)); background = round(CARD, dpf(16f)) }
        col.addView(tv("IPTV", 40f, true, RED))
        col.addView(tv("تسجيل الدخول (Xtream Codes)", 18f, false, DIM).apply { setPadding(0, dp(6), 0, dp(20)) })
        fun field(hint: String, pass: Boolean = false) = EditText(this).apply {
            this.hint = hint; setTextColor(Color.WHITE); setHintTextColor(DIM); textSize = 18f; isSingleLine = true
            inputType = if (pass) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            background = round(0xFF2A2A33.toInt(), dpf(10f)); setPadding(dp(16), dp(14), dp(16), dp(14))
            layoutParams = llp(dp(520), WRAP).apply { bottomMargin = dp(12) }
        }
        val server = field("http://server.com:8080"); val user = field("Username"); val pass = field("Password", true)
        col.addView(server); col.addView(user); col.addView(pass)
        val err = tv("", 15f, false, 0xFFFF8A65.toInt(), 3)
        col.addView(err)
        val btn = Button(this).apply { text = "دخول"; textSize = 18f; setTextColor(Color.WHITE); background = round(RED, dpf(10f)); layoutParams = llp(dp(520), dp(56)).apply { topMargin = dp(10) } }
        col.addView(btn)
        btn.setOnClickListener {
            var s = server.text.toString().trim().trimEnd('/')
            if (!s.startsWith("http")) s = "http://$s"
            val a = Account(s, user.text.toString().trim(), pass.text.toString().trim())
            err.text = "جاري التحقق…"; btn.isEnabled = false
            Net.pool.execute {
                val ok = Xtream.login(a)
                ui {
                    btn.isEnabled = true
                    if (ok) { Repo.saveAccount(a); startActivity(Intent(this, SplashActivity::class.java)); finish() }
                    else err.text = "بيانات الدخول غلط أو السيرفر ما بيرد"
                }
            }
        }
        r.addView(col, FrameLayout.LayoutParams(WRAP, WRAP, Gravity.CENTER))
        setContentView(r)
        server.requestFocus()
    }
}

// ═════════ الرئيسية: قائمة جانبية + صفوف ═════════
class HomeActivity : Activity() {
    private lateinit var rowsBox: LinearLayout

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        if (!Repo.loaded) { startActivity(Intent(this, SplashActivity::class.java)); finish(); return }
        val r = root()
        val h = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        // القائمة الجانبية
        val menu = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(28), dp(18), dp(18)); setBackgroundColor(0xFF111116.toInt()) }
        menu.addView(tv("IPTV", 34f, true, RED).apply { setPadding(dp(10), 0, 0, dp(24)) })
        val items = listOf(
            "📺  البث المباشر" to { startActivity(Intent(this, LiveActivity::class.java)) },
            "🎬  أفلام" to { startActivity(Intent(this, BrowseActivity::class.java).putExtra("kind", "movie")) },
            "📺  مسلسلات" to { startActivity(Intent(this, BrowseActivity::class.java).putExtra("kind", "series")) },
            "🔖  قائمتي" to { startActivity(Intent(this, BrowseActivity::class.java).putExtra("kind", "mylist")) },
            "🔍  بحث" to { startActivity(Intent(this, SearchActivity::class.java)) },
            "⚙️  الإعدادات" to { startActivity(Intent(this, SettingsActivity::class.java)) },
        )
        var first: View? = null
        items.forEach { (label, act) ->
            val t = tv(label, 19f, true).apply {
                setPadding(dp(18), dp(14), dp(18), dp(14)); tvFocus(10f, Color.TRANSPARENT, 0xFF2A2A33.toInt(), 1.03f)
                layoutParams = llp(dp(250), WRAP).apply { bottomMargin = dp(6) }
                setOnClickListener { act() }
            }
            if (first == null) first = t
            menu.addView(t)
        }
        h.addView(menu, llp(WRAP, MATCH))
        val scroll = ScrollView(this).apply { isFillViewport = true }
        rowsBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(24), dp(24), dp(24), dp(40)) }
        scroll.addView(rowsBox)
        h.addView(scroll, llp(0, MATCH, 1f))
        r.addView(h)
        setContentView(r)
        first?.requestFocus()
    }

    override fun onResume() { super.onResume(); if (::rowsBox.isInitialized) buildRows() }
    @Deprecated("") override fun onBackPressed() { finishAffinity() }

    private fun buildRows() {
        rowsBox.removeAllViews()
        // متابعة المشاهدة
        val pr = Store.progs()
        val cont = ArrayList<Pair<Vod, String>>()
        val seen = HashSet<String>()
        pr.keys().asSequence().map { it to pr.getJSONObject(it) }.sortedByDescending { it.second.optLong("at") }.forEach { (_, o) ->
            val kind = o.optString("kind"); val done = o.optDouble("dur", 1.0) - o.optDouble("pos") < 60
            if (kind == "movie" && !done) Repo.findVod("movie", o.optInt("id"))?.let { if (seen.add("m${it.id}")) cont.add(it to "كمّل · ${fmt((o.optDouble("dur") - o.optDouble("pos")).toLong())} باقي") }
            if (kind == "ep") Repo.findVod("series", o.optInt("sid"))?.let { if (seen.add("s${it.id}")) cont.add(it to "S${o.optString("season")} · E${o.optString("ep")}") }
        }
        if (cont.isNotEmpty()) addRow("متابعة المشاهدة", cont.take(20))
        val ml = Store.myList().mapNotNull { k -> val (kind, id) = k.split(":"); Repo.findVod(kind, id.toInt()) }
        if (ml.isNotEmpty()) addRow("قائمتي", ml.take(30).map { it to null })
        addRow("أفلام جديدة", Repo.movies.filter { it.ar }.sortedByDescending { it.added }.take(30).map { it to null })
        addRow("مسلسلات جديدة", Repo.series.filter { it.ar }.sortedByDescending { it.added }.take(30).map { it to null })
        addRow("🌙 أفلام عربية", Repo.movies.filter { it.region == "ar" }.sortedByDescending { it.added }.take(30).map { it to null })
        addRow("🌍 أجنبي مترجم", Repo.movies.filter { it.ar && it.region == "foreign" }.sortedByDescending { it.added }.take(30).map { it to null })
    }

    private fun addRow(title: String, list: List<Pair<Vod, String?>>) {
        rowsBox.addView(tv(title, 20f, true).apply { setPadding(dp(8), dp(14), 0, dp(4)) })
        val rv = RecyclerView(this).apply {
            layoutManager = LinearLayoutManager(context, LinearLayoutManager.HORIZONTAL, false)
            clipToPadding = false; clipChildren = false; setPadding(dp(4), 0, dp(4), 0)
            adapter = SimpleAdapter(list, { context.posterCard(dp(150), dp(220)) }, { v, (vod, sub), _ ->
                v.bindPoster(vod, sub)
                v.setOnClickListener { startActivity(Intent(this@HomeActivity, DetailActivity::class.java).putExtra("kind", vod.kind).putExtra("id", vod.id)) }
            })
        }
        rowsBox.addView(rv, llp(MATCH, WRAP))
    }
}

fun fmt(sec: Long): String { val s = maxOf(0, sec); val h = s / 3600; val m = (s % 3600) / 60; return if (h > 0) "${h}س ${m}د" else "${m}د" }

// ═════════ الإعدادات ═════════
class SettingsActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        val r = root()
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(60), dp(40), dp(60), dp(40)) }
        col.addView(tv("الإعدادات", 32f, true).apply { setPadding(0, 0, 0, dp(20)) })
        val a = Repo.acc
        col.addView(tv("الحساب: ${a?.user ?: ""}  —  ${a?.server ?: ""}", 16f, false, DIM, 2).apply { setPadding(0, 0, 0, dp(20)) })
        fun btn(label: String, f: (TextView) -> Unit): TextView = tv(label, 18f, true).apply {
            setPadding(dp(20), dp(16), dp(20), dp(16)); tvFocus(10f); layoutParams = llp(dp(560), WRAP).apply { bottomMargin = dp(10) }
            setOnClickListener { f(this) }
        }
        val first = btn("فتح التطبيق على آخر قناة: ${if (Store.openOnLive) "مشغّل ✓" else "مطفي"}") { v -> Store.openOnLive = !Store.openOnLive; v.text = "فتح التطبيق على آخر قناة: ${if (Store.openOnLive) "مشغّل ✓" else "مطفي"}" }
        col.addView(first)
        col.addView(btn("⟳  تحديث القوائم من السيرفر") { v ->
            v.text = "جاري التحديث…"
            Net.pool.execute { val ok = try { Repo.load(true); true } catch (e: Exception) { false }; ui { v.text = if (ok) "✓ تم التحديث" else "تعذّر التحديث" } }
        })
        col.addView(btn("🗑  مسح متابعة المشاهدة") { Repo.prefs.edit().remove("progs").apply(); it.text = "✓ انمسحت" })
        col.addView(btn("↩  تسجيل الخروج") { Repo.logout(); startActivity(Intent(this, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NEW_TASK)); finish() })
        r.addView(ScrollView(this).apply { addView(col) })
        setContentView(r)
        first.requestFocus()
    }
}
