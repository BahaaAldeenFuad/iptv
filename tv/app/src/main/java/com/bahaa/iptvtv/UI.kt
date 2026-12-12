package com.bahaa.iptvtv

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.recyclerview.widget.RecyclerView
import coil.load

// أدوات صغيرة لبناء الواجهة بالكود (بدون ملفات XML)
const val RED = 0xFFE50914.toInt()
const val BG = 0xFF0B0B0F.toInt()
const val CARD = 0xFF1C1C22.toInt()
const val DIM = 0xFF9A9AA5.toInt()

fun Context.dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()
fun Context.dpf(v: Float): Float = v * resources.displayMetrics.density

fun Context.tv(text: String = "", size: Float = 16f, bold: Boolean = false, color: Int = Color.WHITE, lines: Int = 1): TextView =
    TextView(this).apply {
        this.text = text; textSize = size; setTextColor(color)
        if (bold) typeface = Typeface.DEFAULT_BOLD
        if (lines > 0) { maxLines = lines; ellipsize = android.text.TextUtils.TruncateAt.END }
        includeFontPadding = false
    }

fun round(color: Int, radius: Float, stroke: Int = 0, strokeColor: Int = Color.TRANSPARENT) = GradientDrawable().apply {
    setColor(color); cornerRadius = radius; if (stroke > 0) setStroke(stroke, strokeColor)
}

fun Context.toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

fun lp(w: Int, h: Int) = ViewGroup.LayoutParams(w, h)
fun llp(w: Int, h: Int, weight: Float = 0f) = LinearLayout.LayoutParams(w, h, weight)
const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

// شكل التركيز بالريموت: تكبير خفيف + إطار أبيض
fun View.tvFocus(radius: Float = 12f, normal: Int = CARD, focused: Int = 0xFF2E2E38.toInt(), scale: Float = 1.06f) {
    isFocusable = true; isFocusableInTouchMode = false; isClickable = true
    val r = context.dpf(radius)
    background = round(normal, r)
    setOnFocusChangeListener { v, has ->
        v.background = if (has) round(focused, r, context.dp(3), Color.WHITE) else round(normal, r)
        v.animate().scaleX(if (has) scale else 1f).scaleY(if (has) scale else 1f).setDuration(120).start()
        if (has) v.elevation = 8f else v.elevation = 0f
    }
}

fun ImageView.img(url: String?) {
    if (url.isNullOrEmpty()) { setImageDrawable(null); return }
    load(url) { crossfade(false); allowHardware(true) }
}

// محوّل بسيط لأي قائمة
class SimpleAdapter<T>(
    var items: List<T>,
    private val create: (ViewGroup) -> View,
    private val bind: (View, T, Int) -> Unit,
) : RecyclerView.Adapter<RecyclerView.ViewHolder>() {
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int) = object : RecyclerView.ViewHolder(create(parent)) {}
    override fun getItemCount() = items.size
    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) = bind(holder.itemView, items[position], position)
    fun set(l: List<T>) { items = l; notifyDataSetChanged() }
}

// بطاقة بوستر (أفلام/مسلسلات)
fun Context.posterCard(w: Int, h: Int): FrameLayout = FrameLayout(this).apply {
    layoutParams = RecyclerView.LayoutParams(w, WRAP).apply { setMargins(dp(8), dp(10), dp(8), dp(10)) }
    tvFocus(10f, CARD)
    val col = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
    val im = ImageView(context).apply { id = 1; scaleType = ImageView.ScaleType.CENTER_CROP; layoutParams = llp(MATCH, h) }
    val ph = tv("", 13f, true, 0xFFCCCCCC.toInt(), 3).apply { id = 4; gravity = Gravity.CENTER; setPadding(dp(8), 0, dp(8), 0) }
    val top = FrameLayout(context).apply { layoutParams = llp(MATCH, h); addView(ph, FrameLayout.LayoutParams(MATCH, MATCH)); addView(im, FrameLayout.LayoutParams(MATCH, MATCH)) }
    col.addView(top)
    col.addView(tv("", 13f, true, Color.WHITE, 1).apply { id = 2; setPadding(dp(8), dp(6), dp(8), 0) })
    col.addView(tv("", 11f, false, DIM, 1).apply { id = 3; setPadding(dp(8), dp(2), dp(8), dp(8)) })
    addView(col)
    clipToOutline = true
}
fun View.bindPoster(v: Vod, sub: String? = null) {
    findViewById<ImageView>(1).img(v.img)
    findViewById<TextView>(4).text = v.title
    findViewById<TextView>(2).text = v.title
    findViewById<TextView>(3).text = sub ?: listOf(v.year, if (v.rating > 0) "★ %.1f".format(v.rating) else "", if (v.ar && v.region != "ar") "مترجم" else "").filter { it.isNotEmpty() }.joinToString("  ·  ")
}

fun Activity.root(): FrameLayout = FrameLayout(this).apply { setBackgroundColor(BG); layoutParams = lp(MATCH, MATCH) }

// تركيز موثوق على عنصر بقائمة بعد ما تنرسم (أول مرة ممكن يكون لسا مش موجود)
fun focusWhenReady(rv: RecyclerView, pos: Int, tries: Int = 10) {
    if (rv.adapter == null || rv.adapter!!.itemCount == 0) return
    val p = pos.coerceIn(0, rv.adapter!!.itemCount - 1)
    val vh = rv.findViewHolderForAdapterPosition(p)
    if (vh != null) { vh.itemView.requestFocus(); return }
    rv.scrollToPosition(p)
    if (tries > 0) rv.postDelayed({ focusWhenReady(rv, p, tries - 1) }, 60)
}
