package com.bahaa.iptvtv

import android.content.Context
import android.content.SharedPreferences
import android.util.Base64
import android.util.JsonReader
import android.util.JsonToken
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.Executors

const val UA = "VLC/3.0.20 LibVLC/3.0.20"
const val TMDB_KEY = "9fe2ff257906c36b801a9c897c506cea"

data class Account(val server: String, val user: String, val pass: String)
data class Cat(val id: String, val name: String)
data class Live(val id: Int, val raw: String, val title: String, val logo: String, val cat: String, val ar: Boolean, val archive: Boolean) { var num = 0 }
data class Vod(
    val id: Int, val kind: String, val raw: String, val title: String, val img: String, val cat: String,
    val ext: String, val rating: Float, val added: Long, val ar: Boolean, val year: String, val region: String
)
data class Epg(val title: String, val desc: String, val start: Long, val end: Long)

// ───── تنظيف الأسماء والتصنيف (نفس منطق الآيفون) ─────
object Names {
    private val prefix = Regex("^\\s*([A-Z0-9][A-Z0-9\\-]{1,9})\\s*(\\||:|\\s-\\s)\\s*")
    private val arRe = Regex("(^|[^A-Z])(AR|ARAB|ARABIC)([^A-Z]|$)|عرب", RegexOption.IGNORE_CASE)
    private val arabic = Regex("[\\u0600-\\u06FF]")
    private val indian = Regex("hindi|india|bollywood|tamil|telugu|malayalam|هندي|بوليود", RegexOption.IGNORE_CASE)
    private val anime = Regex("anime|انمي|أنمي|كرتون|cartoon", RegexOption.IGNORE_CASE)
    private val arabCat = Regex("عرب|خليج|مصر|سوري|لبنان|أردن|اردن|عراق|مغرب|تونس|جزائر|سعود|كويت|رمضان|شامي|arab|khaleej|egypt|syria|ramadan", RegexOption.IGNORE_CASE)
    private val foreignCat = Regex("مترجم|أجنب|اجنب|foreign|sub|dub|مدبلج|english|netflix|hbo|disney|apple|amazon|marvel|turk|ترك|korea|كوري|hindi|هندي|anime|انمي", RegexOption.IGNORE_CASE)
    private val sep = Regex("^\\s*[#=\\-*]{3,}")

    fun clean(n: String): String {
        val m = prefix.find(n)
        val s = (if (m != null) n.substring(m.range.last + 1) else n).replace("#", "").replace(Regex("\\s{2,}"), " ").trim()
        return s.ifEmpty { n }
    }
    fun pretty(n: String) = clean(n).replace(Regex("\\s*\\(\\d{4}\\)\\s*$"), "").trim()
    fun isAr(n: String) = arRe.containsMatchIn(n)
    fun isSep(n: String) = sep.containsMatchIn(n)
    fun hasArabic(n: String) = arabic.containsMatchIn(n)
    fun region(name: String, cat: String): String = when {
        anime.containsMatchIn(cat) || anime.containsMatchIn(name) -> "anime"
        indian.containsMatchIn(cat) || indian.containsMatchIn(name) -> "indian"
        arabic.containsMatchIn(name.replace(Regex("مترجم|مدبلج|عربي|دبلجة"), "")) || (arabCat.containsMatchIn(cat) && !foreignCat.containsMatchIn(cat)) -> "ar"
        else -> "foreign"
    }
    fun year(raw: String, y: String?): String = y?.takeIf { it.length == 4 } ?: Regex("\\((\\d{4})\\)").find(raw)?.groupValues?.get(1) ?: ""
    fun norm(s: String) = s.lowercase().replace(Regex("\\(.*?\\)"), "").replace(Regex("[^a-z0-9\\u0600-\\u06FF]+"), " ").trim()
}

// ───── الاتصال ─────
object Net {
    val pool = Executors.newFixedThreadPool(4)
    fun open(url: String, timeout: Int = 25000): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = timeout; c.readTimeout = timeout
        c.setRequestProperty("User-Agent", UA)
        c.instanceFollowRedirects = true
        return c
    }
    fun text(url: String, timeout: Int = 25000): String = open(url, timeout).let { c -> try { c.inputStream.bufferedReader().readText() } finally { c.disconnect() } }
    fun enc(s: String): String = URLEncoder.encode(s, "UTF-8")
}

