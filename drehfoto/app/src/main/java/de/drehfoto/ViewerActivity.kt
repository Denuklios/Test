package de.drehfoto

import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import de.drehfoto.Ui.button
import de.drehfoto.Ui.card
import de.drehfoto.Ui.dp
import de.drehfoto.Ui.hbox
import de.drehfoto.Ui.rowButton
import de.drehfoto.Ui.text
import de.drehfoto.Ui.vbox
import kotlin.math.abs
import kotlin.math.min

/** Ansicht eines Gegenstands: drehen, hochladen, Link/Einbau-Code. */
class ViewerActivity : Activity() {
    private lateinit var obj: Obj
    private lateinit var spin: SpinView
    private lateinit var content: LinearLayout
    private var uploading = false
    private var uploadErr: String? = null
    private var progress: ProgressBar? = null
    private var progressText: TextView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        obj = Store.load(this, intent.getStringExtra("id") ?: "") ?: run { finish(); return }
        val scroll = ScrollView(this)
        val root = vbox(16)
        scroll.addView(root)
        spin = SpinView(this)
        val side = resources.displayMetrics.widthPixels - dp(32)
        root.addView(spin, LinearLayout.LayoutParams(side, side).apply { bottomMargin = dp(8) })
        root.addView(text(if (obj.rings.size > 1) "Zum Drehen wischen · hoch/runter = Ansicht von oben" else "Zum Drehen wischen", 13f, Ui.MUTED).apply {
            gravity = Gravity.CENTER; setPadding(0, 0, 0, dp(12))
        })
        content = vbox()
        root.addView(content)
        setContentView(scroll)
        Thread {
            val maxSide = if (obj.frames > 48) 480 else min(side, 720)
            val rings = obj.rings.mapIndexed { r, n -> (0 until n).mapNotNull { Bilder.loadScaled(Store.frame(this, obj.id, r, it), maxSide) } }
            runOnUiThread { spin.setFrames(rings) }
        }.start()
        refresh()
        if (intent.getBooleanExtra("upload", false) && !obj.isUploaded) upload()
    }

    override fun onDestroy() { spin.stop(); super.onDestroy() }

    private fun refresh() {
        content.removeAllViews()
        val head = card()
        head.addView(text(obj.name, 22f, Ui.TEXT, bold = true).apply { setOnClickListener { rename() } })
        head.addView(text("${obj.frames} Bilder · ${Modus.entries.firstOrNull { it.name == obj.modus }?.titel ?: ""}" +
            if (obj.rings.size > 1) " · 2 Runden" else "", 14f, Ui.MUTED))
        content.addView(head)

        val web = card()
        when {
            uploading -> {
                web.addView(text("⬆ Wird hochgeladen …", 17f, Ui.TEXT, bold = true))
                progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = obj.frames }
                web.addView(progress)
                progressText = text("", 13f, Ui.MUTED); web.addView(progressText)
            }
            obj.isUploaded -> {
                web.addView(text("✓ Online – auf der Website drehbar", 17f, Ui.OK, bold = true))
                web.addView(text(Uploader.viewUrl(obj.id), 13f, Ui.MUTED).apply { setTextIsSelectable(true) })
                val r1 = hbox()
                r1.addView(rowButton("Link teilen", primary = true) { share() })
                r1.addView(rowButton("Ansehen") { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Uploader.viewUrl(obj.id)))) })
                web.addView(r1)
                web.addView(button("Einbau-Code für die Website kopieren") {
                    copy("Einbau-Code", Uploader.embedCode(obj.id))
                    AlertDialog.Builder(this).setTitle("Einbau-Code kopiert")
                        .setMessage("Einfach in die Produktseite einfügen:\n\n${Uploader.embedCode(obj.id)}\n\n" +
                            "Geht es nur mit einem iframe (z. B. Shop-Baukasten), dann lange hier drücken für die iframe-Variante.")
                        .setPositiveButton("OK", null)
                        .setNeutralButton("iframe kopieren") { _, _ -> copy("iframe", Uploader.iframeCode(obj.id)) }
                        .show()
                })
            }
            else -> {
                if (uploadErr != null) {
                    web.addView(text("⚠ Hochladen hat nicht geklappt", 17f, Ui.WARN, bold = true))
                    web.addView(text(uploadErr!!, 13f, Ui.MUTED))
                } else {
                    web.addView(text(if (obj.uploadedAt > 0) "Geändert – noch nicht online" else "Noch nicht online", 17f, Ui.TEXT, bold = true))
                    web.addView(text("Lädt die Bilder auf wunsch-fabrik.dk. Danach gibt es einen Link und einen Einbau-Code für die Website.", 13f, Ui.MUTED))
                }
                web.addView(button(if (uploadErr != null) "Nochmal versuchen" else "Hochladen", primary = true) { upload() })
            }
        }
        content.addView(web)

        val more = card()
        val r2 = hbox()
        r2.addView(rowButton("Umbenennen") { rename() })
        r2.addView(rowButton("Löschen") { delete() })
        more.addView(r2)
        content.addView(more)
    }

    private fun upload() {
        if (uploading) return
        uploading = true; uploadErr = null
        refresh()
        Thread {
            try {
                Uploader.upload(this, obj) { done, total ->
                    runOnUiThread { progress?.progress = done; progressText?.text = "Bild $done von $total" }
                }
                runOnUiThread { uploading = false; refresh(); Toast.makeText(this, "Online!", Toast.LENGTH_SHORT).show() }
            } catch (e: Exception) {
                runOnUiThread { uploading = false; uploadErr = e.message ?: e.toString(); refresh() }
            }
        }.start()
    }

    private fun share() {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"; putExtra(Intent.EXTRA_TEXT, "${obj.name} – rundherum ansehen: ${Uploader.viewUrl(obj.id)}")
        }, "Link teilen"))
    }

    private fun copy(label: String, s: String) {
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(label, s))
        Toast.makeText(this, "$label kopiert", Toast.LENGTH_SHORT).show()
    }

    private fun rename() {
        val et = EditText(this).apply { setText(obj.name); selectAll() }
        AlertDialog.Builder(this).setTitle("Name")
            .setView(FrameLayout(this).apply { setPadding(dp(20), dp(8), dp(20), 0); addView(et) })
            .setPositiveButton("OK") { _, _ ->
                obj.name = et.text.toString().trim().ifEmpty { obj.name }
                val wasOnline = obj.isUploaded
                obj.changedAt = System.currentTimeMillis()
                Store.save(this, obj); refresh()
                if (wasOnline) upload()   // Name auch online ändern
            }.setNegativeButton("Abbrechen", null).show()
    }

    private fun delete() {
        AlertDialog.Builder(this).setTitle("„${obj.name}“ löschen?")
            .setMessage(if (obj.uploadedAt > 0) "Wird auch von der Website entfernt." else null)
            .setPositiveButton("Löschen") { _, _ ->
                val online = obj.uploadedAt > 0
                Thread {
                    var err: String? = null
                    if (online) try { Uploader.deleteOnline(obj.id) } catch (e: Exception) { err = e.message }
                    runOnUiThread {
                        if (err != null) {
                            AlertDialog.Builder(this).setTitle("Online löschen hat nicht geklappt").setMessage("$err\n\nTrotzdem auf dem Handy löschen?")
                                .setPositiveButton("Ja") { _, _ -> Store.delete(this, obj.id); finish() }
                                .setNegativeButton("Nein", null).show()
                        } else { Store.delete(this, obj.id); finish() }
                    }
                }.start()
            }.setNegativeButton("Abbrechen", null).show()
    }
}

