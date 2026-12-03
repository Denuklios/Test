package de.morphing

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.Bundle
import android.view.Gravity
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import de.morphing.Ui.button
import de.morphing.Ui.dp
import de.morphing.Ui.hbox
import de.morphing.Ui.text
import kotlin.math.abs
import kotlin.math.hypot

/**
 * Punkte selbst setzen – wie bei FantaMorph: oben Bild A, unten Bild B, jedes Punktpaar in derselben Farbe.
 * Tippen = neuer Punkt (Partner im anderen Bild wird geschätzt), ziehen = verschieben (mit Lupe),
 * zwei Finger = zoomen/verschieben, Regler = Probe ansehen.
 */
class PointsActivity : Activity() {
    private lateinit var project: Project
    private var index = 0
    private lateinit var frames: List<Frame>
    private lateinit var view: EditView
    private lateinit var title: TextView
    private lateinit var delBtn: android.widget.Button
    private lateinit var undoBtn: android.widget.Button
    /** Arbeitskopie in Ausgabe-Koordinaten */
    private var pts = ArrayList<KeyPt>()
    private val history = ArrayList<List<KeyPt>>()
    private var changed = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        project = Project.get(this)
        index = intent.getIntExtra("pair", 0)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Ui.BG); setPadding(dp(8), dp(8), dp(8), dp(8)) }

        val top = hbox()
        top.addView(small("◀") { go(-1) })
        title = text("", 16f, Ui.TEXT, bold = true).apply { gravity = Gravity.CENTER }
        top.addView(title, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        top.addView(small("▶") { go(1) })
        root.addView(top)
        root.addView(text("Tippen = neuer Punkt · Ziehen = verschieben · 2 Finger = zoomen", 12f, Ui.MUTED).apply { gravity = Gravity.CENTER })

        view = EditView(this)
        root.addView(view, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))

        val probe = hbox()
        probe.addView(text("Probe", 13f, Ui.MUTED).apply { setPadding(dp(4), 0, dp(8), 0) })
        probe.addView(SeekBar(this).apply {
            max = 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar, p: Int, user: Boolean) { if (user) view.showProbe(p / 100f) }
                override fun onStartTrackingTouch(s: SeekBar) { view.showProbe(s.progress / 100f) }
                override fun onStopTrackingTouch(s: SeekBar) { view.showProbe(null) }
            })
        }, LinearLayout.LayoutParams(0, dp(40), 1f))
        root.addView(probe)

        val row = hbox()
        undoBtn = small("↶ Zurück") { undo() }
        delBtn = small("🗑 Punkt") { deleteSelected() }
        row.addView(undoBtn, LinearLayout.LayoutParams(0, dp(46), 1f).apply { rightMargin = dp(6) })
        row.addView(delBtn, LinearLayout.LayoutParams(0, dp(46), 1f).apply { rightMargin = dp(6) })
        row.addView(small("⋯ Mehr") { more() }, LinearLayout.LayoutParams(0, dp(46), 1f))
        root.addView(row)
        root.addView(button("✓ Fertig", primary = true) { saveAndClose() })
        setContentView(root)
        load()
    }

    private fun small(label: String, onClick: () -> Unit) = android.widget.Button(this).apply {
        text = label; isAllCaps = false; textSize = 14f; setTextColor(Ui.TEXT)
        background = Ui.rounded(Ui.CARD2, dp(12).toFloat()); stateListAnimator = null
        setPadding(dp(10), 0, dp(10), 0); setOnClickListener { onClick() }
    }

    /** Punkte des aktuellen Übergangs laden */
    private fun load() {
        frames = project.frames
        val prs = project.pairs
        if (index !in prs.indices || index + 1 >= frames.size) { finish(); return }
        val (pa, pb) = project.canvasPts(frames, prs, index)
        pts = ArrayList(prs[index].pts.mapIndexed { k, p -> KeyPt(p.g, pa[2 * k], pa[2 * k + 1], pb[2 * k], pb[2 * k + 1], p.line) })
        history.clear(); changed = false
        title.text = "Bild ${index + 1} → ${index + 2}" + if (prs[index].own) " · eigene Punkte" else " · automatisch"
        view.selected = -1; view.resetZoom(); view.meshDirty = true
        updateButtons(); view.invalidate()
        if (pts.isEmpty()) Toast.makeText(this, "Nichts Gemeinsames erkannt – setz einfach selbst Punkte auf dieselben Stellen.", Toast.LENGTH_LONG).show()
    }

    private fun updateButtons() {
        delBtn.isEnabled = view.selected >= 0; delBtn.alpha = if (delBtn.isEnabled) 1f else 0.4f
        undoBtn.isEnabled = history.isNotEmpty(); undoBtn.alpha = if (undoBtn.isEnabled) 1f else 0.4f
    }

    /** Vor jeder Änderung merken (für „Zurück“) */
    private fun remember() {
        history.add(pts.map { it.copy() }); if (history.size > 50) history.removeAt(0)
        if (!changed) title.text = "Bild ${index + 1} → ${index + 2} · geändert"
        changed = true; view.meshDirty = true
    }

    private fun undo() {
        if (history.isEmpty()) return
        pts = ArrayList(history.removeAt(history.size - 1)); view.selected = -1; view.meshDirty = true
        updateButtons(); view.invalidate()
    }

    private fun deleteSelected() {
        val s = view.selected; if (s !in pts.indices) return
        remember(); pts.removeAt(s); view.selected = -1; updateButtons(); view.invalidate()
    }

    private fun more() {
        val items = arrayOf(
            "Alle Punkte löschen (ganz neu setzen)",
            "Nur Gesichtspunkte behalten",
            "Zurück auf automatisch erkannt",
            if (view.showLines) "Linien ausblenden" else "Linien einblenden"
        )
        AlertDialog.Builder(this).setItems(items) { _, w ->
            when (w) {
                0 -> { remember(); pts.clear(); view.selected = -1 }
                1 -> { remember(); pts.removeAll { !G.isFace(it.g) && it.g != G.OWN }; view.selected = -1 }
                2 -> { work { project.setOwn(frames[index].photo, frames[index + 1].photo, null) }; return@setItems }
                3 -> view.showLines = !view.showLines
            }
            updateButtons(); view.invalidate()
        }.show()
    }

    /** Arbeitskopie zurück in Bildkoordinaten und speichern */
    private fun store() {
        if (!changed) return
        val ia = Matrix().also { frames[index].m.invert(it) }
        val ib = Matrix().also { frames[index + 1].m.invert(it) }
        val list = pts.map {
            val a = floatArrayOf(it.ax, it.ay); val b = floatArrayOf(it.bx, it.by)
            ia.mapPoints(a); ib.mapPoints(b)
            KeyPt(it.g, a[0], a[1], b[0], b[1], it.line)
        }
        project.setOwn(frames[index].photo, frames[index + 1].photo, list)
        changed = false
    }

    private fun work(after: () -> Unit = {}, job: () -> Unit) {
        val wait = Toast.makeText(this, "Einen Moment …", Toast.LENGTH_SHORT); wait.show()
        Project.worker.execute {
            try { job(); project.rebuild() } catch (_: Throwable) {}
            runOnUiThread { load(); after() }
        }
    }

    private fun go(d: Int) {
        val n = index + d
        if (n < 0 || n >= project.pairs.size) return
        if (changed) { store(); index = n; work {} } else { index = n; load() }
    }

    private fun saveAndClose() {
        if (changed) { store(); setResult(RESULT_OK) }
        finish()
    }

    @Deprecated("Activity-API")
    override fun onBackPressed() = saveAndClose()

    // ---------------------------------------------------------------------

    inner class EditView(ctx: Context) : View(ctx) {
        var selected = -1
        var showLines = true
        var meshDirty = true
        private var mesh: MorphMesh? = null
        private var probe: Float? = null
        private var probeBmp: Bitmap? = null; private var probeTmp: Bitmap? = null

        // Zoom: gemeinsam für beide Bilder (sie sind gleich groß ausgerichtet)
        private var zoom = 1f
        private var cx = 0f; private var cy = 0f

        private val dot = Paint(Paint.ANTI_ALIAS_FLAG)
        private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = Color.WHITE; strokeWidth = dp(2).toFloat() }
        private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = Color.BLACK; strokeWidth = dp(1).toFloat() }
        private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = dp(1).toFloat() }
        private val label = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textSize = dp(13).toFloat(); setShadowLayer(4f, 0f, 0f, Color.BLACK) }
        private val bmpPaint = Paint(Paint.FILTER_BITMAP_FLAG)

        private val W get() = frames[0].base.width
        private val H get() = frames[0].base.height

        fun resetZoom() { zoom = 1f; cx = W / 2f; cy = H / 2f }

        /** Fläche für Bild 0 (A) bzw. 1 (B): übereinander im Hochformat, nebeneinander quer */
        private fun area(side: Int): RectF {
            val gap = dp(6).toFloat()
            return if (width > height) {
                val hw = (width - gap) / 2; RectF(side * (hw + gap), 0f, side * (hw + gap) + hw, height.toFloat())
            } else {
                val hh = (height - gap) / 2; RectF(0f, side * (hh + gap), width.toFloat(), side * (hh + gap) + hh)
            }
        }

        private fun toView(side: Int): Matrix {
            val r = area(side)
            val s = minOf(r.width() / W, r.height() / H) * zoom
            return Matrix().apply { setTranslate(-cx, -cy); postScale(s, s); postTranslate(r.centerX(), r.centerY()) }
        }

        private fun sideAt(x: Float, y: Float) = if (area(1).contains(x, y)) 1 else 0

        fun showProbe(s: Float?) {
            probe = s
            if (s != null) {
                if (meshDirty || mesh == null) {
                    val pa = FloatArray(pts.size * 2) { k -> if (k % 2 == 0) pts[k / 2].ax else pts[k / 2].ay }
                    val pb = FloatArray(pts.size * 2) { k -> if (k % 2 == 0) pts[k / 2].bx else pts[k / 2].by }
                    mesh = MorphMesh.build(pa, pb, W, H); meshDirty = false
                }
                val pw = 640 * W / maxOf(W, H); val ph = 640 * H / maxOf(W, H)
                if (probeBmp?.width != pw || probeBmp?.height != ph) {
                    probeBmp = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888); probeTmp = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
                }
                project.drawMorph(frames[index].base, frames[index + 1].base, mesh!!, Timeline.ease(s), probeBmp!!, probeTmp!!)
            }
            invalidate()
        }

        private fun colorOf(i: Int): Int {
            val p = pts[i]
            if (p.g != G.OWN) return G.COLORS[p.g]
            // Eigene Punkte: Farben reihum
            var n = 0; for (k in 0 until i) if (pts[k].g == G.OWN) n++
            return G.CYCLE[n % G.CYCLE.size]
        }

        override fun onDraw(c: Canvas) {
            if (frames.size <= index + 1) return
            val pb = probeBmp
            if (probe != null && pb != null) {
                val r = RectF(0f, 0f, width.toFloat(), height.toFloat())
                val s = minOf(r.width() / pb.width, r.height() / pb.height)
                c.save(); c.translate((width - pb.width * s) / 2, (height - pb.height * s) / 2); c.scale(s, s)
                c.drawBitmap(pb, 0f, 0f, bmpPaint); c.restore()
                c.drawText("Probe ${((probe ?: 0f) * 100).toInt()} %", dp(8).toFloat(), dp(20).toFloat(), label)
                return
            }
            for (side in 0..1) drawSide(c, side)
            drawLoupe(c)
        }

        private fun drawSide(c: Canvas, side: Int) {
            val r = area(side)
            val m = toView(side)
            c.save(); c.clipRect(r)
            c.drawColor(Color.BLACK)
            c.save(); c.concat(m); c.drawBitmap(frames[index + side].base, 0f, 0f, bmpPaint); c.restore()
            val xy = FloatArray(pts.size * 2) { k -> val p = pts[k / 2]; if (side == 0) (if (k % 2 == 0) p.ax else p.ay) else (if (k % 2 == 0) p.bx else p.by) }
            m.mapPoints(xy)
            // Linien entlang der Umrisse
            if (showLines) {
                var k = 0
                while (k < pts.size) {
                    val ln = pts[k].line
                    var e = k + 1
                    while (e < pts.size && ln >= 0 && pts[e].line == ln && pts[e].g == pts[k].g) e++
                    if (ln >= 0 && G.isLine(pts[k].g) && e - k >= 2) {
                        val path = Path(); path.moveTo(xy[2 * k], xy[2 * k + 1])
                        for (q in k + 1 until e) path.lineTo(xy[2 * q], xy[2 * q + 1])
                        if (pts[k].g == G.OVAL || pts[k].g == G.EYE) path.close()
                        line.color = G.COLORS[pts[k].g]; line.alpha = 150
                        c.drawPath(path, line)
                    }
                    k = e
                }
            }
            // Erkannte Punkte klein (Gesicht bleibt sichtbar), eigene größer
            val small = dp(3).toFloat(); val big = dp(6).toFloat()
            for (i in pts.indices) {
                if (i == selected) continue
                val r0 = if (pts[i].g == G.OWN) big else small
                dot.color = colorOf(i)
                c.drawCircle(xy[2 * i], xy[2 * i + 1], r0, dot); c.drawCircle(xy[2 * i], xy[2 * i + 1], r0, edge)
            }
            if (selected in pts.indices) {
                val x = xy[2 * selected]; val y = xy[2 * selected + 1]
                dot.color = colorOf(selected)
                c.drawCircle(x, y, big * 1.4f, dot); c.drawCircle(x, y, big * 1.4f + dp(2), ring)
            }
            c.drawText(if (side == 0) "Bild ${index + 1}" else "Bild ${index + 2}", r.left + dp(8), r.top + dp(20), label)
            c.restore()
        }

        // ---------- Lupe ----------
        private var dragSide = -1

        private fun drawLoupe(c: Canvas) {
            if (dragSide < 0 || selected !in pts.indices) return
            val p = pts[selected]
            val px = if (dragSide == 0) p.ax else p.bx; val py = if (dragSide == 0) p.ay else p.by
            val r = area(dragSide)
            val m = toView(dragSide)
            val fp = floatArrayOf(px, py); m.mapPoints(fp)
            val lr = dp(62).toFloat()
            // Lupe in die Ecke, wo der Finger nicht ist
            val lx = if (fp[0] > r.centerX()) r.left + lr + dp(8) else r.right - lr - dp(8)
            val ly = r.top + lr + dp(8)
            val clip = Path().apply { addCircle(lx, ly, lr, Path.Direction.CW) }
            c.save(); c.clipPath(clip)
            c.drawColor(Color.BLACK)
            val s = minOf(r.width() / W, r.height() / H) * zoom * 3f
            c.translate(lx, ly); c.scale(s, s); c.translate(-px, -py)
            c.drawBitmap(frames[index + dragSide].base, 0f, 0f, bmpPaint)
            c.restore()
            val cross = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorOf(selected); strokeWidth = dp(2).toFloat() }
            c.drawLine(lx - dp(12), ly, lx - dp(4), ly, cross); c.drawLine(lx + dp(4), ly, lx + dp(12), ly, cross)
            c.drawLine(lx, ly - dp(12), lx, ly - dp(4), cross); c.drawLine(lx, ly + dp(4), lx, ly + dp(12), cross)
            c.drawCircle(lx, ly, lr, ring)
        }

        // ---------- Berührung ----------
        private var downX = 0f; private var downY = 0f
        private var offX = 0f; private var offY = 0f
        private var moved = false; private var multi = false
        private var lastFx = 0f; private var lastFy = 0f
        private var remembered = false

        private val scaler = ScaleGestureDetector(ctx, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(d: ScaleGestureDetector): Boolean {
                zoom = (zoom * d.scaleFactor).coerceIn(1f, 8f); invalidate(); return true
            }
        })

        private fun canvasAt(side: Int, x: Float, y: Float): FloatArray {
            val inv = Matrix(); toView(side).invert(inv)
            return floatArrayOf(x, y).also { inv.mapPoints(it) }
        }

        override fun onTouchEvent(e: MotionEvent): Boolean {
            if (probe != null || frames.size <= index + 1) return true
            scaler.onTouchEvent(e)
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.x; downY = e.y; moved = false; multi = false; remembered = false
                    val side = sideAt(e.x, e.y)
                    val m = toView(side)
                    // nächsten Punkt in Reichweite suchen
                    var best = -1; var bd = dp(26).toFloat()
                    val xy = FloatArray(2)
                    for (i in pts.indices) {
                        xy[0] = if (side == 0) pts[i].ax else pts[i].bx; xy[1] = if (side == 0) pts[i].ay else pts[i].by
                        m.mapPoints(xy)
                        val d = hypot(xy[0] - e.x, xy[1] - e.y)
                        if (d < bd || (d <= bd + 0.01f && i == selected)) { bd = d; best = i }
                    }
                    if (best >= 0) {
                        selected = best; dragSide = side
                        val c = canvasAt(side, e.x, e.y)
                        offX = (if (side == 0) pts[best].ax else pts[best].bx) - c[0]
                        offY = (if (side == 0) pts[best].ay else pts[best].by) - c[1]
                    } else dragSide = -1
                    lastFx = e.x; lastFy = e.y
                    updateButtons(); invalidate()
                }
                MotionEvent.ACTION_POINTER_DOWN -> { multi = true; dragSide = -1; lastFx = focusX(e); lastFy = focusY(e); invalidate() }
                MotionEvent.ACTION_MOVE -> {
                    if (abs(e.x - downX) > dp(6) || abs(e.y - downY) > dp(6)) moved = true
                    if (multi || (dragSide < 0 && zoom > 1f && e.pointerCount == 1)) {
                        // verschieben (zwei Finger oder ein Finger auf freier Fläche beim Zoomen)
                        val fx = focusX(e); val fy = focusY(e)
                        val s = minOf(area(0).width() / W, area(0).height() / H) * zoom
                        cx = (cx - (fx - lastFx) / s).coerceIn(0f, W.toFloat()); cy = (cy - (fy - lastFy) / s).coerceIn(0f, H.toFloat())
                        lastFx = fx; lastFy = fy; invalidate()
                    } else if (dragSide >= 0 && moved && selected in pts.indices) {
                        if (!remembered) { remember(); remembered = true; updateButtons() }
                        val c = canvasAt(dragSide, e.x, e.y)
                        val p = pts[selected]
                        val nx = (c[0] + offX).coerceIn(0f, W.toFloat()); val ny = (c[1] + offY).coerceIn(0f, H.toFloat())
                        if (dragSide == 0) { p.ax = nx; p.ay = ny } else { p.bx = nx; p.by = ny }
                        meshDirty = true; invalidate()
                    }
                }
                MotionEvent.ACTION_POINTER_UP -> { lastFx = focusX(e, e.actionIndex); lastFy = focusY(e, e.actionIndex) }
                MotionEvent.ACTION_UP -> {
                    if (!moved && !multi && dragSide < 0) addPoint(sideAt(e.x, e.y), e.x, e.y)
                    dragSide = -1; invalidate()
                }
                MotionEvent.ACTION_CANCEL -> { dragSide = -1; invalidate() }
            }
            return true
        }

        private fun focusX(e: MotionEvent, skip: Int = -1): Float {
            var s = 0f; var n = 0
            for (i in 0 until e.pointerCount) if (i != skip) { s += e.getX(i); n++ }
            return if (n == 0) e.x else s / n
        }
        private fun focusY(e: MotionEvent, skip: Int = -1): Float {
            var s = 0f; var n = 0
            for (i in 0 until e.pointerCount) if (i != skip) { s += e.getY(i); n++ }
            return if (n == 0) e.y else s / n
        }

        /** Neuer Punkt; der Partner im anderen Bild wird über die vorhandenen Paare geschätzt */
        private fun addPoint(side: Int, x: Float, y: Float) {
            if (!area(side).contains(x, y)) return
            val c = canvasAt(side, x, y)
            if (c[0] < 0 || c[1] < 0 || c[0] > W || c[1] > H) return
            val from = FloatArray(pts.size * 2) { k -> val p = pts[k / 2]; if (side == 0) (if (k % 2 == 0) p.ax else p.ay) else (if (k % 2 == 0) p.bx else p.by) }
            val to = FloatArray(pts.size * 2) { k -> val p = pts[k / 2]; if (side == 0) (if (k % 2 == 0) p.bx else p.by) else (if (k % 2 == 0) p.ax else p.ay) }
            val o = Transfer.map(c[0], c[1], from, to, W, H)
            remember()
            pts.add(if (side == 0) KeyPt(G.OWN, c[0], c[1], o[0], o[1]) else KeyPt(G.OWN, o[0], o[1], c[0], c[1]))
            selected = pts.size - 1
            updateButtons(); invalidate()
        }
    }
}