object Xtream {
    fun base(a: Account) = "${a.server}/player_api.php?username=${Net.enc(a.user)}&password=${Net.enc(a.pass)}"
    fun liveUrl(a: Account, id: Int, ts: Boolean = false) = "${a.server}/live/${a.user}/${a.pass}/$id.${if (ts) "ts" else "m3u8"}"
    fun vodUrl(a: Account, id: Int, ext: String) = "${a.server}/movie/${a.user}/${a.pass}/$id.${ext.ifEmpty { "mp4" }}"
    fun epUrl(a: Account, id: String, ext: String) = "${a.server}/series/${a.user}/${a.pass}/$id.${ext.ifEmpty { "mp4" }}"
    fun login(a: Account): Boolean = try { JSONObject(Net.text(base(a))).optJSONObject("user_info")?.optInt("auth", 0) == 1 } catch (e: Exception) { false }
    fun shortEpg(a: Account, id: Int, limit: Int = 8): List<Epg> = try {
        val arr = JSONObject(Net.text("${base(a)}&action=get_short_epg&stream_id=$id&limit=$limit", 12000)).optJSONArray("epg_listings") ?: JSONArray()
        (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            Epg(b64(o.optString("title")), b64(o.optString("description")), o.optString("start_timestamp").toLongOrNull() ?: 0, o.optString("stop_timestamp").toLongOrNull() ?: 0)
        }
    } catch (e: Exception) { emptyList() }
    fun b64(s: String): String = try { String(Base64.decode(s, Base64.DEFAULT), Charsets.UTF_8) } catch (e: Exception) { s }
}

// قارئ JSON سريع للقوائم الكبيرة (عشرات آلاف العناصر)
object Parse {
    private fun str(r: JsonReader): String? = when (r.peek()) {
        JsonToken.NULL -> { r.nextNull(); null }
        JsonToken.BEGIN_ARRAY, JsonToken.BEGIN_OBJECT -> { r.skipValue(); null }
        JsonToken.BOOLEAN -> r.nextBoolean().toString()
        else -> r.nextString()
    }
    fun objects(input: InputStream, onObj: (Map<String, String>) -> Unit) {
        val r = JsonReader(InputStreamReader(input, Charsets.UTF_8))
        r.isLenient = true
        if (r.peek() != JsonToken.BEGIN_ARRAY) { r.skipValue(); return }
        r.beginArray()
        while (r.hasNext()) {
            if (r.peek() != JsonToken.BEGIN_OBJECT) { r.skipValue(); continue }
            r.beginObject()
            val m = HashMap<String, String>(16)
            while (r.hasNext()) { val k = r.nextName(); val v = str(r); if (v != null) m[k] = v }
            r.endObject()
            onObj(m)
        }
        r.endArray()
    }
}

// ═════════ البيانات بالذاكرة ═════════
object Repo {
    lateinit var app: Context
    lateinit var prefs: SharedPreferences
    var acc: Account? = null
    var liveCats = listOf<Cat>(); var live = listOf<Live>()
    var vodCats = listOf<Cat>(); var movies = listOf<Vod>()
    var serCats = listOf<Cat>(); var series = listOf<Vod>()
    var loaded = false
    val liveById = HashMap<Int, Live>()

    fun init(c: Context) {
        if (::app.isInitialized) return
        app = c.applicationContext
        prefs = app.getSharedPreferences("iptv", Context.MODE_PRIVATE)
        val s = prefs.getString("server", null)
        if (s != null) acc = Account(s, prefs.getString("user", "")!!, prefs.getString("pass", "")!!)
    }
    fun saveAccount(a: Account) { acc = a; prefs.edit().putString("server", a.server).putString("user", a.user).putString("pass", a.pass).apply() }
    fun logout() { acc = null; loaded = false; prefs.edit().remove("server").remove("user").remove("pass").apply(); cacheDir().deleteRecursively() }

    private fun cacheDir() = File(app.filesDir, "cache").apply { mkdirs() }
    private val actions = listOf("get_live_categories", "get_live_streams", "get_vod_categories", "get_vod_streams", "get_series_categories", "get_series")

