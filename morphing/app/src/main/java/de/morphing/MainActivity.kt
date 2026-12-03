package de.morphing

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import de.morphing.Ui.button
import de.morphing.Ui.card
import de.morphing.Ui.dp
import de.morphing.Ui.hbox
import de.morphing.Ui.slider
import de.morphing.Ui.text
import de.morphing.Ui.vbox
import java.util.concurrent.Semaphore

class MainActivity : Activity() {
    private lateinit var project: Project
    private val worker get() = Project.worker
    private lateinit var content: LinearLayout
    private lateinit var preview: ImageView
    private lateinit var seek: SeekBar
    private lateinit var playBtn: android.widget.Button
    private lateinit var status: TextView
    @Volatile private var busy: String? = null
    private var update: Updater.Info? = null
    private var updateStarted = false
    private val player = Player()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        project = Project.get(this)
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isFillViewport = true }
        content = vbox(16)
        scroll.addView(content)
        setContentView(scroll)
        buildStatic()
        Updater.scheduleDaily(this)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 3)
        player.start()
        handleShare(intent)
        work("Bilder laden …") {}
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); handleShare(intent) }

    override fun onResume() {
        super.onResume()
        checkUpdate()
    }

    override fun onPause() { super.onPause(); player.stopPlaying() }

    override fun onDestroy() { super.onDestroy(); player.quit = true; player.wake() }

    /** Aufgabe im Arbeits-Thread, danach alles neu vorbereiten und anzeigen */
    private fun work(msg: String, job: () -> Unit) {
        busy = msg; refresh()
        player.stopPlaying()
        worker.execute {
            try {
                job()
                project.rebuild { m -> runOnUiThread { busy = m; status.text = m } }
            } catch (e: Throwable) {
                runOnUiThread { Toast.makeText(this, "Fehler: ${e.message ?: e}", Toast.LENGTH_LONG).show() }
            }
            runOnUiThread { busy = null; refresh(); player.seek(0) }
        }
    }

    // ---------- Bilder hinzufügen ----------

    private fun pickImages() {
        startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE); type = "image/*"; putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }, 1)
    }

    @Deprecated("Activity-API")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 2) { work("Punkte übernehmen …") {}; return }
        if (requestCode != 1 || resultCode != RESULT_OK || data == null) return
        val uris = ArrayList<Uri>()
        data.clipData?.let { c -> for (i in 0 until c.itemCount) uris.add(c.getItemAt(i).uri) } ?: data.data?.let { uris.add(it) }
        addUris(uris)
    }

    private fun handleShare(i: Intent?) {
        val uris = ArrayList<Uri>()
        @Suppress("DEPRECATION")
        when (i?.action) {
            Intent.ACTION_SEND -> i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.add(it) }
            Intent.ACTION_SEND_MULTIPLE -> i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.addAll(it) }
            else -> return
        }
        i.action = null
        addUris(uris)
    }

    private fun addUris(uris: List<Uri>) {
        if (uris.isEmpty()) return
        work("Bilder übernehmen …") {
            val errs = uris.mapNotNull { project.add(it) }
            if (errs.isNotEmpty()) runOnUiThread { Toast.makeText(this, errs.first(), Toast.LENGTH_LONG).show() }
        }
    }

    // ---------- Oberfläche ----------

    private fun buildStatic() {
        status = text("", 13f, Ui.MUTED)
        preview = ImageView(this).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER; setBackgroundColor(Color.BLACK)
            background = Ui.rounded(Color.BLACK, dp(12).toFloat()); clipToOutline = true
        }
        seek = SeekBar(this).apply {
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar, p: Int, user: Boolean) { if (user) { player.stopPlaying(); player.seek(p) } }
                override fun onStartTrackingTouch(s: SeekBar) {}
                override fun onStopTrackingTouch(s: SeekBar) {}
            })
        }
        playBtn = button("▶ Abspielen", primary = true) { if (player.playing) player.stopPlaying() else player.play() }
        refresh()
    }

    private fun refresh() {
        content.removeAllViews()
        (preview.parent as? ViewGroup)?.removeView(preview)
        (seek.parent as? ViewGroup)?.removeView(seek)
        (playBtn.parent as? ViewGroup)?.removeView(playBtn)
        (status.parent as? ViewGroup)?.removeView(status)

        content.addView(text("🎭 Morphing", 26f, Ui.TEXT, bold = true))
        content.addView(text("Gesichter fließend ineinander übergehen lassen", 14f, Ui.MUTED).apply { setPadding(0, 0, 0, dp(14)) })
        updateCards()

        val photos = project.photos
        val frames = project.frames
        val b = busy

        // Vorschau
        if (photos.size >= 2 && frames.size >= 2) {
            val c = card()
            val w = resources.displayMetrics.widthPixels - dp(64)
            val h = (w * project.height / project.width.toFloat()).toInt().coerceAtMost(resources.displayMetrics.heightPixels / 2)
            c.addView(preview, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, h))
            seek.max = project.totalMs().coerceAtLeast(1)
            c.addView(seek, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(40)))
            playBtn.text = if (player.playing) "⏸ Anhalten" else "▶ Abspielen"
            c.addView(playBtn)
            c.addView(button("🎯 Punkte ansehen & selbst setzen") {
                val (i, _) = Timeline.at(seek.progress, frames.size, project.holdMs, project.transMs)
                openPoints(i.coerceAtMost(frames.size - 2))
            })
            c.addView(button("💾 Als Video speichern") { exportVideo() })
            content.addView(c)
        } else if (b == null) {
            val c = card(Ui.CARD2)
            c.addView(text(if (photos.isEmpty()) "Los geht's" else "Noch ein Bild", 18f, Ui.TEXT, bold = true))
            c.addView(text("Wähle mindestens zwei Fotos mit Gesichtern. Das erste Bild ist die Vorlage – an seine Gesichtsgröße werden die anderen auf Wunsch angepasst.", 14f, Ui.MUTED))
            c.addView(button("＋ Bilder auswählen", primary = true) { pickImages() })
            content.addView(c)
        }
        if (b != null) content.addView(status.apply { text = b; gravity = Gravity.CENTER; setPadding(0, dp(4), 0, dp(10)) })

        // Anpassen
        if (photos.size >= 2) {
            val c = card()
            if (!project.align) {
                c.addView(text("Köpfe unterschiedlich groß?", 17f, Ui.TEXT, bold = true))
                c.addView(text("Ein Tipp bringt das Gesicht auf allen Bildern auf Größe, Lage und Neigung wie im ersten Bild.", 14f, Ui.MUTED))
                c.addView(button("👤 Anpassen", primary = true) { project.align = true; work("Gesichter anpassen …") {} })
            } else {
                c.addView(text("✓ Gesichter angepasst", 17f, Ui.OK, bold = true))
                c.addView(text("Alle Gesichter haben jetzt die Größe wie im ersten Bild.", 14f, Ui.MUTED))
                c.addView(button("Anpassung aufheben") { project.align = false; work("Originalgrößen …") {} })
            }
            content.addView(c)
        }

        // Bilderleiste
        if (photos.isNotEmpty()) {
            val c = card()
            c.addView(text("Bilder (${photos.size})", 17f, Ui.TEXT, bold = true))
            c.addView(text("Bild antippen: Gesicht wählen, Punkte, verschieben, entfernen · Pfeil antippen: Punkte des Übergangs", 13f, Ui.MUTED))
            val row = hbox()
            val byPhoto = frames.associateBy { it.photo }
            photos.forEachIndexed { i, p ->
                if (i > 0) {
                    // Übergang: antippen = Punkte bearbeiten
                    val own = project.hasOwn(photos[i - 1], p)
                    row.addView(TextView(this).apply {
                        text = if (own) "✎\n→" else "→"; textSize = 16f; gravity = Gravity.CENTER
                        setTextColor(if (own) Ui.ACCENT else Ui.MUTED); setPadding(0, 0, dp(8), 0)
                        setOnClickListener { openPoints(i - 1) }
                    })
                }
                row.addView(thumb(i, p, byPhoto[p]))
            }
            c.addView(HorizontalScrollView(this).apply { addView(row); setPadding(0, dp(8), 0, 0) })
            c.addView(button("＋ Weitere Bilder") { pickImages() })
            content.addView(c)

            val s = card()
            s.addView(text("Tempo", 17f, Ui.TEXT, bold = true))
            s.addView(slider("Übergang", project.transMs, 500, 5000) { project.transMs = it; player.stopPlaying(); refresh(); player.seek(0) })
            s.addView(slider("Auf jedem Bild stehen bleiben", project.holdMs, 0, 3000) { project.holdMs = it; player.stopPlaying(); refresh(); player.seek(0) })
            content.addView(s)
        }

        content.addView(text("Version ${Updater.currentName(this)} · antippen = nach Update suchen", 12f, Ui.MUTED).apply {
            gravity = Gravity.CENTER; setPadding(0, dp(12), 0, dp(24))
            setOnClickListener { updateStarted = false; checkUpdate(force = true) }
        })
    }

    private fun thumb(i: Int, p: Photo, f: Frame?): View {
        val size = dp(92)
        val box = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(size, size).apply { rightMargin = dp(8) }
            background = Ui.rounded(Ui.CARD2, dp(10).toFloat(), if (i == 0) dp(2) else 0, Ui.ACCENT)
            setPadding(dp(3), dp(3), dp(3), dp(3))
        }
        val iv = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; clipToOutline = true; background = Ui.rounded(Color.BLACK, dp(8).toFloat()) }
        val src = f?.base ?: p.bmp
        if (src != null) iv.setImageBitmap(Bitmap.createScaledBitmap(src, size, (size * src.height / src.width.toFloat()).toInt().coerceAtLeast(1), true))
        box.addView(iv)
        val label = when {
            p.error != null -> "⚠"
            !p.analyzed -> "…"
            else -> (if (i == 0) "Vorlage" else "${i + 1}") +
                (if (p.faces.size > 1) " · ${p.faces.size}👤" else "") + "\n" + p.found()
        }
        box.addView(TextView(this).apply {
            text = label; textSize = 10f; setTextColor(if (p.analyzed && p.found() == "nichts erkannt") Ui.WARN else Ui.TEXT)
            setBackgroundColor(0xAA000000.toInt()); setPadding(dp(5), dp(1), dp(5), dp(1))
        }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.START))
        box.setOnClickListener { if (busy == null) photoMenu(i, p) }
        return box
    }

    private fun photoMenu(i: Int, p: Photo) {
        val items = ArrayList<Pair<String, () -> Unit>>()
        if (p.faces.size > 1) items.add("👤 Gesicht wählen (${p.faces.size} gefunden)" to { pickFace(p) })
        if (i < project.photos.size - 1) items.add("🎯 Punkte zum nächsten Bild" to { openPoints(i) })
        if (i > 0) items.add("⭐ Als erstes Bild (Vorlage)" to { work("Neue Vorlage …") { project.move(p, 0) } })
        if (i > 0) items.add("◀ Nach vorne" to { work("Verschieben …") { project.move(p, i - 1) } })
        if (i < project.photos.size - 1) items.add("▶ Nach hinten" to { work("Verschieben …") { project.move(p, i + 1) } })
        items.add("🗑 Entfernen" to { work("Entfernen …") { project.remove(p) } })
        AlertDialog.Builder(this).setTitle("Bild ${i + 1}")
            .setItems(items.map { it.first }.toTypedArray()) { _, w -> items[w].second() }.show()
    }

    private fun openPoints(i: Int) {
        if (busy != null || project.pairs.isEmpty()) return
        player.stopPlaying()
        startActivityForResult(Intent(this, PointsActivity::class.java).putExtra("pair", i.coerceIn(0, project.pairs.size - 1)), 2)
    }

    /** Bild groß zeigen, Gesichter umrahmt – antippen wählt */
    private fun pickFace(p: Photo) {
        val bmp = p.bmp ?: return
        lateinit var dlg: AlertDialog
        val v = object : View(this) {
            val m = Matrix(); val inv = Matrix()
            val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = dp(3).toFloat() }
            override fun onDraw(c: Canvas) {
                val s = minOf(width / bmp.width.toFloat(), height / bmp.height.toFloat())
                m.setScale(s, s); m.postTranslate((width - bmp.width * s) / 2, (height - bmp.height * s) / 2); m.invert(inv)
                c.drawBitmap(bmp, m, Paint(Paint.FILTER_BITMAP_FLAG))
                p.faces.forEachIndexed { k, f ->
                    val r = RectF(f.box); m.mapRect(r)
                    pen.color = if (k == p.sel) Ui.ACCENT else Color.WHITE
                    c.drawRoundRect(r, dp(8).toFloat(), dp(8).toFloat(), pen)
                }
            }
            override fun onTouchEvent(e: MotionEvent): Boolean {
                if (e.action != MotionEvent.ACTION_UP) return true
                val pt = floatArrayOf(e.x, e.y); inv.mapPoints(pt)
                val k = p.faces.indices.minByOrNull { val b = p.faces[it].box; Math.hypot((b.centerX() - pt[0]).toDouble(), (b.centerY() - pt[1]).toDouble()) } ?: return true
                dlg.dismiss()
                work("Gesicht übernehmen …") { project.pickFace(p, k) }
                return true
            }
        }
        dlg = AlertDialog.Builder(this).setTitle("Gesicht antippen").setView(v.apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, resources.displayMetrics.heightPixels * 6 / 10)
            minimumHeight = resources.displayMetrics.heightPixels * 6 / 10
        }).setNegativeButton("Abbrechen", null).show()
    }

    private fun exportVideo() {
        player.stopPlaying()
        busy = "Video wird erstellt … 0 %"; refresh()
        worker.execute {
            val res = try {
                Result.success(VideoExport.export(this, project) { pct -> runOnUiThread { busy = "Video wird erstellt … $pct %"; status.text = busy } })
            } catch (e: Throwable) { Result.failure(e) }
            runOnUiThread {
                busy = null; refresh()
                res.onSuccess { uri ->
                    AlertDialog.Builder(this).setTitle("✓ Video gespeichert")
                        .setMessage("Liegt in der Galerie unter „Filme/Morphing“.")
                        .setPositiveButton("Teilen") { _, _ ->
                            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                                type = "video/mp4"; putExtra(Intent.EXTRA_STREAM, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            }, "Video teilen"))
                        }
                        .setNeutralButton("Ansehen") { _, _ ->
                            startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "video/mp4").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                        }
                        .setNegativeButton("OK", null).show()
                }.onFailure { e ->
                    AlertDialog.Builder(this).setTitle("Video konnte nicht erstellt werden").setMessage(e.message ?: e.toString())
                        .setPositiveButton("OK", null).show()
                }
            }
        }
    }

    // ---------- Vorschau abspielen ----------

    private inner class Player : Thread("vorschau") {
        @Volatile var playing = false
        @Volatile var quit = false
        @Volatile private var seekTo = -1
        private var startAt = 0L; private var startPos = 0
        private val lock = Object()
        private var front: Bitmap? = null; private var back: Bitmap? = null; private var tmp: Bitmap? = null

        fun wake() = synchronized(lock) { lock.notifyAll() }
        fun seek(ms: Int) { seekTo = ms; wake() }
        fun play() {
            val total = project.totalMs()
            startPos = if (seek.progress >= total) 0 else seek.progress
            startAt = System.currentTimeMillis(); playing = true
            playBtn.text = "⏸ Anhalten"; wake()
        }
        fun stopPlaying() { if (playing) { playing = false; runOnUiThread { playBtn.text = "▶ Abspielen" } } }

        override fun run() {
            while (!quit) {
                val fr = project.frames
                var t: Int
                if (busy == null && fr.size >= 2 && playing) {
                    val total = project.totalMs(fr)
                    t = startPos + (System.currentTimeMillis() - startAt).toInt()
                    if (t > total) { startPos = 0; startAt = System.currentTimeMillis(); t = 0 } // in Schleife
                } else if (busy == null && fr.isNotEmpty() && seekTo >= 0) {
                    t = seekTo; seekTo = -1
                } else {
                    synchronized(lock) { try { lock.wait(500) } catch (_: InterruptedException) {} }
                    continue
                }
                // Vorschau in kleinerer Auflösung, damit sie flüssig läuft
                val pw = 640 * fr[0].base.width / maxOf(fr[0].base.width, fr[0].base.height)
                val ph = 640 * fr[0].base.height / maxOf(fr[0].base.width, fr[0].base.height)
                if (back?.width != pw || back?.height != ph) {
                    back = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
                    front = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
                    tmp = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
                }
                try { project.render(t, back!!, tmp!!, fr) } catch (_: Exception) { continue }
                val shown = Semaphore(0)
                val img = back!!; val pos = t
                runOnUiThread { preview.setImageBitmap(img); if (playing) seek.progress = pos; shown.release() }
                shown.acquire()
                back = front; front = img
            }
        }
    }

    // ---------- Updates (wie SchichtWecker) ----------

    /** Bei jedem Öffnen nach Updates schauen */
    private fun checkUpdate(force: Boolean = false) {
        if (updateStarted) return
        if (update != null && Updater.canInstall(this)) { installUpdate(update!!); return }
        Thread {
            val u = Updater.check(this)
            runOnUiThread {
                if (u == null) {
                    if (force) Toast.makeText(this, Updater.status(this) ?: "Du hast die neueste Version (${Updater.currentName(this)})", Toast.LENGTH_LONG).show()
                    refresh()
                } else {
                    update = u
                    if (Updater.canInstall(this)) installUpdate(u) else refresh()
                }
            }
        }.start()
    }

    private fun installUpdate(u: Updater.Info) {
        updateStarted = true
        Toast.makeText(this, "Update ${u.name} wird geladen und installiert …", Toast.LENGTH_LONG).show()
        Thread {
            val err = Updater.downloadAndInstall(this, u)
            runOnUiThread { if (err != null) { updateStarted = false; refresh() } }
        }.start()
    }

    private fun updateCards() {
        val err = Updater.status(this)
        if (err != null) {
            val c = card(Ui.CARD2)
            c.addView(text("⬆ Update klappt nicht", 18f, Ui.WARN, bold = true))
            c.addView(text(err, 13f, Ui.MUTED))
            c.addView(button("Nochmal versuchen", primary = true) { updateStarted = false; Updater.setStatus(this, null); checkUpdate(force = true) })
            c.addView(button("Über Browser installieren") {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.BASE + "morphing.apk?v=" + System.currentTimeMillis())))
            })
            content.addView(c)
        }
        update?.let { u ->
            if (!updateStarted && err == null) {
                val c = card(Ui.CARD2)
                c.addView(text("⬆ Update ${u.name} ist da", 18f, Ui.TEXT, bold = true))
                if (u.notes.isNotBlank()) c.addView(text(u.notes, 14f, Ui.MUTED))
                c.addView(text("Einmalig erlauben, dass Morphing Updates installieren darf – danach geht es automatisch.", 13f, Ui.MUTED))
                c.addView(button("Erlauben & installieren", primary = true) {
                    if (Updater.canInstall(this)) installUpdate(u)
                    else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                })
                content.addView(c)
            }
        }
    }
}

