package de.nordlicht.os.apps

import android.Manifest
import android.content.ContentUris
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Matrix
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.util.LruCache
import android.util.Size
import android.view.GestureDetector
import android.view.Gravity
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.ImageView
import android.widget.VideoView
import de.nordlicht.os.*
import java.util.concurrent.Executors

data class Media(val uri: Uri, val video: Boolean, val date: Long, val album: String, val name: String)

object MediaLib {
    fun perms(): Array<String> = if (Build.VERSION.SDK_INT >= 33)
        arrayOf(Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO)
    else arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)

    fun load(ctx: android.content.Context): List<Media> {
        val out = ArrayList<Media>()
        val uri = MediaStore.Files.getContentUri("external")
        val proj = arrayOf(MediaStore.Files.FileColumns._ID, MediaStore.Files.FileColumns.MEDIA_TYPE, MediaStore.Files.FileColumns.DATE_ADDED,
            MediaStore.MediaColumns.BUCKET_DISPLAY_NAME, MediaStore.MediaColumns.DISPLAY_NAME)
        val sel = "${MediaStore.Files.FileColumns.MEDIA_TYPE} IN (${MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE},${MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO})"
        try {
            ctx.contentResolver.query(uri, proj, sel, null, "${MediaStore.Files.FileColumns.DATE_ADDED} DESC")?.use { c ->
                while (c.moveToNext()) {
                    val video = c.getInt(1) == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO
                    val base = if (video) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                    out += Media(ContentUris.withAppendedId(base, c.getLong(0)), video, c.getLong(2) * 1000, c.getString(3) ?: "Sonstiges", c.getString(4) ?: "")
                }
            }
        } catch (_: Exception) {}
        return out
    }
}

/** Vorschaubilder im Hintergrund laden */
class Thumbs(private val ctx: android.content.Context) {
    private val cache = LruCache<Uri, Bitmap>(240)
    private val pool = Executors.newFixedThreadPool(3)
    private val main = Handler(Looper.getMainLooper())
    fun into(v: ImageView, uri: Uri, px: Int) {
        v.tag = uri
        cache.get(uri)?.let { v.setImageBitmap(it); return }
        v.setImageDrawable(null)
        pool.execute {
            val b = try { ctx.contentResolver.loadThumbnail(uri, Size(px, px), null) } catch (_: Exception) { null } ?: return@execute
            cache.put(uri, b)
            main.post { if (v.tag == uri) { v.setImageBitmap(b); v.alpha = 0f; v.animate().alpha(1f).setDuration(150).start() } }
        }
    }
    fun shutdown() = pool.shutdownNow()
}

class GalleryActivity : NordActivity() {
    override val appTitle = "Galerie"
    private var all: List<Media> = emptyList()
    private var tab = "alle"
    private var album: String? = null
    private lateinit var thumbs: Thumbs
    private val main = Handler(Looper.getMainLooper())

    override fun build() {
        thumbs = Thumbs(this)
        action("kamera") { startActivity(Intent(this, CameraActivity::class.java)) }
        // Bild direkt von einer anderen App geöffnet
        val data = intent?.data
        if (intent?.action == Intent.ACTION_VIEW && data != null) {
            val v = intent.type?.startsWith("video") == true
            viewer(listOf(Media(data, v, 0, "", data.lastPathSegment ?: "")), 0, standalone = true)
        }
    }

    override fun onResume() {
        super.onResume()
        if (intent?.action == Intent.ACTION_VIEW && intent?.data != null) return
        needPermission(MediaLib.perms(), "Nordlicht braucht Zugriff auf deine Fotos und Videos, um sie anzuzeigen.") { ok -> if (ok) reload() else render() }
    }

    override fun onDestroy() { thumbs.shutdown(); super.onDestroy() }

    private fun reload() = Thread { val l = MediaLib.load(this); main.post { all = l; render() } }.start()

    private fun render() {
        body.removeAllViews()
        val col = vbox()
        titleView.text = album ?: "Galerie"
        if (album == null) col.addView(tabs(listOf("alle" to "Alle", "alben" to "Alben", "videos" to "Videos"), tab) { tab = it; render() },
            lp().apply { setMargins(dpi(16), dpi(4), dpi(16), dpi(10)) })
        val list = when {
            album != null -> all.filter { it.album == album }
            tab == "videos" -> all.filter { it.video }
            else -> all
        }
        if (album == null && tab == "alben") col.addView(albums(), lp(MATCH, 0, 1f))
        else if (list.isEmpty()) col.addView(empty(if (all.isEmpty()) "Noch keine Fotos.\nTipp auf die Kamera oben rechts." else "Hier ist nichts.", "kamera"), lp(MATCH, 0, 1f))
        else col.addView(grid(list), lp(MATCH, 0, 1f))
        body.addView(col)
    }

    override fun onBackPressedNord() {
        if (overlay.back()) return
        if (album != null) { album = null; render(); return }
        finish()
    }