    // تحميل: من الكاش إذا عمره أقل من ١٢ ساعة، وإلا من السيرفر
    fun load(force: Boolean = false) {
        val a = acc ?: return
        val dir = cacheDir()
        val fresh = !force && System.currentTimeMillis() - prefs.getLong("cacheAt", 0) < 12 * 3600_000L && actions.all { File(dir, "$it.json").exists() }
        if (!fresh) {
            actions.forEach { act ->
                val c = Net.open("${Xtream.base(a)}&action=$act", 60000)
                try { c.inputStream.use { inp -> File(dir, "$act.tmp").outputStream().use { inp.copyTo(it) } } } finally { c.disconnect() }
                File(dir, "$act.tmp").renameTo(File(dir, "$act.json"))
            }
            prefs.edit().putLong("cacheAt", System.currentTimeMillis()).apply()
        }
        fun cats(act: String): List<Cat> {
            val out = ArrayList<Cat>()
            File(dir, "$act.json").inputStream().use { Parse.objects(it) { m -> val n = m["category_name"] ?: ""; if (!Names.isSep(n)) out.add(Cat(m["category_id"] ?: "", n)) } }
            return out.sortedByDescending { if (Names.isAr(it.name)) 1 else 0 }
        }
        val lc = cats("get_live_categories"); val vc = cats("get_vod_categories"); val sc = cats("get_series_categories")
        val lcn = lc.associate { it.id to it.name }; val vcn = vc.associate { it.id to it.name }; val scn = sc.associate { it.id to it.name }
        val lv = ArrayList<Live>(20000)
        File(dir, "get_live_streams.json").inputStream().use {
            Parse.objects(it) { m ->
                val raw = m["name"] ?: return@objects
                if (Names.isSep(raw)) return@objects
                val cat = m["category_id"] ?: ""
                lv.add(Live(m["stream_id"]?.toIntOrNull() ?: return@objects, raw, Names.clean(raw), m["stream_icon"] ?: "", cat,
                    Names.isAr(lcn[cat] ?: "") || Names.isAr(raw) || Names.hasArabic(raw), (m["tv_archive"] ?: "0") == "1"))
            }
        }
        fun vods(act: String, kind: String, names: Map<String, String>): List<Vod> {
            val out = ArrayList<Vod>(30000)
            File(dir, "$act.json").inputStream().use {
                Parse.objects(it) { m ->
                    val raw = (m["name"] ?: "").trim()
                    val id = (if (kind == "series") m["series_id"] else m["stream_id"])?.toIntOrNull() ?: return@objects
                    val cat = m["category_id"] ?: ""; val cn = names[cat] ?: ""
                    out.add(Vod(id, kind, raw, Names.pretty(raw), m["stream_icon"] ?: m["cover"] ?: "", cat, m["container_extension"] ?: "",
                        m["rating"]?.toFloatOrNull() ?: 0f, (m["added"] ?: m["last_modified"])?.toLongOrNull() ?: 0L,
                        Names.isAr(cn) || Names.isAr(raw) || Names.hasArabic(raw), Names.year(raw, m["year"] ?: m["releaseDate"]?.take(4)), Names.region(raw, cn)))
                }
            }
            return out.sortedByDescending { if (it.ar) 1 else 0 }
        }
        val mv = vods("get_vod_streams", "movie", vcn); val sr = vods("get_series", "series", scn)
        // ترتيب القنوات حسب الأقسام (العربي أول) وترقيمها
        val order = lc.withIndex().associate { it.value.id to it.index }
        val sortedLive = lv.sortedWith(compareBy<Live> { order[it.cat] ?: 9999 }.thenByDescending { if (it.ar) 1 else 0 })
        sortedLive.forEachIndexed { i, l -> l.num = i + 1 }
        liveCats = lc; live = sortedLive; vodCats = vc; movies = mv; serCats = sc; series = sr
        liveById.clear(); sortedLive.forEach { liveById[it.id] = it }
        loaded = true
    }

    fun liveIn(cat: String): List<Live> = when (cat) {
        "__fav" -> Store.favs().mapNotNull { liveById[it] }
        "__recent" -> Store.recent().mapNotNull { liveById[it] }
        "__all" -> live
        else -> live.filter { it.cat == cat }
    }
    fun findVod(kind: String, id: Int) = (if (kind == "movie") movies else series).firstOrNull { it.id == id }
}

// ═════════ التخزين (المفضلة، المتابعة، قائمتي) ═════════
object Store {
    private val p get() = Repo.prefs
    private fun ints(k: String) = p.getString(k, "")!!.split(",").mapNotNull { it.toIntOrNull() }
    private fun putInts(k: String, l: List<Int>) = p.edit().putString(k, l.joinToString(",")).apply()
    fun favs() = ints("favs")
    fun toggleFav(id: Int): Boolean { val f = favs().toMutableList(); val on = !f.remove(id); if (on) f.add(id); putInts("favs", f); return on }
    fun recent() = ints("recent")
    fun pushRecent(id: Int) { val r = recent().toMutableList(); r.remove(id); r.add(0, id); putInts("recent", r.take(30)) }
    var lastChannel: Int
        get() = p.getInt("lastCh", -1)
        set(v) { p.edit().putInt("lastCh", v).apply() }
    var openOnLive: Boolean
        get() = p.getBoolean("openLive", true)
        set(v) { p.edit().putBoolean("openLive", v).apply() }

    // قائمتي: "movie:ID" / "series:ID"
    fun myList(): List<String> = p.getString("mylist", "")!!.split("|").filter { it.isNotEmpty() }
    fun inList(kind: String, id: Int) = myList().contains("$kind:$id")
    fun toggleList(kind: String, id: Int): Boolean { val l = myList().toMutableList(); val k = "$kind:$id"; val on = !l.remove(k); if (on) l.add(0, k); p.edit().putString("mylist", l.joinToString("|")).apply(); return on }

    // المتابعة: key -> {pos,dur,at,title,img,kind,id,sid,season,ep,ext}
    fun progs(): JSONObject = try { JSONObject(p.getString("progs", "{}")!!) } catch (e: Exception) { JSONObject() }
    fun prog(key: String): JSONObject? = progs().optJSONObject(key)
    fun saveProg(key: String, o: JSONObject) { val all = progs(); o.put("at", System.currentTimeMillis()); all.put(key, o); p.edit().putString("progs", all.toString()).apply() }
    fun removeProg(key: String) { val all = progs(); all.remove(key); p.edit().putString("progs", all.toString()).apply() }
}
