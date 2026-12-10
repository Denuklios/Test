package de.stellenwerk

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import de.stellenwerk.Ui.button
import de.stellenwerk.Ui.card
import de.stellenwerk.Ui.dp
import de.stellenwerk.Ui.haken
import de.stellenwerk.Ui.hbox
import de.stellenwerk.Ui.section
import de.stellenwerk.Ui.text
import de.stellenwerk.Ui.vbox
import de.stellenwerk.Ui.badge
import de.stellenwerk.Ui.einblenden
import de.stellenwerk.Ui.kachel
import de.stellenwerk.Ui.kopf
import de.stellenwerk.Ui.rundKnopf
import android.graphics.Color
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var content: LinearLayout
    private var update: Updater.Info? = null
    private var updateStarted = false
    @Volatile private var checking = false
    private var zeigeArchiv = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Notif.channels(this)
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isFillViewport = true }
        content = vbox(14)
        scroll.addView(content)
        val root = android.widget.FrameLayout(this)
        root.addView(scroll)
        val fab = text("＋", 30f, Color.WHITE).apply {
            gravity = android.view.Gravity.CENTER
            background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TL_BR,
                intArrayOf(Ui.BLAU, Ui.ACCENT)).apply { shape = android.graphics.drawable.GradientDrawable.OVAL }
            elevation = dp(10).toFloat()
            setOnClickListener { NeueStelle.zeigen(this@MainActivity) { oeffne(it) } }
        }
        root.addView(fab, android.widget.FrameLayout.LayoutParams(dp(64), dp(64), android.view.Gravity.BOTTOM or android.view.Gravity.END).apply {
            setMargins(0, 0, dp(22), dp(28))
        })
        setContentView(root)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    override fun onResume() {
        super.onResume()
        Reminders.alles(this)
        render()
        checkUpdate()
    }

    override fun onPause() {
        super.onPause()
        Widget.aktualisieren(this)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        render()
    }

    /** Bei jedem Öffnen nach Updates schauen */
    private fun checkUpdate(force: Boolean = false) {
        if (updateStarted || checking) return
        if (update != null && Updater.canInstall(this)) { installUpdate(update!!); return }
        checking = true
        Thread {
            val u = Updater.check(this)
            checking = false
            runOnUiThread {
                if (u == null) {
                    if (force) Toast.makeText(this, Updater.status(this) ?: "Du hast die neueste Version (${Updater.currentName(this)})", Toast.LENGTH_LONG).show()
                    if (Updater.status(this) != null) render()
                    return@runOnUiThread
                }
                update = u
                if (Updater.canInstall(this)) installUpdate(u) else render()
            }
        }.start()
    }

    private fun installUpdate(u: Updater.Info) {
        updateStarted = true
        Toast.makeText(this, "Update ${u.name} wird geladen und installiert …", Toast.LENGTH_LONG).show()
        Thread {
            val err = Updater.downloadAndInstall(this, u)
            runOnUiThread {
                if (err != null) { updateStarted = false; render() }
            }
        }.start()
    }

    private fun render() {
        val store = Store.get(this)
        val heute = Plan.heute()
        content.removeAllViews()
        var nr = 0
        fun add(v: android.view.View) { content.addView(v); v.einblenden(nr++) }

        val offen = Plan.offen(store.stellen)
        val aktiv = store.stellen.filter { !it.archiviert }
        val jetzt = offen.filter { it.tag <= heute }
        val woche = offen.count { it.tag in (heute + 1)..(heute + 7) }

        // Kopf mit Zahlen
        val stunde = java.time.LocalTime.now().hour
        val gruss = when { stunde < 11 -> "Moin! ☀️"; stunde < 17 -> "Moin! 🌊"; else -> "Moin! 🌙" }
        val kacheln = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        fun kp() = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        kacheln.addView(kachel(offen.count { it.tag < heute }, "überfällig", Ui.WARN), kp())
        kacheln.addView(kachel(offen.count { it.tag == heute }, "heute", Ui.GOLD), kp())
        kacheln.addView(kachel(woche, "7 Tage", Color.WHITE), kp())
        kacheln.addView(kachel(aktiv.size, "Stellen", Color.WHITE), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        content.addView(kopf(gruss, Plan.datum(heute, true).replace(".", ". ").replace("  ", " ").trim(),
            rechts = rundKnopf("⚙") { startActivity(Intent(this, SettingsActivity::class.java)) }, extra = kacheln))

        updateKarten()

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            val c = card(Ui.CARD2)
            c.addView(text("🔔 Erinnerungen sind aus", 18f, Ui.WARN, bold = true))
            c.addView(text("Ohne Benachrichtigungen kann die App nicht an Fristen erinnern.", 14f, Ui.MUTED))
            c.addView(button("Benachrichtigungen erlauben", primary = true) {
                startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            })
            add(c)
        }

        // Fehlende Angaben – sonst kann die App keine Fristen rechnen
        val luecken = aktiv.filter { it.fehlt().isNotEmpty() }
        if (luecken.isNotEmpty()) {
            val c = card(0xFF3A2E12.toInt())
            c.addView(text("✎ Angaben fehlen", 17f, Ui.GOLD, bold = true))
            luecken.forEach { s ->
                c.addView(text("${s.titel}: ${s.fehlt().joinToString(", ")}", 14f, Ui.TEXT).apply {
                    setPadding(0, dp(6), 0, dp(6)); setOnClickListener { oeffne(s) }
                })
            }
            add(c)
        }

        // Heute & überfällig
        add(section("🎯 Heute dran"))
        if (jetzt.isEmpty()) {
            val c = card()
            c.addView(text(if (aktiv.isEmpty()) "Noch keine Stelle angelegt – unten rechts auf ＋ tippen." else "✨ Alles erledigt. Heute ist nichts fällig.", 16f, Ui.OK))
            add(c)
        } else {
            val c = card()
            jetzt.forEach { c.addView(eintragZeile(it, heute)) }
            add(c)
        }

        // Gespräche
        val f = SimpleDateFormat("EE dd.MM.", Locale.GERMANY)
        val fz = SimpleDateFormat("HH:mm", Locale.GERMANY)
        val bis = System.currentTimeMillis() + 14 * 86_400_000L
        val gespraeche = aktiv.flatMap { s -> s.termine.map { s to it } }
            .filter { it.second.zeit >= System.currentTimeMillis() - 3600_000L && it.second.zeit <= bis }.sortedBy { it.second.zeit }
        if (gespraeche.isNotEmpty()) {
            add(section("🗓 Gespräche & Termine"))
            val c = card()
            gespraeche.forEach { (s, t) ->
                val row = hbox().apply { setPadding(0, dp(8), 0, dp(8)); setOnClickListener { oeffne(s) } }
                val zeit = vbox().apply {
                    gravity = android.view.Gravity.CENTER
                    background = Ui.verlauf(intArrayOf(0xFFFFB347.toInt(), Ui.GOLD), dp(14).toFloat())
                    setPadding(dp(8), dp(6), dp(8), dp(6))
                    addView(text(fz.format(Date(t.zeit)), 16f, Ui.BG, bold = true).apply { gravity = android.view.Gravity.CENTER })
                    addView(text(f.format(Date(t.zeit)), 11f, Ui.BG).apply { gravity = android.view.Gravity.CENTER })
                }
                row.addView(zeit, LinearLayout.LayoutParams(dp(76), ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(14) })
                val col = vbox()
                col.addView(text(t.titel + (if (t.ort.isNotBlank()) " · ${t.ort}" else ""), 16f))
                col.addView(text(s.titel, 13f, Ui.MUTED))
                row.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                c.addView(row)
            }
            add(c)
        }

        // Demnächst
        val bald = offen.filter { it.tag > heute && it.tag <= heute + 14 }
        if (bald.isNotEmpty()) {
            add(section("⏳ Nächste 14 Tage"))
            val c = card()
            bald.forEach { c.addView(eintragZeile(it, heute)) }
            add(c)
        }

        // Stellen
        add(section("📋 Stellen"))
        if (aktiv.isEmpty()) add(card().apply { addView(text("Hier erscheinen deine laufenden Auswahlverfahren.", 15f, Ui.MUTED)) })
        aktiv.forEach { add(stellenKarte(it, heute)) }

        val archiv = store.stellen.filter { it.archiviert }
        if (archiv.isNotEmpty()) {
            add(button(if (zeigeArchiv) "Abgeschlossene ausblenden" else "🗄 Abgeschlossene Stellen (${archiv.size})") {
                zeigeArchiv = !zeigeArchiv; render()
            })
            if (zeigeArchiv) archiv.forEach { add(stellenKarte(it, heute)) }
        }

        content.addView(text("🔔 Erinnerung ${Reminders.naechsteTaeglich(this)}\nVersion ${Updater.currentName(this)} · antippen = nach Update suchen", 12f, Ui.MUTED).apply {
            setPadding(dp(8), dp(24), 0, dp(96))
            setOnClickListener { updateStarted = false; Updater.setStatus(this@MainActivity, null); checkUpdate(force = true) }
        })
    }

    private fun updateKarten() {
        val updErr = Updater.status(this)
        if (updErr != null) {
            val c = card(Ui.CARD2)
            c.addView(text("⬆ Update klappt nicht", 18f, Ui.WARN, bold = true))
            c.addView(text(updErr, 13f, Ui.MUTED))
            c.addView(button("Nochmal versuchen", primary = true) { updateStarted = false; Updater.setStatus(this, null); checkUpdate(force = true) })
            c.addView(button("Über Browser installieren") {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.BASE + Updater.APK + "?v=" + System.currentTimeMillis())))
            })
            content.addView(c)
        }
        update?.let { u ->
            if (!updateStarted && updErr == null) {
                val c = card(Ui.CARD2)
                c.addView(text("⬆ Update ${u.name} ist da", 18f, Ui.TEXT, bold = true))
                if (u.notes.isNotBlank()) c.addView(text(u.notes, 14f, Ui.MUTED))
                c.addView(text("Einmalig erlauben, dass HireWave Updates installieren darf – danach geht es automatisch.", 13f, Ui.MUTED))
                c.addView(button("Installation erlauben", primary = true) {
                    if (Updater.canInstall(this)) installUpdate(u)
                    else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                })
                c.addView(button("Über Browser installieren") {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u.url)))
                })
                content.addView(c)
            }
        }
    }

    private fun farbe(tag: Long, heute: Long) = when {
        tag < heute -> Ui.WARN
        tag == heute -> Ui.GOLD
        tag <= heute + Prefs(this).vorwarnTage -> Ui.ACCENT
        else -> Ui.MUTED
    }

    private fun eintragZeile(e: Plan.Eintrag, heute: Long) = hbox().apply {
        setPadding(0, dp(9), 0, dp(9))
        val col = farbe(e.tag, heute)
        addView(haken(false, col) {
            e.schritt.erledigt = heute
            Store.get(this@MainActivity).save()
            Notif.weg(this@MainActivity, Notif.idFuer(e.stelle.id, e.schritt.id))
            Toast.makeText(this@MainActivity, "✓ Erledigt: ${e.schritt.name}", Toast.LENGTH_SHORT).show()
            render()
        })
        val t = vbox()
        t.addView(text(e.schritt.name, 15.5f))
        t.addView(text(e.stelle.titel, 13f, Ui.MUTED))
        addView(t, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val d = e.tag - heute
        val label = when { d < 0 -> "${-d} T. drüber"; d == 0L -> "HEUTE"; d == 1L -> "morgen"; else -> Plan.datum(e.tag) }
        addView(badge(label, col), LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8) })
        setOnClickListener { oeffne(e.stelle) }
    }

    private fun stellenKarte(s: Stelle, heute: Long) = card().apply {
        val zeile = hbox()
        val anteil = if (s.schritte.isEmpty()) 0f else s.erledigtAnzahl().toFloat() / s.schritte.size
        zeile.addView(Ui.Ring(this@MainActivity, anteil, if (s.archiviert) Ui.MUTED else Ui.OK),
            LinearLayout.LayoutParams(dp(58), dp(58)).apply { marginEnd = dp(14) })
        val col = vbox()
        col.addView(text(s.titel.ifBlank { "(ohne Titel)" }, 17f, if (s.archiviert) Ui.MUTED else Ui.TEXT, bold = true))
        if (s.untertitel().isNotBlank()) col.addView(text(s.untertitel(), 13f, Ui.MUTED))
        val chips = hbox().apply { setPadding(0, dp(6), 0, 0) }
        if (s.ablauf == "ausbildung") chips.addView(badge("AZUBI", 0xFFB388FF.toInt()), LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(6) })
        s.ende?.let { e ->
            chips.addView(badge(if (e >= heute) "Frist ${Plan.datum(e)}" else "Frist vorbei", if (e >= heute) Ui.ACCENT else Ui.MUTED))
        } ?: chips.addView(badge("Frist fehlt", Ui.GOLD))
        if (s.bewerbungen > 0) chips.addView(badge("${s.bewerbungen} Bew.", Ui.BLAU), LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(6) })
        col.addView(chips)
        zeile.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        addView(zeile)
        val n = Plan.naechster(s)
        if (n != null && !s.archiviert) {
            val (x, tag) = n
            addView(text("➜ ${x.name}" + (tag?.let { " · ${Plan.datum(it)}" } ?: ""), 14f,
                tag?.let { farbe(it, heute) } ?: Ui.MUTED).apply { setPadding(0, dp(10), 0, 0) })
        }
        setOnClickListener { oeffne(s) }
    }

    private fun oeffne(s: Stelle) = startActivity(Intent(this, StelleActivity::class.java).putExtra("id", s.id))
}
