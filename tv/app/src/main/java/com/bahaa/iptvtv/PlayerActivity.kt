package com.bahaa.iptvtv

import android.app.Activity
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionParameters
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.PlayerView
import org.json.JSONObject

// ═════════ مشغّل الأفلام والحلقات ═════════
// أزرار ExoPlayer الافتراضية (فيها ⚙️ للصوت والترجمة والسرعة) + كمّل من وين وقفت + الحلقة التالية + تخطّي المقدمة
class PlayerActivity : Activity() {
    private lateinit var player: ExoPlayer
    private lateinit var pv: PlayerView
    private lateinit var skipBtn: TextView
    private lateinit var nextCard: LinearLayout
    private lateinit var titleTv: TextView
    private var urls = arrayListOf<String>(); private var titles = arrayListOf<String>(); private var keys = arrayListOf<String>(); private var metas = arrayListOf<String>()
    private var index = 0
    private var skipFrom = -1L; private var skipped = false; private var ncHidden = false

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Repo.init(this)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val ix = intent
        if (ix.hasExtra("urls")) {
            urls = ix.getStringArrayListExtra("urls")!!; titles = ix.getStringArrayListExtra("titles")!!; keys = ix.getStringArrayListExtra("keys")!!; metas = ix.getStringArrayListExtra("metas")!!
            index = ix.getIntExtra("index", 0)
        } else {
            urls = arrayListOf(ix.getStringExtra("url")!!); titles = arrayListOf(ix.getStringExtra("title") ?: ""); keys = arrayListOf(ix.getStringExtra("key") ?: ""); metas = arrayListOf(ix.getStringExtra("meta") ?: "{}")
        }
        val r = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        val http = DefaultHttpDataSource.Factory().setUserAgent(UA).setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(15000).setReadTimeoutMs(20000)
        // فك ترميز بالهاردوير، ولو ما في: البرمجي كاحتياط
        val rf = DefaultRenderersFactory(this).setEnableDecoderFallback(true).setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER)
        player = ExoPlayer.Builder(this, rf).setMediaSourceFactory(DefaultMediaSourceFactory(http)).setSeekBackIncrementMs(10000).setSeekForwardIncrementMs(10000).build()
        // الترجمة والصوت العربي أول إذا موجود
        player.trackSelectionParameters = player.trackSelectionParameters.buildUpon().setPreferredTextLanguages("ar", "en").setPreferredAudioLanguages("ar", "en").setSelectUndeterminedTextLanguage(true).build()
        pv = PlayerView(this).apply {
            player = this@PlayerActivity.player; useController = true; controllerShowTimeoutMs = 3500; setShowSubtitleButton(true)
            setShowNextButton(urls.size > 1); setShowPreviousButton(urls.size > 1); setShowFastForwardButton(true); setShowRewindButton(true)
        }
        r.addView(pv, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        titleTv = tv("", 22f, true).apply { setPadding(dp(40), dp(28), dp(40), dp(10)); setShadowLayer(8f, 0f, 2f, Color.BLACK) }
        r.addView(titleTv, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP))
        pv.setControllerVisibilityListener(PlayerView.ControllerVisibilityListener { vis -> titleTv.visibility = vis })

        skipBtn = tv("تخطّي المقدمة  ⏭", 18f, true).apply {
            setPadding(dp(24), dp(14), dp(24), dp(14)); tvFocus(10f, 0xDD141414.toInt(), Color.WHITE, 1.05f); visibility = View.GONE
            setOnClickListener { player.seekTo(player.currentPosition + 85_000); skipped = true; visibility = View.GONE; pv.requestFocus() }
        }
        r.addView(skipBtn, FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.END).apply { setMargins(0, 0, dp(50), dp(130)) })
        nextCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(16), dp(20), dp(16)); tvFocus(12f, 0xEE141414.toInt(), 0xFF2A2A33.toInt(), 1.04f); visibility = View.GONE
            addView(tv("الحلقة التالية  ▶", 14f, true, DIM)); addView(tv("", 17f, true, Color.WHITE, 2).apply { id = 9; setPadding(0, dp(6), 0, 0) })
            setOnClickListener { playIndex(index + 1, 0) }
        }
        r.addView(nextCard, FrameLayout.LayoutParams(dp(380), FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.END).apply { setMargins(0, 0, dp(50), dp(130)) })
        setContentView(r)

        player.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(state: Int) { if (state == Player.STATE_ENDED) { save(true); if (index + 1 < urls.size) playIndex(index + 1, 0) else finish() } }
            override fun onPlayerError(error: PlaybackException) { toast("ما اشتغل: ${error.errorCodeName}") }
        })
        playIndex(index, ix.getLongExtra("start", 0L))
        main.postDelayed(tickR, 1000)
    }

    private fun playIndex(i: Int, startMs: Long) {
        if (i < 0 || i >= urls.size) return
        if (i != index) save(false)
        index = i; skipFrom = -1; skipped = false; ncHidden = false
        nextCard.visibility = View.GONE; skipBtn.visibility = View.GONE
        titleTv.text = titles[i]
        player.setMediaItem(MediaItem.fromUri(Uri.parse(urls[i])), startMs)
        player.prepare(); player.playWhenReady = true
    }

    private fun save(done: Boolean) {
        val k = keys.getOrNull(index) ?: return
        if (k.isEmpty()) return
        val dur = player.duration; val pos = player.currentPosition
        if (dur <= 0 || dur == C.TIME_UNSET) return
        val o = try { JSONObject(metas[index]) } catch (e: Exception) { JSONObject() }
        o.put("pos", (if (done) dur else pos) / 1000.0).put("dur", dur / 1000.0)
        Store.saveProg(k, o)
    }

    private val tickR = object : Runnable {
        override fun run() {
            val dur = player.duration; val pos = player.currentPosition
            val isEp = metas.getOrNull(index)?.contains("\"ep\"") == true
            if (isEp && dur > 0 && !skipped) {
                if (pos > 3000 && pos < 240_000 && skipFrom < 0) skipFrom = pos
                val show = skipFrom in 0L..120_000L && pos - skipFrom < 10_000
                if (show && skipBtn.visibility != View.VISIBLE) { skipBtn.visibility = View.VISIBLE }
                if (!show && skipBtn.visibility == View.VISIBLE) skipBtn.visibility = View.GONE
                if (skipFrom >= 0 && pos - skipFrom >= 10_000) skipped = true
            }
            val showNc = index + 1 < urls.size && dur > 300_000 && dur - pos in 1L..40_000L && !ncHidden
            if (showNc && nextCard.visibility != View.VISIBLE) { nextCard.findViewById<TextView>(9).text = titles[index + 1]; nextCard.visibility = View.VISIBLE }
            if (!showNc && nextCard.visibility == View.VISIBLE) nextCard.visibility = View.GONE
            if (System.currentTimeMillis() % 10000 < 1000) save(false)
            main.postDelayed(this, 1000)
        }
    }

    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        if (e.action == KeyEvent.ACTION_DOWN) {
            val ctrl = pv.isControllerFullyVisible
            when (e.keyCode) {
                KeyEvent.KEYCODE_MEDIA_NEXT -> { playIndex(index + 1, 0); return true }
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> { playIndex(index - 1, 0); return true }
                KeyEvent.KEYCODE_DPAD_RIGHT -> if (!ctrl && skipBtn.visibility != View.VISIBLE && nextCard.visibility != View.VISIBLE) { player.seekTo(player.currentPosition + 10_000); pv.showController(); return true }
                KeyEvent.KEYCODE_DPAD_LEFT -> if (!ctrl && skipBtn.visibility != View.VISIBLE && nextCard.visibility != View.VISIBLE) { player.seekTo((player.currentPosition - 10_000).coerceAtLeast(0)); pv.showController(); return true }
                KeyEvent.KEYCODE_DPAD_DOWN -> {
                    if (skipBtn.visibility == View.VISIBLE && !skipBtn.hasFocus()) { skipBtn.requestFocus(); return true }
                    if (nextCard.visibility == View.VISIBLE && !nextCard.hasFocus()) { nextCard.requestFocus(); return true }
                }
                KeyEvent.KEYCODE_BACK -> if (nextCard.hasFocus()) { ncHidden = true; nextCard.visibility = View.GONE; pv.requestFocus(); return true }
            }
        }
        return super.dispatchKeyEvent(e)
    }

    override fun onPause() { super.onPause(); save(false); player.pause() }
    override fun onDestroy() { super.onDestroy(); main.removeCallbacks(tickR); player.release() }
}
