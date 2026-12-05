package de.drehfoto

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Outline
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import de.drehfoto.Ui.Style
import de.drehfoto.Ui.badge
import de.drehfoto.Ui.card
import de.drehfoto.Ui.dp
import de.drehfoto.Ui.dpf
import de.drehfoto.Ui.hbox
import de.drehfoto.Ui.iconView
import de.drehfoto.Ui.label
import de.drehfoto.Ui.pill
import de.drehfoto.Ui.ripple
import de.drehfoto.Ui.rounded
import de.drehfoto.Ui.text
import de.drehfoto.Ui.title
import de.drehfoto.Ui.vbox

class MainActivity : Activity() {
    private lateinit var content: LinearLayout
    private var update: Updater.Info? = null
    private var updateStarted = false
    private var checking = false
    private val thumbs = HashMap<String, Bitmap?>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isVerticalScrollBarEnabled = false }
        content = vbox().apply { setPadding(dp(20), dp(28), dp(20), dp(20)) }
        scroll.addView(content)
        setContentView(scroll)
        Updater.schedule(this)
        Segment.prefetch(this)   // Objekterkennung schon mal laden
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2)
    }

    override fun onResume() {
        super.onResume()
        refresh()
        checkUpdate()   // bei jedem Öffnen
    }

    private fun checkUpdate(force: Boolean = false) {
        if (updateStarted || checking) return
        update?.let { if (Updater.canInstall(this)) { installUpdate(it); return } }
        checking = true
        Thread {
            val u = Updater.check(this)
            runOnUiThread {
                checking = false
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

    private fun refresh() {
        content.removeAllViews()

        // Kopf
        val head = hbox().apply { setPadding(dp(4), 0, 0, dp(22)) }
        head.addView(ImageView(this).apply {
            setImageResource(R.drawable.ic_launcher)
            outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(v: View, out: Outline) { out.setRoundRect(0, 0, v.width, v.height, dpf(14f)) }
            }
            clipToOutline = true
        }, LinearLayout.LayoutParams(dp(50), dp(50)).apply { marginEnd = dp(14) })
        val ht = vbox()
        ht.addView(title("Orbiq", 28f))
        ht.addView(text("360°-Fotos & 3D-Modelle für die Website", 13.5f, Ui.MUTED))
        head.addView(ht)
        content.addView(head)

        updateCards()

        // Großer Start-Knopf
        val hero = hbox().apply {
            background = ripple(Ui.gradient(dpf(26f)), dpf(26f))
            setPadding(dp(22), dp(22), dp(18), dp(22))
            isClickable = true
            setOnClickListener { startActivity(Intent(this@MainActivity, CaptureActivity::class.java)) }
        }
        val hcol = vbox()
        hcol.addView(text("Neues Produkt aufnehmen", 19f, Ui.ON_ACCENT).apply { typeface = Ui.BOLD })
        hcol.addView(text("Freehand · Spin · Autospin", 13.5f, 0xCC06121F.toInt()).apply { setPadding(0, dp(4), 0, 0) })
        hero.addView(hcol, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        hero.addView(FrameLayout(this).apply {
            background = rounded(0x2606121F, dpf(28f))
            addView(iconView(Icon.Kind.CAMERA, Ui.ON_ACCENT, 28, 2.2f), FrameLayout.LayoutParams(dp(28), dp(28), Gravity.CENTER))
        }, LinearLayout.LayoutParams(dp(56), dp(56)))
        content.addView(hero, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) })

        val list = Store.list(this)
        if (list.isEmpty()) howTo()
        else {
            val online = list.count { it.isUploaded }
            content.addView(label("Deine Produkte · ${list.size}" + if (online > 0) " · $online online" else ""))
            var row: LinearLayout? = null
            list.forEachIndexed { i, o ->
                if (i % 2 == 0) { row = hbox().apply { gravity = Gravity.TOP }; content.addView(row) }
                row!!.addView(tile(o), LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                    if (i % 2 == 1) marginStart = dp(12)
                    bottomMargin = dp(12)
                })
            }
            if (list.size % 2 == 1) row!!.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f).apply { marginStart = dp(12) })
        }

        content.addView(text("Orbiq ${Updater.currentName(this)} · antippen = nach Update suchen", 12f, Ui.FAINT).apply {
            gravity = Gravity.CENTER; setPadding(0, dp(20), 0, dp(12))
            setOnClickListener { updateStarted = false; Updater.setStatus(this@MainActivity, null); checkUpdate(force = true) }
        })
    }

    private fun tile(o: Obj): View {
        val t = vbox().apply {
            background = ripple(rounded(Ui.SURFACE, dpf(20f), dp(1), Ui.STROKE), dpf(20f))
            setPadding(dp(8), dp(8), dp(8), dp(12))
            isClickable = true
            setOnClickListener { startActivity(Intent(this@MainActivity, ViewerActivity::class.java).putExtra("id", o.id)) }
        }
        val img = ImageView(this).apply {
            scaleType = ImageView.ScaleType.CENTER_CROP
            setBackgroundColor(Ui.SURFACE2)
            outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(v: View, out: Outline) { out.setRoundRect(0, 0, v.width, v.height, dpf(14f)) }
            }
            clipToOutline = true
        }
        val bmp = thumbs.getOrPut(o.id) { Bilder.loadScaled(Store.frame(this, o.id, 0, 0), 360) }
        if (bmp != null) img.setImageBitmap(bmp)
        t.addView(SquareFrame(this).apply { addView(img) })
        t.addView(text(o.name, 15f, Ui.TEXT, bold = true).apply {
            maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(dp(4), dp(10), dp(4), dp(6))
        })
        val meta = hbox().apply { setPadding(dp(4), 0, dp(4), 0) }
        meta.addView(when { o.isUploaded -> badge("● Online", Ui.OK); o.uploadedAt > 0 -> badge("Geändert", Ui.WARN); else -> badge("Entwurf", Ui.MUTED) })
        meta.addView(text("  ${o.frames} Bilder", 12f, Ui.FAINT))
        t.addView(meta)
        return t
    }

    private fun howTo() {
        content.addView(label("So geht's"))
        val c = card()
        fun step(icon: Icon.Kind, head: String, body: String, last: Boolean = false) {
            val r = hbox().apply { gravity = Gravity.TOP; setPadding(0, 0, 0, if (last) 0 else dp(16)) }
            r.addView(FrameLayout(this).apply {
                background = rounded(0x1F38BDF8, dpf(12f))
                addView(iconView(icon, Ui.ACCENT, 22), FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER))
            }, LinearLayout.LayoutParams(dp(42), dp(42)).apply { marginEnd = dp(14) })
            val col = vbox()
            col.addView(text(head, 15.5f, Ui.TEXT, bold = true))
            col.addView(text(body, 13.5f, Ui.MUTED).apply { setPadding(0, dp(2), 0, 0) })
            r.addView(col, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            c.addView(r)
        }
        step(Icon.Kind.ORBIT, "Freehand", "Einmal langsam um das Produkt gehen – die App löst von selbst aus.")
        step(Icon.Kind.PLATE, "Spin", "Handy aufs Stativ, Drehteller weiterdrehen und loslassen – das Foto kommt automatisch.")
        step(Icon.Kind.MOTOR, "Autospin", "Handy aufs Stativ, Motor-Drehteller an, Start – die App erkennt, wann die Runde voll ist.")
        step(Icon.Kind.SPARK, "Automatisch ausgerichtet", "Verrutscht ein Bild etwas, wird es danach passend verschoben und skaliert.")
        step(Icon.Kind.CUBE, "3D-Modell", "Aus denselben Fotos rechnet Orbiq ein echtes 3D-Modell – für die Website und den 3D-Druck.", last = true)
        content.addView(c)
        content.addView(text("Tipp: ruhiger, einfarbiger Hintergrund und gleichmäßiges Licht ergeben die schönsten Drehungen.", 13f, Ui.FAINT).apply {
            setPadding(dp(4), 0, dp(4), 0)
        })
    }

    private fun updateCards() {
        val updErr = Updater.status(this)
        if (updErr != null) {
            val c = card()
            c.addView(text("Update klappt nicht", 17f, Ui.WARN, bold = true))
            c.addView(text(updErr, 13f, Ui.MUTED))
            c.addView(pill("Nochmal versuchen", Icon.Kind.UNDO, Style.PRIMARY) { updateStarted = false; Updater.setStatus(this, null); checkUpdate(force = true) })
            c.addView(pill("Über Browser installieren", Icon.Kind.GLOBE) { browser() })
            content.addView(c)
        }
        update?.let { u ->
            if (!updateStarted && updErr == null) {
                val c = card()
                c.addView(text("Update ${u.name} ist da", 17f, Ui.TEXT, bold = true))
                if (u.notes.isNotBlank()) c.addView(text(u.notes, 13.5f, Ui.MUTED).apply { setPadding(0, dp(4), 0, 0) })
                c.addView(text("Einmal erlauben, dass Orbiq Updates installieren darf – danach geht es automatisch.", 13f, Ui.FAINT).apply { setPadding(0, dp(6), 0, 0) })
                c.addView(pill("Erlauben & installieren", Icon.Kind.UPLOAD, Style.PRIMARY) {
                    if (Updater.canInstall(this)) installUpdate(u)
                    else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                })
                c.addView(pill("Über Browser installieren", Icon.Kind.GLOBE) { browser() })
                content.addView(c)
            }
        }
    }

    private fun browser() = startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "orbiq.apk?v=" + System.currentTimeMillis())))
}

/** Hält sein Kind quadratisch */
class SquareFrame(ctx: android.content.Context) : FrameLayout(ctx) {
    override fun onMeasure(w: Int, h: Int) = super.onMeasure(w, w)
}
