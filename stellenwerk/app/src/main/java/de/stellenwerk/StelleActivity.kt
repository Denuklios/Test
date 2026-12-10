package de.stellenwerk

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import de.stellenwerk.Ui.auswahl
import de.stellenwerk.Ui.button
import de.stellenwerk.Ui.card
import de.stellenwerk.Ui.datum
import de.stellenwerk.Ui.divider
import de.stellenwerk.Ui.dp
import de.stellenwerk.Ui.eingabe
import de.stellenwerk.Ui.frage
import de.stellenwerk.Ui.haken
import de.stellenwerk.Ui.hbox
import de.stellenwerk.Ui.section
import de.stellenwerk.Ui.text
import de.stellenwerk.Ui.uhrzeit
import de.stellenwerk.Ui.valueRow
import de.stellenwerk.Ui.vbox
import java.text.SimpleDateFormat
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Date
import java.util.Locale

class StelleActivity : Activity() {
    private lateinit var content: LinearLayout
    private lateinit var s: Stelle
    private val store get() = Store.get(this)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val st = Store.get(this).stelle(intent.getStringExtra("id"))
        if (st == null) { finish(); return }
        s = st
        val scroll = ScrollView(this).apply { setBackgroundColor(Ui.BG); isFillViewport = true }
        content = vbox(16)
        scroll.addView(content)
        setContentView(scroll)
    }

    override fun onResume() {
        super.onResume()
        if (::s.isInitialized) render()
    }

    private fun speichern() {
        store.save()
        Reminders.termine(this)
        render()
    }

    private fun render() {
        val heute = Plan.heute()
        content.removeAllViews()

        val head = hbox().apply { setPadding(0, dp(4), 0, dp(8)) }
        head.addView(text("←", 26f, Ui.MUTED).apply { setPadding(dp(4), 0, dp(16), 0); setOnClickListener { finish() } })
        head.addView(text(s.titel.ifBlank { "(ohne Titel)" }, 22f, Ui.TEXT, bold = true),
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        content.addView(head)
        if (s.archiviert) content.addView(text("Abgeschlossen / archiviert – keine Erinnerungen mehr.", 14f, Ui.GOLD).apply { setPadding(dp(4), 0, 0, dp(8)) })

        // Angaben
        content.addView(section("Angaben zur Stelle"))
        val a = card()
        a.addView(valueRow("Bezeichnung", s.titel.ifBlank { "—" }) { eingabe("Bezeichnung", s.titel) { s.titel = it; speichern() } })
        a.addView(divider())
        a.addView(valueRow("Kennziffer", s.kennziffer.ifBlank { "—" }) { eingabe("Kennziffer", s.kennziffer) { s.kennziffer = it; speichern() } })
        a.addView(divider())
        a.addView(valueRow("Dienstort / Bereich", s.ort.ifBlank { "—" }) {
            eingabe("Dienstort / Bereich", s.ort, hint = "z. B. Husum, Geschäftsbereich 4") { s.ort = it; speichern() }
        })
        a.addView(divider())
        a.addView(valueRow("Ausschreibung", s.art) {
            val opt = listOf("intern", "extern", "intern & extern")
            auswahl("Ausschreibung", opt) { s.art = opt[it]; speichern() }
        })
        a.addView(divider())
        a.addView(valueRow("Veröffentlicht am", s.start?.let { Plan.datum(it, true) } ?: "eintragen", if (s.start == null) Ui.GOLD else Ui.ACCENT) {
            datum(s.start) { s.start = it; speichern() }
        })
        a.addView(divider())
        a.addView(valueRow("Bewerbungsfrist bis", s.ende?.let { Plan.datum(it, true) } ?: "eintragen", if (s.ende == null) Ui.GOLD else Ui.ACCENT) {
            datum(s.ende ?: s.start?.plus(21)) { s.ende = it; speichern() }
        })
        a.addView(divider())
        a.addView(valueRow("Notizen", s.notiz.ifBlank { "—" }) { eingabe("Notizen", s.notiz, mehrzeilig = true) { s.notiz = it; speichern() } })
        content.addView(a)
        if (s.start == null || s.ende == null)
            content.addView(text("Tipp: Mit Veröffentlichungsdatum und Bewerbungsfrist rechnet die App alle Termine im Ablauf selbst aus.", 13f, Ui.MUTED).apply { setPadding(dp(4), 0, dp(4), dp(4)) })

        // Ablauf
        content.addView(section("Ablauf · ${s.erledigtAnzahl()} von ${s.schritte.size} erledigt"))
        val c = card()
        s.schritte.forEachIndexed { i, x ->
            if (i > 0) c.addView(divider())
            c.addView(schrittZeile(x, heute))
        }
        content.addView(c)
        content.addView(button("+ Schritt hinzufügen") {
            eingabe("Neuer Schritt", "") { name ->
                if (name.isBlank()) return@eingabe
                val x = Schritt(name = name)
                s.schritte.add(x); store.save()
                datum(null) { x.manuell = it; speichern() }
                render()
            }
        })

        // Gespräche
        content.addView(section("Gespräche & Termine"))
        val g = card()
        val f = SimpleDateFormat("EE dd.MM.yyyy · HH:mm", Locale.GERMANY)
        if (s.termine.isEmpty()) g.addView(text("Noch keine Termine. Vor jedem Termin kommt eine Erinnerung.", 14f, Ui.MUTED))
        s.termine.sortedBy { it.zeit }.forEachIndexed { i, t ->
            if (i > 0) g.addView(divider())
            val vorbei = t.zeit < System.currentTimeMillis()
            val row = vbox().apply { setPadding(0, dp(8), 0, dp(8)); setOnClickListener { terminMenue(t) } }
            row.addView(text(f.format(Date(t.zeit)) + " Uhr", 14f, if (vorbei) Ui.MUTED else Ui.GOLD, bold = true))
            row.addView(text(t.titel + (if (t.ort.isNotBlank()) " · ${t.ort}" else ""), 16f, if (vorbei) Ui.MUTED else Ui.TEXT))
            if (t.notiz.isNotBlank()) row.addView(text(t.notiz, 13f, Ui.MUTED))
            g.addView(row)
        }
        content.addView(g)
        content.addView(button("+ Gespräch / Termin eintragen") { neuerTermin() })

        // Verwalten
        content.addView(section("Verwalten"))
        content.addView(button("Ablauf aus aktueller Vorlage übernehmen") {
            frage("Ablauf erneuern?", "Die Schritte werden aus der Vorlage (Einstellungen) neu übernommen. Bereits Erledigtes, eigene Daten und Notizen bleiben bei gleichen Schritten erhalten; eigene Zusatzschritte bleiben am Ende stehen.", "Übernehmen") {
                val alt = s.schritte.associateBy { it.id }
                val neu = store.vorlage.map { v ->
                    v.frisch().also { n -> alt[v.id]?.let { o -> n.erledigt = o.erledigt; n.manuell = o.manuell; n.notiz = o.notiz } }
                }.toMutableList()
                val vorlageIds = store.vorlage.map { it.id }.toSet()
                neu += s.schritte.filter { it.id !in vorlageIds }
                s.schritte = neu
                speichern()
            }
        })
        content.addView(button(if (s.archiviert) "Wieder aktiv machen" else "Verfahren abschließen (archivieren)") {
            s.archiviert = !s.archiviert; speichern()
            if (s.archiviert) Toast.makeText(this, "Archiviert – unter „Abgeschlossene Stellen“ zu finden.", Toast.LENGTH_LONG).show()
        })
        content.addView(button("Stelle löschen") {
            frage("Stelle löschen?", "„${s.titel}“ wird mit allen Schritten und Terminen gelöscht.", "Löschen") {
                store.stellen.remove(s); store.save(); Reminders.termine(this); finish()
            }
        }.apply { setTextColor(Ui.WARN) })
        content.addView(android.view.View(this), LinearLayout.LayoutParams(1, dp(32)))
    }

    private fun schrittZeile(x: Schritt, heute: Long) = hbox().apply {
        setPadding(0, dp(10), 0, dp(10))
        val tag = Plan.faellig(s, x)
        val farbe = when {
            x.erledigt != null -> Ui.OK
            tag == null -> Ui.MUTED
            tag < heute -> Ui.WARN
            tag == heute -> Ui.GOLD
            tag <= heute + Prefs(this@StelleActivity).vorwarnTage -> Ui.ACCENT
            else -> Ui.MUTED
        }
        addView(haken(x.erledigt != null, farbe) {
            x.erledigt = if (x.erledigt == null) heute else null
            if (x.erledigt != null) Notif.weg(this@StelleActivity, Notif.idFuer(s.id, x.id))
            speichern()
        })
        val col = vbox()
        col.addView(text(x.name, 16f, if (x.erledigt != null) Ui.MUTED else Ui.TEXT))
        val zeile = when {
            x.erledigt != null -> "erledigt am ${Plan.datum(x.erledigt!!)}"
            tag != null -> "${Plan.datum(tag)} · ${Plan.abstand(tag, heute)}" + (if (Plan.istWochenende(tag)) " · Wochenende!" else "")
            x.bezug.startsWith(Bezug.SCHRITT) -> "Datum kommt, sobald „${s.schritt(x.bezug.removePrefix(Bezug.SCHRITT))?.name ?: "?"}“ erledigt ist"
            x.bezug == Bezug.START -> "Datum kommt mit dem Veröffentlichungsdatum"
            x.bezug == Bezug.ENDE -> "Datum kommt mit der Bewerbungsfrist"
            else -> "ohne Datum"
        }
        col.addView(text(zeile, 13f, farbe, bold = x.erledigt == null && tag != null))
        if (x.notiz.isNotBlank()) col.addView(text("📝 " + x.notiz, 13f, Ui.MUTED))
        addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        setOnClickListener { schrittMenue(x) }
    }

    private fun schrittMenue(x: Schritt) {
        val heute = Plan.heute()
        val tag = Plan.faellig(s, x)
        val idx = s.schritte.indexOf(x)
        val opt = mutableListOf<Pair<String, () -> Unit>>()
        if (x.erledigt == null) {
            opt += "✓ Heute erledigt" to { x.erledigt = heute; Notif.weg(this, Notif.idFuer(s.id, x.id)); speichern() }
            opt += "✓ Erledigt an anderem Tag …" to { datum(heute) { x.erledigt = it; Notif.weg(this, Notif.idFuer(s.id, x.id)); speichern() } }
        } else {
            opt += "Erledigt-Datum ändern (${Plan.datum(x.erledigt!!)})" to { datum(x.erledigt) { x.erledigt = it; speichern() } }
            opt += "Doch nicht erledigt" to { x.erledigt = null; speichern() }
        }
        opt += "Fälligkeit festlegen" + (tag?.let { " (jetzt ${Plan.datum(it)})" } ?: "") to { datum(tag ?: heute) { x.manuell = it; speichern() } }
        if (x.manuell != null) opt += "Fälligkeit wieder automatisch (${Plan.regel(x, s.schritte)})" to { x.manuell = null; speichern() }
        opt += (if (x.notiz.isBlank()) "Notiz hinzufügen" else "Notiz bearbeiten") to { eingabe("Notiz", x.notiz, mehrzeilig = true) { x.notiz = it; speichern() } }
        opt += "Umbenennen" to { eingabe("Schritt umbenennen", x.name) { if (it.isNotBlank()) { x.name = it; speichern() } } }
        if (idx > 0) opt += "↑ Nach oben" to { s.schritte.removeAt(idx); s.schritte.add(idx - 1, x); speichern() }
        if (idx < s.schritte.size - 1) opt += "↓ Nach unten" to { s.schritte.removeAt(idx); s.schritte.add(idx + 1, x); speichern() }
        opt += "Schritt entfernen" to {
            frage("Schritt entfernen?", "„${x.name}“ nur bei dieser Stelle entfernen?", "Entfernen") {
                s.schritte.remove(x); Notif.weg(this, Notif.idFuer(s.id, x.id)); speichern()
            }
        }
        val msg = buildString {
            if (x.hinweis.isNotBlank()) append(x.hinweis).append("\n\n")
            append("Regel: ").append(if (x.manuell != null) "von Hand festgelegt" else Plan.regel(x, s.schritte))
        }
        val titel = text(x.name, 18f, Ui.TEXT, bold = true).apply { setPadding(dp(24), dp(20), dp(24), dp(4)) }
        val box = vbox().apply {
            addView(titel)
            addView(text(msg, 14f, Ui.MUTED).apply { setPadding(dp(24), dp(4), dp(24), dp(8)) })
        }
        AlertDialog.Builder(this).setCustomTitle(box)
            .setItems(opt.map { it.first }.toTypedArray()) { _, i -> opt[i].second() }
            .setNegativeButton("Schließen", null).show()
    }

    private fun neuerTermin(vorlage: Termin? = null) {
        val t = vorlage ?: Termin()
        val startTag = if (t.zeit > 0) LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(t.zeit), ZoneId.systemDefault()).toLocalDate().toEpochDay()
            else Plan.faellig(s, s.schritt("gespraeche") ?: Schritt())?.takeIf { it >= Plan.heute() } ?: Plan.heute()
        val startMin = if (t.zeit > 0) LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(t.zeit), ZoneId.systemDefault()).let { it.hour * 60 + it.minute } else 9 * 60
        datum(startTag) { tag ->
            uhrzeit(startMin) { min ->
                t.zeit = LocalDate.ofEpochDay(tag).atStartOfDay().plusMinutes(min.toLong()).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
                if (vorlage == null) {
                    eingabe("Was für ein Termin?", t.titel, hint = "z. B. Gespräch Frau M., Kommission") { titel ->
                        t.titel = titel.ifBlank { "Vorstellungsgespräch" }
                        eingabe("Ort (optional)", t.ort, hint = "z. B. Raum 2.14") { ort ->
                            t.ort = ort; s.termine.add(t); speichern()
                        }
                    }
                } else {
                    if (t !in s.termine) s.termine.add(t)
                    speichern()
                }
            }
        }
    }

    private fun terminMenue(t: Termin) {
        val opt = listOf<Pair<String, () -> Unit>>(
            "Datum & Uhrzeit ändern" to { neuerTermin(t) },
            "Bezeichnung ändern" to { eingabe("Bezeichnung", t.titel) { t.titel = it.ifBlank { t.titel }; speichern() } },
            "Ort ändern" to { eingabe("Ort", t.ort) { t.ort = it; speichern() } },
            "Notiz" to { eingabe("Notiz", t.notiz, mehrzeilig = true) { t.notiz = it; speichern() } },
            "Noch einen Termin direkt danach" to {
                neuerTermin(Termin(titel = t.titel, zeit = t.zeit + 60 * 60_000L, ort = t.ort))
            },
            "Termin löschen" to { s.termine.remove(t); speichern() },
        )
        auswahl(t.titel, opt.map { it.first }) { opt[it].second() }
    }
}
