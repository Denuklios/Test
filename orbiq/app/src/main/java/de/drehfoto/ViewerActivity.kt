package de.drehfoto

import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Outline
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import de.drehfoto.Ui.Style
import de.drehfoto.Ui.badge
import de.drehfoto.Ui.card
import de.drehfoto.Ui.divider
import de.drehfoto.Ui.dp
import de.drehfoto.Ui.dpf
import de.drehfoto.Ui.hbox
import de.drehfoto.Ui.iconView
import de.drehfoto.Ui.pill
import de.drehfoto.Ui.pillRow
import de.drehfoto.Ui.roundButton
import de.drehfoto.Ui.rounded
import de.drehfoto.Ui.switchRow
import de.drehfoto.Ui.text
import de.drehfoto.Ui.title
import de.drehfoto.Ui.vbox
import kotlin.math.abs
import kotlin.math.min

/** Ein Produkt: drehen, ausrichten, online stellen, Link/Einbau-Code. */
class ViewerActivity : Activity() {
    private lateinit var obj: Obj
    private lateinit var spin: SpinView
    private lateinit var content: LinearLayout
    private lateinit var ringRow: LinearLayout
    private lateinit var nameView: TextView
    private var busy: String? = null          // „Wird ausgerichtet“ / „Wird online gestellt“
    private var err: String? = null
    private var bar: Bar? = null
    private var barText: TextView? = null
    private var side = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        obj = Store.load(this, intent.getStringExtra("id") ?: "") ?: run { finish(); return }
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isVerticalScrollBarEnabled = false }
        val root = vbox().apply { setPadding(dp(20), dp(16), dp(20), dp(24)) }
        scroll.addView(root)

        val top = hbox().apply { setPadding(0, 0, 0, dp(14)) }
        top.addView(roundButton(Icon.Kind.BACK, 44, Ui.SURFACE) { finish() })
        nameView = title(obj.name, 22f).apply {
            maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(dp(14), 0, dp(8), 0)
            setOnClickListener { rename() }
        }
        top.addView(nameView, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        top.addView(roundButton(Icon.Kind.EDIT, 44, Ui.SURFACE) { rename() })
        root.addView(top)

        side = resources.displayMetrics.widthPixels - dp(40)
        spin = SpinView(this).apply {
            outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(v: View, out: Outline) { out.setRoundRect(0, 0, v.width, v.height, dpf(24f)) }
            }
            clipToOutline = true
        }
        root.addView(spin, LinearLayout.LayoutParams(side, side))
        ringRow = hbox().apply { gravity = Gravity.CENTER; setPadding(0, dp(12), 0, dp(4)) }
        root.addView(ringRow)
        content = vbox().apply { setPadding(0, dp(10), 0, 0) }
        root.addView(content)
        setContentView(scroll)

        loadFrames()
        refresh()
        if (intent.getBooleanExtra("neu", false)) {
            if (!obj.aligned) align()   // nur ausrichten – hochgeladen wird erst mit „Online stellen“
        }
    }

    override fun onDestroy() { if (::spin.isInitialized) spin.stop(); super.onDestroy() }

    private fun loadFrames() {
        Thread {
            val maxSide = if (obj.frames > 48) 480 else min(side, 720)
            val rings = obj.rings.mapIndexed { r, n -> (0 until n).mapNotNull { Bilder.loadScaled(Store.frame(this, obj.id, r, it), maxSide) } }
            runOnUiThread { spin.setFrames(rings); refreshRings() }
        }.start()
    }

    private fun refreshRings() {
        ringRow.removeAllViews()
        if (obj.rings.size < 2) {
            ringRow.addView(text("Wischen zum Drehen", 13f, Ui.FAINT))
            return
        }
        val seg = hbox().apply { background = rounded(Ui.SURFACE, dpf(14f), dp(1), Ui.STROKE); setPadding(dp(4), dp(4), dp(4), dp(4)) }
        listOf("Seitlich", "Von oben").forEachIndexed { i, s ->
            val on = spin.ring == i
            seg.addView(text(s, 13.5f, if (on) Ui.ON_ACCENT else Ui.MUTED).apply {
                typeface = Ui.MEDIUM; gravity = Gravity.CENTER
                background = if (on) Ui.gradient(dpf(11f)) else null
                setPadding(dp(16), dp(7), dp(16), dp(8))
                setOnClickListener { spin.switchRing(i); refreshRings() }
            })
        }
        ringRow.addView(seg)
        spin.onRingChanged = { refreshRings() }
    }

    private fun refresh() {
        content.removeAllViews()
        val modus = Modus.entries.firstOrNull { it.name == obj.modus }

        // Online
        val web = card()
        val b = busy
        when {
            b != null -> {
                web.addView(text(b, 17f, Ui.TEXT, bold = true))
                bar = Bar(this)
                web.addView(bar, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(8)).apply { topMargin = dp(14); bottomMargin = dp(8) })
                barText = text("", 13f, Ui.MUTED); web.addView(barText)
            }
            obj.isUploaded -> {
                val h = hbox()
                h.addView(text("Auf der Website", 17f, Ui.TEXT, bold = true), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                h.addView(badge("● Online", Ui.OK))
                web.addView(h)
                web.addView(text(Uploader.viewUrl(obj.id).removePrefix("https://"), 13f, Ui.FAINT).apply {
                    setPadding(0, dp(6), 0, dp(4)); maxLines = 1; ellipsize = TextUtils.TruncateAt.MIDDLE
                })
                web.addView(pillRow(
                    pill("Link teilen", Icon.Kind.SHARE, Style.PRIMARY) { share() },
                    pill("Ansehen", Icon.Kind.GLOBE) { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Uploader.viewUrl(obj.id)))) },
                ))
                web.addView(pill("Einbau-Code für die Website", Icon.Kind.CODE) { embed() })
            }
            else -> {
                if (err != null) {
                    web.addView(text("Online stellen hat nicht geklappt", 17f, Ui.WARN, bold = true))
                    web.addView(text(err!!, 13f, Ui.MUTED).apply { setPadding(0, dp(4), 0, 0) })
                } else {
                    val h = hbox()
                    val changed = obj.uploadedAt > 0
                    h.addView(text(if (changed) "Geändert" else "Nur auf dem Handy", 17f, Ui.TEXT, bold = true),
                        LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                    h.addView(if (changed) badge("Online: alter Stand", Ui.WARN) else badge("Entwurf", Ui.MUTED))
                    web.addView(h)
                    web.addView(text(
                        if (changed) "Deine Änderung ist auf dem Handy gespeichert. Auf der Website steht noch der alte Stand, bis du aktualisierst."
                        else "Erst wenn du auf „Online stellen“ tippst, kommt es auf die Website. Danach gibt es Link und Einbau-Code.",
                        13.5f, Ui.MUTED).apply { setPadding(0, dp(4), 0, 0) })
                }
                web.addView(pill(when { err != null -> "Nochmal versuchen"; obj.uploadedAt > 0 -> "Online aktualisieren"; else -> "Online stellen" },
                    Icon.Kind.CLOUD, Style.PRIMARY) { upload() })
            }
        }
        content.addView(web)

        // Orbiq 3D: echtes 3D-Modell aus den Fotos
        if (busy == null) {
            val c3 = card()
            val h3 = hbox()
            h3.addView(FrameLayout(this).apply {
                background = Ui.rounded(0x1F38BDF8, dpf(12f))
                addView(iconView(Icon.Kind.CUBE, Ui.ACCENT, 22), FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER))
            }, LinearLayout.LayoutParams(dp(42), dp(42)).apply { marginEnd = dp(14) })
            h3.addView(text("3D-Modell", 17f, Ui.TEXT, bold = true), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            h3.addView(badge("Beta", Ui.ACCENT2))
            c3.addView(h3)
            if (Modell.exists(this, obj.id)) {
                c3.addView(text("Frei drehbar – auch von oben und unten. Kommt mit „Online stellen“ auf die Website.", 13.5f, Ui.MUTED).apply { setPadding(0, dp(8), 0, 0) })
                c3.addView(pillRow(
                    pill("3D ansehen", Icon.Kind.CUBE, Style.PRIMARY) { startActivity(Intent(this, ModellActivity::class.java).putExtra("id", obj.id)) },
                    pill("3D-Druck", Icon.Kind.SHARE) { shareStl() },
                ))
                c3.addView(pillRow(
                    pill("Neu berechnen", null, Style.GHOST) { buildModel() },
                    pill("Entfernen", null, Style.GHOST) { Modell.delete(this, obj); refresh() },
                ))
            } else {
                c3.addView(text("Orbiq rechnet aus deinen Fotos ein echtes 3D-Modell – frei drehbar und als Datei für den 3D-Druck. Mulden (z. B. das Innere eines Eimers) werden dabei gefüllt. Mit einer 2. Runde von oben wird die Oberseite genauer.", 13.5f, Ui.MUTED).apply { setPadding(0, dp(8), 0, 0) })
                c3.addView(pill("3D-Modell erstellen", Icon.Kind.CUBE, Style.PRIMARY) { buildModel() })
            }
            content.addView(c3)
        }

        // Einstellungen
        val set = card()
        set.addView(switchRow(Icon.Kind.SPARK, "Automatisch ausrichten",
            "Gleicht Verrutschen, Höhe und Abstand zwischen den Bildern aus", obj.aligned) { on ->
            if (busy != null) return@switchRow
            if (on) align()
            else Thread { Ausrichten.undo(this, obj); runOnUiThread { loadFrames(); refresh() } }.start()
        })
        set.addView(divider())
        set.addView(text("${obj.frames} Bilder · ${modus?.titel ?: ""}" + if (obj.rings.size > 1) " · 2 Runden" else "", 13f, Ui.FAINT))
        content.addView(set)

        content.addView(pill("Produkt löschen", Icon.Kind.TRASH, Style.DANGER) { delete() })
    }

    private fun progress(done: Int, total: Int, what: String) = runOnUiThread {
        bar?.value = done.toFloat() / total
        barText?.text = "$what $done von $total"
    }

    private fun align() {
        if (busy != null) return
        busy = "Bilder werden ausgerichtet …"; err = null
        refresh()
        Thread {
            try {
                Ausrichten.run(this, obj) { d, t -> progress(d, t, "Schritt") }
                runOnUiThread { busy = null; loadFrames(); refresh() }
            } catch (e: Exception) {
                runOnUiThread { busy = null; err = "Ausrichten: ${e.message}"; refresh() }
            }
        }.start()
    }

    private fun buildModel() {
        if (busy != null) return
        busy = "3D-Modell wird berechnet …"; err = null
        refresh()
        Thread {
            try {
                var step = 0
                val total = obj.frames + 7f
                Modell.build(this, obj) { t -> step++; runOnUiThread { barText?.text = t; bar?.value = step / total } }
                runOnUiThread { busy = null; refresh(); startActivity(Intent(this, ModellActivity::class.java).putExtra("id", obj.id)) }
            } catch (e: Throwable) {
                runOnUiThread { busy = null; err = "3D-Modell: ${e.message ?: e}"; refresh() }
            }
        }.start()
    }

    private fun shareStl() {
        val f = Modell.stl(this, obj.id)
        if (!f.exists()) return
        val uri = androidx.core.content.FileProvider.getUriForFile(this, "de.drehfoto.dateien", f)
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
            type = "model/stl"; putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "${obj.name} – 3D-Modell (STL, 10 cm hoch)")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }, "3D-Modell (STL) teilen"))
    }

    private fun upload() {
        if (busy != null) return
        busy = "Wird online gestellt …"; err = null
        refresh()
        Thread {
            try {
                Uploader.upload(this, obj) { d, t -> progress(d, t, "Bild") }
                runOnUiThread { busy = null; refresh(); Toast.makeText(this, "Online!", Toast.LENGTH_SHORT).show() }
            } catch (e: Exception) {
                runOnUiThread { busy = null; err = e.message ?: e.toString(); refresh() }
            }
        }.start()
    }

    private fun share() {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"; putExtra(Intent.EXTRA_TEXT, "${obj.name} – rundherum ansehen: ${Uploader.viewUrl(obj.id)}")
        }, "Link teilen"))
    }

    private fun embed() {
        copy("Einbau-Code", Uploader.embedCode(obj.id))
        AlertDialog.Builder(this).setTitle("Einbau-Code kopiert")
            .setMessage("In die Produktseite einfügen – dort erscheint die drehbare Ansicht:\n\n${Uploader.embedCode(obj.id)}")
            .setPositiveButton("OK", null)
            .setNeutralButton("Lieber als iframe") { _, _ -> copy("iframe-Code", Uploader.iframeCode(obj.id)) }
            .show()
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
                obj.changedAt = System.currentTimeMillis()
                Store.save(this, obj); nameView.text = obj.name; refresh()   // online erst mit „Online aktualisieren“
            }.setNegativeButton("Abbrechen", null).show()
    }

    private fun delete() {
        AlertDialog.Builder(this).setTitle("„${obj.name}“ löschen?")
            .setMessage(if (obj.uploadedAt > 0) "Wird auch von der Website entfernt." else null)
            .setPositiveButton("Löschen") { _, _ ->
                val online = obj.uploadedAt > 0
                Thread {
                    var e: String? = null
                    if (online) try { Uploader.deleteOnline(obj.id) } catch (x: Exception) { e = x.message }
                    runOnUiThread {
                        if (e != null) {
                            AlertDialog.Builder(this).setTitle("Online löschen hat nicht geklappt").setMessage("$e\n\nTrotzdem auf dem Handy löschen?")
                                .setPositiveButton("Ja") { _, _ -> Store.delete(this, obj.id); finish() }
                                .setNegativeButton("Nein", null).show()
                        } else { Store.delete(this, obj.id); finish() }
                    }
                }.start()
            }.setNegativeButton("Abbrechen", null).show()
    }
}

