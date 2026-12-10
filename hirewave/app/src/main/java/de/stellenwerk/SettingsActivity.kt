package de.stellenwerk

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.Toast
import de.stellenwerk.Ui.auswahl
import de.stellenwerk.Ui.button
import de.stellenwerk.Ui.card
import de.stellenwerk.Ui.divider
import de.stellenwerk.Ui.dp
import de.stellenwerk.Ui.frage
import de.stellenwerk.Ui.hbox
import de.stellenwerk.Ui.section
import de.stellenwerk.Ui.switchRow
import de.stellenwerk.Ui.text
import de.stellenwerk.Ui.uhrzeit
import de.stellenwerk.Ui.valueRow
import de.stellenwerk.Ui.vbox
import de.stellenwerk.Ui.kopf
import de.stellenwerk.Ui.rundKnopf
import org.json.JSONObject
import java.time.LocalDate

class SettingsActivity : Activity() {
    private lateinit var content: LinearLayout
    private val store get() = Store.get(this)
    private var ablaufId = "stelle"
    private val vorlage get() = store.ablauf(ablaufId).schritte

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isFillViewport = true }
        content = vbox(16)
        scroll.addView(content)
        setContentView(scroll)
        render()
    }

    private fun render() {
        val p = Prefs(this)
        content.removeAllViews()
        content.addView(kopf("Einstellungen", "Erinnerungen, Abläufe & Sicherung",
            links = rundKnopf("←") { finish() }.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(14) }))

        // Erinnerungen
        content.addView(section("Erinnerungen"))
        val e = card()
        e.addView(valueRow("Tägliche Erinnerung um", Ui.hm(p.zeit)) { uhrzeit(p.zeit) { p.zeit = it; Reminders.alles(this); render() } })
        e.addView(divider())
        e.addView(valueRow("Nochmal erinnern um", if (p.zeit2 < 0) "aus" else Ui.hm(p.zeit2)) {
            auswahl("Zweite Erinnerung am Tag", listOf("Uhrzeit wählen …", "Aus")) { i ->
                if (i == 0) uhrzeit(if (p.zeit2 < 0) 13 * 60 + 30 else p.zeit2) { p.zeit2 = it; Reminders.alles(this); render() }
                else { p.zeit2 = -1; Reminders.alles(this); render() }
            }
        })
        e.addView(divider())
        e.addView(valueRow("Vorwarnung", tageText(p.vorwarnTage)) {
            val opt = (0..7).toList()
            auswahl("Wie viele Tage vorher Bescheid geben?", opt.map { tageText(it) }) { p.vorwarnTage = opt[it]; render() }
        })
        e.addView(divider())
        e.addView(valueRow("Vor Gesprächen erinnern", minText(p.terminVorher)) {
            val opt = listOf(15, 30, 60, 120, 24 * 60)
            auswahl("Wie lange vor einem Termin?", opt.map { minText(it) }) { p.terminVorher = opt[it]; Reminders.termine(this); render() }
        })
        e.addView(divider())
        e.addView(switchRow("Überfälliges anheften", "Bleibt in der Leiste stehen, bis es erledigt ist", p.anheften) { p.anheften = it })
        e.addView(divider())
        e.addView(switchRow("Auch am Wochenende erinnern", "Sonst kommt Freitag schon die Vorschau aufs Wochenende", p.wochenende) { p.wochenende = it })
        content.addView(e)
        content.addView(button("Erinnerung jetzt testen") {
            Reminders.tagesErinnerung(this, auchAmWochenende = true)
            Toast.makeText(this, if (Plan.offen(store.stellen).any { it.tag <= Plan.heute() + p.vorwarnTage }) "Erinnerungen gesendet"
                else "Gerade ist nichts fällig – sobald etwas ansteht, kommt hier eine Benachrichtigung.", Toast.LENGTH_LONG).show()
        })

        // Vorlage
        content.addView(section("Ablauf-Vorlagen"))
        val wahl = card()
        wahl.addView(valueRow("Vorlage bearbeiten", store.ablauf(ablaufId).name) {
            auswahl("Welche Vorlage?", store.ablaeufe.map { it.name }) { ablaufId = store.ablaeufe[it].id; render() }
        })
        content.addView(wahl)
        content.addView(text("So sieht der Ablauf aus, den jede neue Stelle bekommt. Antippen zum Ändern. Bestehende Stellen ändern sich nicht – dort gibt es „Ablauf aus aktueller Vorlage übernehmen“.", 13f, Ui.MUTED).apply { setPadding(dp(4), 0, dp(4), dp(8)) })
        val v = card()
        vorlage.forEachIndexed { i, x ->
            if (i > 0) v.addView(divider())
            val row = vbox().apply { setPadding(0, dp(8), 0, dp(8)); setOnClickListener { vorlageMenue(x) } }
            row.addView(text("${i + 1}. ${x.name}", 15f))
            row.addView(text(Plan.regel(x, vorlage), 13f, Ui.ACCENT))
            v.addView(row)
        }
        content.addView(v)
        content.addView(button("+ Schritt zur Vorlage hinzufügen") {
            val x = Schritt(name = "", bezug = Bezug.ENDE)
            schrittEditor(x, neu = true)
        })
        content.addView(button("Vorlage auf Standard zurücksetzen") {
            frage("Vorlage zurücksetzen?", "„${store.ablauf(ablaufId).name}“ wird wieder der Standard-Ablauf. Bestehende Stellen bleiben unverändert.", "Zurücksetzen") {
                store.ablauf(ablaufId).schritte = Vorlage.standard(ablaufId).toMutableList(); store.save(); render()
            }
        })

        // Datensicherung
        content.addView(section("Datensicherung"))
        content.addView(text("Alles bleibt nur auf diesem Handy. Für einen Handywechsel oder zur Sicherheit eine Sicherungsdatei speichern.", 13f, Ui.MUTED).apply { setPadding(dp(4), 0, dp(4), dp(4)) })
        content.addView(button("Sicherung speichern") {
            startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("application/json").putExtra(Intent.EXTRA_TITLE, "hirewave-sicherung-${LocalDate.now()}.json"), 11)
        })
        content.addView(button("Sicherung einspielen") {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 12)
        })
        content.addView(text("HireWave ${Updater.currentName(this)}", 12f, Ui.MUTED).apply { setPadding(dp(4), dp(24), 0, dp(24)) })
    }

    private fun tageText(n: Int) = when (n) { 0 -> "nur am Tag selbst"; 1 -> "1 Tag vorher"; else -> "$n Tage vorher" }
    private fun minText(m: Int) = when { m >= 24 * 60 -> "1 Tag vorher"; m >= 60 -> "${m / 60} Std. vorher"; else -> "$m Min. vorher" }

    private fun vorlageMenue(x: Schritt) {
        val idx = vorlage.indexOf(x)
        val opt = mutableListOf<Pair<String, () -> Unit>>("Bearbeiten" to { schrittEditor(x, neu = false) })
        if (idx > 0) opt += "↑ Nach oben" to { vorlage.removeAt(idx); vorlage.add(idx - 1, x); store.save(); render() }
        if (idx < vorlage.size - 1) opt += "↓ Nach unten" to { vorlage.removeAt(idx); vorlage.add(idx + 1, x); store.save(); render() }
        opt += "Aus Vorlage entfernen" to {
            frage("Entfernen?", "„${x.name}“ aus der Vorlage entfernen?", "Entfernen") {
                vorlage.remove(x)
                // Schritte, die sich darauf bezogen, hängen jetzt ohne Datum – Hinweis geben
                val betroffen = vorlage.filter { it.bezug == Bezug.schritt(x.id) }
                store.save(); render()
                if (betroffen.isNotEmpty()) Toast.makeText(this, "Achtung: ${betroffen.joinToString { "„${it.name}“" }} bezog sich darauf – bitte neu einstellen.", Toast.LENGTH_LONG).show()
            }
        }
        auswahl(x.name, opt.map { it.first }) { opt[it].second() }
    }

    /** Ein Formular für Name, Hinweis und Fristregel */
    private fun schrittEditor(x: Schritt, neu: Boolean) {
        val box = vbox(20)
        fun label(s: String) = text(s, 13f, Ui.MUTED).apply { setPadding(0, dp(10), 0, 0) }
        val name = EditText(this).apply { setText(x.name); hint = "Was ist zu tun?"; inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES }
        val hinweis = EditText(this).apply { setText(x.hinweis); hint = "Hinweis (optional)"; inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES }
        val andere = vorlage.filter { it.id != x.id }
        val bezugWerte = listOf(Bezug.START, Bezug.ENDE, Bezug.BEGINN, Bezug.BEFRISTUNG) + andere.map { Bezug.schritt(it.id) } + Bezug.KEINER
        val bezugNamen = listOf("Veröffentlichung der Ausschreibung", "Ende der Bewerbungsfrist", "Dienstantritt / Ausbildungsbeginn", "Ende der Befristung") +
            andere.map { "Erledigung von „${it.name}“" } + "kein festes Datum"
        val spinner = Spinner(this).apply {
            adapter = ArrayAdapter(this@SettingsActivity, android.R.layout.simple_spinner_dropdown_item, bezugNamen)
            setSelection(bezugWerte.indexOf(x.bezug).coerceAtLeast(0))
        }
        val zahlFeld = { v: Int -> EditText(this).apply { setText(Math.abs(v).toString()); inputType = InputType.TYPE_CLASS_NUMBER } }
        val tage = zahlFeld(x.tage)
        val monate = zahlFeld(x.monate)
        val richtung = Spinner(this).apply {
            adapter = ArrayAdapter(this@SettingsActivity, android.R.layout.simple_spinner_dropdown_item, listOf("danach", "davor"))
            setSelection(if (x.tage < 0 || x.monate < 0) 1 else 0)
        }
        box.addView(label("Schritt")); box.addView(name)
        box.addView(label("Hinweis")); box.addView(hinweis)
        box.addView(label("Fällig bezogen auf")); box.addView(spinner)
        val zeile = hbox()
        zeile.addView(text("Tage ", 14f), LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        zeile.addView(tage, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        zeile.addView(text("  Monate ", 14f))
        zeile.addView(monate, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        box.addView(label("Abstand")); box.addView(zeile); box.addView(richtung)

        AlertDialog.Builder(this).setTitle(if (neu) "Neuer Schritt" else "Schritt bearbeiten")
            .setView(ScrollView(this).apply { addView(box) })
            .setPositiveButton("Speichern") { _, _ ->
                val n = name.text.toString().trim()
                if (n.isBlank()) { Toast.makeText(this, "Bitte einen Namen eingeben", Toast.LENGTH_SHORT).show(); return@setPositiveButton }
                val vz = if (richtung.selectedItemPosition == 1) -1 else 1
                x.name = n
                x.hinweis = hinweis.text.toString().trim()
                x.bezug = bezugWerte[spinner.selectedItemPosition]
                x.tage = vz * (tage.text.toString().toIntOrNull() ?: 0)
                x.monate = vz * (monate.text.toString().toIntOrNull() ?: 0)
                if (neu) vorlage.add(x)
                store.save(); render()
            }
            .setNegativeButton("Abbrechen", null).show()
    }

    @Deprecated("Activity-API")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val uri = data?.data ?: return
        if (resultCode != RESULT_OK) return
        try {
            if (requestCode == 11) {
                contentResolver.openOutputStream(uri, "wt")!!.use { it.write(store.toJson().toString(2).toByteArray()) }
                Toast.makeText(this, "Sicherung gespeichert", Toast.LENGTH_LONG).show()
            } else if (requestCode == 12) {
                val j = JSONObject(contentResolver.openInputStream(uri)!!.bufferedReader().readText())
                if (j.optString("app") != "stellenwerk") throw IllegalArgumentException("Das ist keine HireWave-Sicherung.")
                val anzahl = j.optJSONArray("stellen")?.length() ?: 0
                frage("Sicherung einspielen?", "Die Sicherung enthält $anzahl Stellen. Sie ersetzt alles, was jetzt in der App steht.", "Einspielen") {
                    store.ladeAus(j); store.save(); Reminders.alles(this); render()
                    Toast.makeText(this, "Sicherung eingespielt", Toast.LENGTH_LONG).show()
                }
            }
        } catch (e: Exception) {
            AlertDialog.Builder(this).setTitle("Hat nicht geklappt").setMessage(e.message ?: e.toString()).setPositiveButton("OK", null).show()
        }
    }
}