    private fun grid(list: List<Media>): View {
        val cols = 4
        val g = GridView(this).apply {
            numColumns = cols; horizontalSpacing = dpi(3); verticalSpacing = dpi(3)
            setPadding(dpi(6), 0, dpi(6), insetBottom + dpi(10)); clipToPadding = false
            selector = android.graphics.drawable.ColorDrawable(0)
        }
        val size = resources.displayMetrics.widthPixels / cols
        g.adapter = object : BaseAdapter() {
            override fun getCount() = list.size
            override fun getItem(p: Int) = list[p]
            override fun getItemId(p: Int) = p.toLong()
            override fun getView(p: Int, cv: View?, parent: ViewGroup?): View {
                val f = (cv as? FrameLayout) ?: FrameLayout(this@GalleryActivity).apply {
                    layoutParams = android.widget.AbsListView.LayoutParams(MATCH, size)
                    background = Nord.glass(this@GalleryActivity, 6f, 0); clipToOutline = true
                    addView(ImageView(this@GalleryActivity).apply { scaleType = ImageView.ScaleType.CENTER_CROP }, flp())
                    addView(GlyphView(this@GalleryActivity, "play", Nord.TEXT), flp(dpi(26), dpi(26), Gravity.BOTTOM or Gravity.END))
                }
                val m = list[p]
                thumbs.into(f.getChildAt(0) as ImageView, m.uri, size)
                f.getChildAt(1).visibility = if (m.video) View.VISIBLE else View.GONE
                return f
            }
        }
        g.setOnItemClickListener { _, _, p, _ -> viewer(list, p) }
        return g
    }

    private fun albums(): View {
        val groups = all.groupBy { it.album }.entries.sortedByDescending { it.value.size }
        val g = GridView(this).apply {
            numColumns = 2; horizontalSpacing = dpi(12); verticalSpacing = dpi(16)
            setPadding(dpi(16), 0, dpi(16), insetBottom + dpi(10)); clipToPadding = false
            selector = android.graphics.drawable.ColorDrawable(0)
        }
        val size = resources.displayMetrics.widthPixels / 2 - dpi(22)
        g.adapter = object : BaseAdapter() {
            override fun getCount() = groups.size
            override fun getItem(p: Int) = groups[p]
            override fun getItemId(p: Int) = p.toLong()
            override fun getView(p: Int, cv: View?, parent: ViewGroup?): View {
                val e = groups[p]
                val v = vbox()
                val img = ImageView(this@GalleryActivity).apply { scaleType = ImageView.ScaleType.CENTER_CROP; background = Nord.glass(this@GalleryActivity, 20f, 1); clipToOutline = true }
                v.addView(img, lp(MATCH, size))
                thumbs.into(img, e.value.first().uri, size)
                v.addView(text(e.key, 15f, Nord.TEXT, Nord.medium).oneLine(), lp().apply { topMargin = dpi(8) })
                v.addView(text("${e.value.size}", 13f, Nord.TEXT_DIM, Nord.light), lp())
                return v
            }
        }
        g.setOnItemClickListener { _, _, p, _ -> album = groups[p].key; render() }
        return g
    }