/** Fortschrittsbalken mit Farbverlauf */
class Bar(ctx: Context) : View(ctx) {
    var value = 0f
        set(v) { field = v.coerceIn(0f, 1f); invalidate() }
    private val track = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Ui.SURFACE2 }
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val r = height / 2f
        c.drawRoundRect(RectF(0f, 0f, width.toFloat(), height.toFloat()), r, r, track)
        if (value > 0) {
            fill.shader = LinearGradient(0f, 0f, width.toFloat(), 0f, Ui.ACCENT, Ui.ACCENT2, Shader.TileMode.CLAMP)
            c.drawRoundRect(RectF(0f, 0f, maxOf(height.toFloat(), width * value), height.toFloat()), r, r, fill)
        }
    }
}

/** Dreh-Ansicht: wischen = drehen, hoch/runter = andere Runde, dreht sich anfangs von selbst. */
class SpinView(ctx: Context) : View(ctx) {
    private var rings: List<List<Bitmap>> = emptyList()
    var ring = 0; private set
    var onRingChanged: (() -> Unit)? = null
    private var pos = 0.0
    private var auto = true
    private var downX = 0f; private var downY = 0f; private var downPos = 0.0; private var ringSwitched = false
    private val h = Handler(Looper.getMainLooper())
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val loading = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Ui.MUTED; textSize = 38f; textAlign = Paint.Align.CENTER }
    private val tick = object : Runnable {
        override fun run() {
            if (auto) { pos += 0.45; invalidate() }
            h.postDelayed(this, 50)
        }
    }

    init { setBackgroundColor(Ui.SURFACE2) }

    fun setFrames(r: List<List<Bitmap>>) {
        rings = r.filter { it.isNotEmpty() }
        if (ring >= rings.size) ring = 0
        // Hintergrund an die Bildfarbe anpassen (sieht aus wie ein Foto, nicht wie ein Kasten)
        rings.firstOrNull()?.firstOrNull()?.let { setBackgroundColor(it.getPixel(2, 2)) }
        invalidate()
        h.removeCallbacks(tick); h.post(tick)
    }

    fun stop() = h.removeCallbacks(tick)

    fun switchRing(r: Int) {
        if (r == ring || r >= rings.size) return
        val frac = pos / rings[ring].size
        ring = r
        pos = frac * rings[ring].size
        invalidate()
    }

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
                    switchRing(if (dy > 0) 1 else 0)   // nach unten ziehen = von oben schauen
                    downPos = pos; downX = e.x
                    ringSwitched = true
                    onRingChanged?.invoke()
                }
                pos = downPos - (e.x - downX) / width * n * 1.1
                invalidate()
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> parent?.requestDisallowInterceptTouchEvent(false)
        }
        return true
    }
}