/** Dreh-Ansicht: wischen = drehen, hoch/runter = andere Runde, dreht sich anfangs von selbst. */
class SpinView(ctx: Context) : View(ctx) {
    private var rings: List<List<Bitmap>> = emptyList()
    private var ring = 0
    private var pos = 0.0
    private var auto = true
    private var downX = 0f; private var downY = 0f; private var downPos = 0.0; private var ringSwitched = false
    private val h = Handler(Looper.getMainLooper())
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val loading = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Ui.MUTED; textSize = 40f; textAlign = Paint.Align.CENTER }
    private val tick = object : Runnable {
        override fun run() {
            if (auto) { pos += 0.5; invalidate() }
            h.postDelayed(this, 50)
        }
    }

    init { setBackgroundColor(0xFF1A2233.toInt()) }

    fun setFrames(r: List<List<Bitmap>>) {
        rings = r.filter { it.isNotEmpty() }
        ring = 0
        invalidate()
        h.removeCallbacks(tick); h.post(tick)
    }

    fun stop() = h.removeCallbacks(tick)

    override fun onDraw(c: Canvas) {
        val list = rings.getOrNull(ring)
        if (list.isNullOrEmpty()) { c.drawText("Lädt …", width / 2f, height / 2f, loading); return }
        val n = list.size
        val i = (((pos % n) + n) % n).toInt()
        val b = list[i]
        val s = min(width.toFloat() / b.width, height.toFloat() / b.height)
        val w = b.width * s; val hh = b.height * s
        c.drawBitmap(b, null, RectF((width - w) / 2, (height - hh) / 2, (width + w) / 2, (height + hh) / 2), paint)
    }

    override fun onTouchEvent(e: MotionEvent): Boolean {
        val n = rings.getOrNull(ring)?.size ?: return true
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                auto = false; downX = e.x; downY = e.y; downPos = pos; ringSwitched = false
                parent?.requestDisallowInterceptTouchEvent(true)
            }
            MotionEvent.ACTION_MOVE -> {
                val dy = e.y - downY
                if (!ringSwitched && rings.size > 1 && abs(dy) > height * 0.15f && abs(dy) > abs(e.x - downX)) {
                    val newRing = if (dy > 0) 1 else 0   // nach unten ziehen = von oben schauen
                    if (newRing != ring && newRing < rings.size) {
                        // gleiche Richtung beibehalten
                        val frac = pos / n
                        ring = newRing
                        pos = frac * rings[ring].size
                        downPos = pos; downX = e.x
                    }
                    ringSwitched = true
                }
                pos = downPos - (e.x - downX) / width * n * 1.1
                invalidate()
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> parent?.requestDisallowInterceptTouchEvent(false)
        }
        return true
    }
}
