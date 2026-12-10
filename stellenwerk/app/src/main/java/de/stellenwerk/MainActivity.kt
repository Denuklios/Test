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
import de.stellenwerk.Ui.eingabe
import de.stellenwerk.Ui.haken
import de.stellenwerk.Ui.hbox
import de.stellenwerk.Ui.section
import de.stellenwerk.Ui.text
import de.stellenwerk.Ui.vbox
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
        content = vbox(16)
        scroll.addView(content)
        setContentView(scroll)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    override fun onResume() {
        super.onResume()
        Reminders.alles(this)
        render()
        checkUpdate()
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

        // Kopf
        val head = hbox().apply { setPadding(dp(4), dp(8), 0, dp(4)) }
        val titel = vbox()
        titel.addView(text("Stellenwerk", 26f, Ui.TEXT, bold = true))
        titel.addView(text(Plan.datum(heute, true), 14f, Ui.MUTED))
        head.addView(titel, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        head.addView(text("⚙", 26f, Ui.MUTED).apply {
            setPadding(dp(12), 0, dp(4), 0)
            setOnClickListener { startActivity(Intent(this@MainActivity, SettingsActivity::class.java)) }
        })
        content.addView(head)

        updateKarten()

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            val c = card(Ui.CARD2)
            c.addView(text("🔔 Erinnerungen sind aus", 18f, Ui.WARN, bold = true))
            c.addView(text("Ohne Benachrichtigungen kann die App nicht an Fristen erinnern.", 14f, Ui.MUTED))
            c.addView(button("Benachrichtigungen erlauben", primary = true) {
                startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            })
            content.addView(c)
        }

        val offen = Plan.offen(store.stellen)
        val aktiv = store.stellen.filter { !it.archiviert }

        // Heute & überfällig
        val jetzt = offen.filter { it.tag <= heute }
        content.addView(section("Heute zu erledigen"))
        if (jetzt.isEmpty()) {
            val c = card()
            c.addView(text(if (aktiv.isEmpty()) "Noch keine Stelle angelegt." else "✓ Heute ist nichts fällig.", 16f, Ui.OK))
            content.addView(c)
        } else {
            val c = card()
            jetzt.forEach { c.addView(eintragZeile(it, heute)) }
            content.addView(c)
        }

        // Gespräche
        val f = SimpleDateFormat("EE dd.MM. · HH:mm", Locale.GERMANY)
        val bis = System.currentTimeMillis() + 14 * 86_400_000L
        val gespraeche = aktiv.flatMap { s -> s.termine.map { s to it } }
            .filter { it.second.zeit >= System.currentTimeMillis() - 3600_000L && it.second.zeit <= bis }.sortedBy { it.second.zeit }
        if (gespraeche.isNotEmpty()) {
            content.addView(section("Gespräche & Termine"))
            val c = card()
            gespraeche.forEach { (s, t) ->
                val row = vbox().apply {
                    setPadding(0, dp(8), 0, dp(8))
                    setOnClickListener { oeffne(s) }
                }
                row.addView(text(f.format(Date(t.zeit)) + " Uhr", 14f, Ui.GOLD, bold = true))
                row.addView(text(t.titel + (if (t.ort.isNotBlank()) " · ${t.ort}" else ""), 16f))
                row.addView(text(s.titel, 13f, Ui.MUTED))
                c.addView(row)
            }
            content.addView(c)
        }

        // Demnächst
        val bald = offen.filter { it.tag > heute && it.tag <= heute + 14 }
        if (bald.isNotEmpty()) {
            content.addView(section("Nächste 14 Tage"))
            val c = card()
            bald.forEach { c.addView(eintragZeile(it, heute)) }
            content.addView(c)
        }

        // Stellen
        content.addView(section("Stellen (${aktiv.size})"))
        aktiv.forEach { content.addView(stellenKarte(it, heute)) }
        content.addView(button("+ Neue Stelle anlegen", primary = true) {
            eingabe("Neue Stelle", "", hint = "z. B. Sachbearbeitung Deichbau (m/w/d)") { t ->
                if (t.isNotBlank()) oeffne(Store.get(this).neueStelle(t))
            }
        })

        val archiv = store.stellen.filter { it.archiviert }
        if (archiv.isNotEmpty()) {
            content.addView(button(if (zeigeArchiv) "Abgeschlossene ausblenden" else "Abgeschlossene Stellen (${archiv.size})") {
                zeigeArchiv = !zeigeArchiv; render()
            })
            if (zeigeArchiv) archiv.forEach { content.addView(stellenKarte(it, heute)) }
        }

        content.addView(text("Tägliche Erinnerung ${Reminders.naechsteTaeglich(this)}\nVersion ${Updater.currentName(this)} · antippen = nach Update suchen", 12f, Ui.MUTED).apply {
            setPadding(dp(4), dp(24), 0, dp(24))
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
                c.addView(text("Einmalig erlauben, dass Stellenwerk Updates installieren darf – danach geht es automatisch.", 13f, Ui.MUTED))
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
        setPadding(0, dp(8), 0, dp(8))
        val col = farbe(e.tag, heute)
        addView(haken(false, col) {
            e.schritt.erledigt = heute
            Store.get(this@MainActivity).save()
            Notif.weg(this@MainActivity, Notif.idFuer(e.stelle.id, e.schritt.id))
            Toast.makeText(this@MainActivity, "Erledigt: ${e.schritt.name}", Toast.LENGTH_SHORT).show()
            render()
        })
        val t = vbox()
        t.addView(text(e.schritt.name, 16f))
        t.addView(text(e.stelle.titel, 13f, Ui.MUTED))
        t.addView(text("${Plan.datum(e.tag)} · ${Plan.abstand(e.tag, heute)}", 13f, col, bold = true))
        addView(t, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        setOnClickListener { oeffne(e.stelle) }
    }

    private fun stellenKarte(s: Stelle, heute: Long) = card().apply {
        addView(text(s.titel.ifBlank { "(ohne Titel)" }, 18f, if (s.archiviert) Ui.MUTED else Ui.TEXT, bold = true))
        if (s.untertitel().isNotBlank()) addView(text(s.untertitel(), 13f, Ui.MUTED))
        s.ende?.let { e ->
            val txt = if (e >= heute) "Bewerbungsfrist bis ${Plan.datum(e)} (${Plan.abstand(e, heute)})" else "Bewerbungsfrist abgelaufen (${Plan.datum(e)})"
            addView(text(txt, 14f, if (e >= heute) Ui.ACCENT else Ui.MUTED).apply { setPadding(0, dp(6), 0, 0) })
        } ?: addView(text("Bewerbungsfrist noch nicht eingetragen", 14f, Ui.GOLD).apply { setPadding(0, dp(6), 0, 0) })
        val n = Plan.naechster(s)
        if (n != null && !s.archiviert) {
            val (x, tag) = n
            addView(text("Als Nächstes: ${x.name}" + (tag?.let { " · ${Plan.datum(it)}" } ?: ""), 14f,
                tag?.let { farbe(it, heute) } ?: Ui.MUTED))
        }
        addView(fortschritt(s.erledigtAnzahl(), s.schritte.size))
        setOnClickListener { oeffne(s) }
    }

    private fun fortschritt(fertig: Int, gesamt: Int) = vbox().apply {
        setPadding(0, dp(10), 0, 0)
        val bar = LinearLayout(this@MainActivity).apply { background = Ui.rounded(Ui.CARD2, dp(4).toFloat()) }
        val anteil = if (gesamt == 0) 0f else fertig.toFloat() / gesamt
        bar.addView(android.view.View(this@MainActivity).apply { background = Ui.rounded(Ui.OK, dp(4).toFloat()) },
            LinearLayout.LayoutParams(0, dp(6), anteil))
        bar.addView(android.view.View(this@MainActivity), LinearLayout.LayoutParams(0, dp(6), 1f - anteil))
        addView(bar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(6)))
        addView(text("$fertig von $gesamt Schritten erledigt", 12f, Ui.MUTED).apply { setPadding(0, dp(4), 0, 0) })
    }

    private fun oeffne(s: Stelle) = startActivity(Intent(this, StelleActivity::class.java).putExtra("id", s.id))
}