    /** Vollbild mit Wischen, Zoomen, Teilen, Löschen */
    private fun viewer(list: List<Media>, start: Int, standalone: Boolean = false) {
        var idx = start
        val page = FrameLayout(this).apply { setBackgroundColor(0xFF000000.toInt()) }
        val img = ZoomImage(this)
        val vid = VideoView(this)
        page.addView(img, flp()); page.addView(vid, flp(MATCH, MATCH, Gravity.CENTER))
        val bar = hbox().apply { gravity = Gravity.CENTER; setPadding(0, dpi(12), 0, insetBottom + dpi(16)) }
        val info = text("", 13f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER }
        fun show() {
            val m = list[idx]
            info.text = if (m.date > 0) java.text.SimpleDateFormat("d. MMMM yyyy · HH:mm", java.util.Locale.GERMAN).format(java.util.Date(m.date)) else m.name
            if (m.video) {
                img.visibility = View.GONE; vid.visibility = View.VISIBLE
                vid.setVideoURI(m.uri); vid.setOnPreparedListener { it.isLooping = true; vid.start() }
            } else {
                vid.stopPlayback(); vid.visibility = View.GONE; img.visibility = View.VISIBLE
                img.setImageDrawable(null)
                Thread {
                    val b = try { contentResolver.loadThumbnail(m.uri, Size(2400, 2400), null) } catch (_: Exception) {
                        try { contentResolver.openInputStream(m.uri)?.use { android.graphics.BitmapFactory.decodeStream(it, null, android.graphics.BitmapFactory.Options().apply { inSampleSize = 2 }) } } catch (_: Exception) { null }
                    }
                    main.post { img.setImageBitmap(b); img.reset() }
                }.start()
            }
        }
        img.onSwipe = { dir -> val n = idx + dir; if (n in list.indices) { idx = n; show() } }
        img.onTap = { bar.animate().alpha(if (bar.alpha > 0.5f) 0f else 1f).setDuration(150).start() }
        fun btn(glyph: String, label: String, go: () -> Unit) = vbox().apply {
            gravity = Gravity.CENTER
            addView(GlyphView(this@GalleryActivity, glyph, Nord.TEXT), lp(dpi(30), dpi(30)))
            addView(text(label, 11f, Nord.TEXT_DIM, Nord.light), lp(WRAP, WRAP))
            setOnClickListener { haptic(); go() }
        }
        val col = vbox()
        col.addView(info, lp().apply { bottomMargin = dpi(10) })
        bar.addView(btn("teilen", "Teilen") {
            val m = list[idx]
            startSafe(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(if (m.video) "video/*" else "image/*").putExtra(Intent.EXTRA_STREAM, m.uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Teilen"))
        }, lp(0, WRAP, 1f))
        bar.addView(btn("bild", "Hintergrund") {
            val m = list[idx]
            if (m.video) { overlay.toast("Nur bei Fotos"); return@btn }
            Thread {
                try {
                    contentResolver.openInputStream(m.uri)?.use { android.app.WallpaperManager.getInstance(this).setStream(it) }
                    main.post { overlay.toast("Als Hintergrund gesetzt") }
                } catch (e: Exception) { main.post { overlay.toast("Ging nicht: ${e.message}") } }
            }.start()
        }, lp(0, WRAP, 1f))
        if (!standalone) bar.addView(btn("muell", "Löschen") {
            try {
                val pi = MediaStore.createDeleteRequest(contentResolver, listOf(list[idx].uri))
                startIntentSenderForResult(pi.intentSender, 41, null, 0, 0, 0)
                overlay.back(); main.postDelayed({ reload() }, 1500)
            } catch (e: Exception) { overlay.toast("Löschen ging nicht") }
        }, lp(0, WRAP, 1f))
        col.addView(bar)
        col.background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.BOTTOM_TOP, intArrayOf(0xCC000000.toInt(), 0))
        page.addView(col, flp(MATCH, WRAP, Gravity.BOTTOM))
        page.addView(GlyphView(this, "x", Nord.TEXT).apply {
            setPadding(dpi(12), dpi(12), dpi(12), dpi(12))
            setOnClickListener { if (standalone) finish() else this@GalleryActivity.overlay.back() }
        }, flp(dpi(52), dpi(52), Gravity.TOP or Gravity.START).apply { topMargin = insetTop + dpi(8); marginStart = dpi(8) })
        overlay.page(page) { vid.stopPlayback(); if (standalone) finish() }
        show()
    }
}

/** Bild mit Zwei-Finger-Zoom, Doppeltipp und Wischen zum Blättern */
class ZoomImage(ctx: android.content.Context) : ImageView(ctx) {
    var onSwipe: (Int) -> Unit = {}
    var onTap: () -> Unit = {}
    private val m = Matrix()
    private var scale = 1f
    private val sg = ScaleGestureDetector(ctx, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScale(d: ScaleGestureDetector): Boolean {
            val f = d.scaleFactor; val ns = (scale * f).coerceIn(1f, 6f)
            m.postScale(ns / scale, ns / scale, d.focusX, d.focusY); scale = ns; imageMatrix = m; return true
        }
    })
    private val gd = GestureDetector(ctx, object : GestureDetector.SimpleOnGestureListener() {
        override fun onSingleTapConfirmed(e: MotionEvent): Boolean { onTap(); return true }
        override fun onDoubleTap(e: MotionEvent): Boolean {
            if (scale > 1.05f) reset() else { m.postScale(2.5f, 2.5f, e.x, e.y); scale = 2.5f; imageMatrix = m }; return true
        }
        override fun onScroll(a: MotionEvent?, b: MotionEvent, dx: Float, dy: Float): Boolean {
            if (scale > 1.05f) { m.postTranslate(-dx, -dy); imageMatrix = m }; return true
        }
        override fun onFling(a: MotionEvent?, b: MotionEvent, vx: Float, vy: Float): Boolean {
            if (scale <= 1.05f && kotlin.math.abs(vx) > kotlin.math.abs(vy) && kotlin.math.abs(vx) > 600) { onSwipe(if (vx < 0) 1 else -1); return true }
            return false
        }
    })
    init { scaleType = ScaleType.MATRIX }
    fun reset() {
        val d = drawable ?: return
        if (width == 0) { post { reset() }; return }
        val s = minOf(width.toFloat() / d.intrinsicWidth, height.toFloat() / d.intrinsicHeight)
        m.reset(); m.postScale(s, s); m.postTranslate((width - d.intrinsicWidth * s) / 2, (height - d.intrinsicHeight * s) / 2)
        scale = 1f; imageMatrix = m
    }
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { super.onSizeChanged(w, h, ow, oh); reset() }
    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean { sg.onTouchEvent(e); if (!sg.isInProgress) gd.onTouchEvent(e); return true }
}
