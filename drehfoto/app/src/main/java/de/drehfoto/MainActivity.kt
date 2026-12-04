package de.drehfoto

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import de.drehfoto.Ui.button
import de.drehfoto.Ui.card
import de.drehfoto.Ui.dp
import de.drehfoto.Ui.hbox
import de.drehfoto.Ui.rounded
import de.drehfoto.Ui.text
import de.drehfoto.Ui.vbox

class MainActivity : Activity() {
    private lateinit var content: LinearLayout
    private var update: Updater.Info? = null
    private var updateStarted = false
    private var checking = false
    private val thumbs = HashMap<String, Bitmap?>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val scroll = ScrollView(this)
        content = vbox(16)
        scroll.addView(content)
        setContentView(scroll)
        Updater.schedule(this)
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
        content.addView(text("DrehFoto", 28f, Ui.TEXT, bold = true))
        content.addView(text("Gegenstände rundherum fotografieren – auf der Website von allen Seiten drehbar", 14f, Ui.MUTED).apply {
            setPadding(0, 0, 0, dp(16))
        })

        val updErr = Updater.status(this)
        if (updErr != null) {
            val c = card(Ui.CARD2)
            c.addView(text("⬆ Update klappt nicht", 18f, Ui.WARN, bold = true))
            c.addView(text(updErr, 13f, Ui.MUTED))
            c.addView(button("Nochmal versuchen", primary = true) { updateStarted = false; Updater.setStatus(this, null); checkUpdate(force = true) })
            c.addView(button("Über Browser installieren") {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "drehfoto.apk?v=" + System.currentTimeMillis())))
            })
            content.addView(c)
        }
        update?.let { u ->
            if (!updateStarted && updErr == null) {
                val c = card(Ui.CARD2)
                c.addView(text("⬆ Update ${u.name} ist da", 18f, Ui.TEXT, bold = true))
                if (u.notes.isNotBlank()) c.addView(text(u.notes, 14f, Ui.MUTED))
                c.addView(text("Einmalig erlauben, dass DrehFoto Updates installieren darf – danach geht es automatisch.", 13f, Ui.MUTED))
                c.addView(button("Erlauben & installieren", primary = true) {
                    if (Updater.canInstall(this)) installUpdate(u)
                    else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                })
                c.addView(button("Über Browser installieren") {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "drehfoto.apk?v=" + System.currentTimeMillis())))
                })
                content.addView(c)
            }
        }

        content.addView(button("📷  Neuen Gegenstand fotografieren", primary = true) {
            startActivity(Intent(this, CaptureActivity::class.java))
        }.apply { layoutParams = (layoutParams as LinearLayout.LayoutParams).apply { height = dp(64); bottomMargin = dp(16) }; textSize = 17f })

        val list = Store.list(this).filter { !it.id.startsWith("_") }
        if (list.isEmpty()) {
            val c = card()
            c.addView(text("So geht's", 18f, Ui.TEXT, bold = true))
            c.addView(text(
                "• Herumlaufen: Gegenstand hinstellen, langsam einmal drumherum gehen – die App löst von selbst aus.\n" +
                    "• Drehteller von Hand: Handy aufs Stativ, Teller weiterdrehen und loslassen – Foto kommt automatisch.\n" +
                    "• Drehteller mit Motor: Handy aufs Stativ, Teller an, Start – die App merkt, wann die Runde voll ist.\n\n" +
                    "Tipps: ruhiger, einfarbiger Hintergrund, gleichmäßiges Licht (kein direktes Sonnenlicht), " +
                    "Gegenstand in die Mitte des hellen Quadrats. Auf die Vorschau tippen = scharf stellen.",
                14f, Ui.MUTED,
            ))
            content.addView(c)
        }
        for (o in list) {
            val row = hbox().apply {
                background = rounded(Ui.CARD, dp(18).toFloat())
                setPadding(dp(10), dp(10), dp(14), dp(10))
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
                    .apply { bottomMargin = dp(10) }
                setOnClickListener { startActivity(Intent(this@MainActivity, ViewerActivity::class.java).putExtra("id", o.id)) }
            }
            val img = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
            val t = thumbs.getOrPut(o.id) { Bilder.loadScaled(Store.frame(this, o.id, 0, 0), 200) }
            if (t != null) img.setImageBitmap(t)
            row.addView(img, LinearLayout.LayoutParams(dp(64), dp(64)).apply { marginEnd = dp(14) })
            val col = vbox()
            col.addView(text(o.name, 17f, Ui.TEXT, bold = true))
            col.addView(text("${o.frames} Bilder · " + if (o.isUploaded) "✓ online" else "nicht online", 13f, if (o.isUploaded) Ui.OK else Ui.MUTED))
            row.addView(col, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            row.addView(text("›", 26f, Ui.MUTED))
            content.addView(row)
        }

        content.addView(text("Version ${Updater.currentName(this)} · antippen = nach Update suchen", 12f, Ui.MUTED).apply {
            gravity = Gravity.CENTER; setPadding(0, dp(16), 0, dp(24))
            setOnClickListener { updateStarted = false; Updater.setStatus(this@MainActivity, null); checkUpdate(force = true) }
        })
    }
}
