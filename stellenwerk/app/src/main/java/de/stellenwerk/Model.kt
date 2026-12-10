package de.stellenwerk

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID

fun newId(): String = UUID.randomUUID().toString().substring(0, 8)

/** Worauf sich das Datum eines Schritts bezieht. */
object Bezug {
    const val KEINER = "KEINER"
    const val START = "START"          // Veröffentlichung der Ausschreibung
    const val ENDE = "ENDE"            // Ende der Bewerbungsfrist
    const val SCHRITT = "SCHRITT:"     // Erledigt-Datum eines anderen Schritts

    fun schritt(id: String) = SCHRITT + id
}

/** Ein Schritt im Ablauf. In der Vorlage bleiben manuell/erledigt leer. Datumswerte = Tage seit 1970 (epochDay). */
class Schritt(
    var id: String = newId(),
    var name: String = "",
    var hinweis: String = "",
    var bezug: String = Bezug.KEINER,
    var tage: Int = 0,
    var monate: Int = 0,
    var manuell: Long? = null,
    var erledigt: Long? = null,
    var notiz: String = "",
) {
    /** Kopie für eine neue Stelle (ohne Erledigt-Stand) */
    fun frisch() = Schritt(id, name, hinweis, bezug, tage, monate)

    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("name", name); put("hinweis", hinweis); put("bezug", bezug)
        put("tage", tage); put("monate", monate); put("notiz", notiz)
        manuell?.let { put("manuell", it) }
        erledigt?.let { put("erledigt", it) }
    }

    companion object {
        fun from(j: JSONObject) = Schritt(
            j.optString("id", newId()), j.optString("name"), j.optString("hinweis"),
            j.optString("bezug", Bezug.KEINER), j.optInt("tage"), j.optInt("monate"),
            if (j.has("manuell")) j.getLong("manuell") else null,
            if (j.has("erledigt")) j.getLong("erledigt") else null,
            j.optString("notiz"),
        )
    }
}

/** Vorstellungsgespräch oder sonstiger Termin mit Uhrzeit. zeit = Millisekunden. */
class Termin(
    var id: String = newId(),
    var titel: String = "Vorstellungsgespräch",
    var zeit: Long = 0,
    var ort: String = "",
    var notiz: String = "",
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("titel", titel); put("zeit", zeit); put("ort", ort); put("notiz", notiz)
    }

    companion object {
        fun from(j: JSONObject) = Termin(j.optString("id", newId()), j.optString("titel"), j.optLong("zeit"), j.optString("ort"), j.optString("notiz"))
    }
}

class Stelle(
    var id: String = newId(),
    var titel: String = "",
    var kennziffer: String = "",
    var ort: String = "",
    var art: String = "extern",
    var start: Long? = null,
    var ende: Long? = null,
    var notiz: String = "",
    var schritte: MutableList<Schritt> = mutableListOf(),
    var termine: MutableList<Termin> = mutableListOf(),
    var archiviert: Boolean = false,
    var angelegt: Long = System.currentTimeMillis(),
) {
    fun schritt(id: String) = schritte.firstOrNull { it.id == id }
    fun erledigtAnzahl() = schritte.count { it.erledigt != null }
    fun untertitel(): String = listOf(kennziffer, ort).filter { it.isNotBlank() }.joinToString(" · ")

    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("titel", titel); put("kennziffer", kennziffer); put("ort", ort); put("art", art)
        start?.let { put("start", it) }
        ende?.let { put("ende", it) }
        put("notiz", notiz); put("archiviert", archiviert); put("angelegt", angelegt)
        put("schritte", JSONArray().apply { schritte.forEach { put(it.toJson()) } })
        put("termine", JSONArray().apply { termine.forEach { put(it.toJson()) } })
    }

    companion object {
        fun from(j: JSONObject) = Stelle(
            j.optString("id", newId()), j.optString("titel"), j.optString("kennziffer"), j.optString("ort"),
            j.optString("art", "extern"),
            if (j.has("start")) j.getLong("start") else null,
            if (j.has("ende")) j.getLong("ende") else null,
            j.optString("notiz"),
            j.optJSONArray("schritte").objs().map { Schritt.from(it) }.toMutableList(),
            j.optJSONArray("termine").objs().map { Termin.from(it) }.toMutableList(),
            j.optBoolean("archiviert"), j.optLong("angelegt", System.currentTimeMillis()),
        )
    }
}

fun JSONArray?.objs(): List<JSONObject> = if (this == null) emptyList() else (0 until length()).map { getJSONObject(it) }

/** Fristen ausrechnen – ohne Android, damit es sich testen lässt. */
object Plan {
    fun heute(): Long = LocalDate.now().toEpochDay()

    /** Fälligkeitstag eines Schritts oder null, wenn das Bezugsdatum noch fehlt. */
    fun faellig(s: Stelle, x: Schritt): Long? {
        x.manuell?.let { return it }
        val basis: Long = when {
            x.bezug == Bezug.START -> s.start
            x.bezug == Bezug.ENDE -> s.ende
            x.bezug.startsWith(Bezug.SCHRITT) -> s.schritt(x.bezug.removePrefix(Bezug.SCHRITT))?.erledigt
            else -> null
        } ?: return null
        return LocalDate.ofEpochDay(basis).plusMonths(x.monate.toLong()).plusDays(x.tage.toLong()).toEpochDay()
    }

    class Eintrag(val stelle: Stelle, val schritt: Schritt, val tag: Long)

    /** Alle offenen Schritte mit Datum aus nicht archivierten Stellen, nach Datum sortiert. */
    fun offen(stellen: List<Stelle>): List<Eintrag> =
        stellen.filter { !it.archiviert }.flatMap { s ->
            s.schritte.filter { it.erledigt == null }.mapNotNull { x -> faellig(s, x)?.let { Eintrag(s, x, it) } }
        }.sortedBy { it.tag }

    /** Nächster offener Schritt einer Stelle (mit Datum zuerst, sonst der erste offene). */
    fun naechster(s: Stelle): Pair<Schritt, Long?>? {
        val mitDatum = s.schritte.filter { it.erledigt == null }.mapNotNull { x -> faellig(s, x)?.let { x to it } }.minByOrNull { it.second }
        if (mitDatum != null) return mitDatum.first to mitDatum.second
        return s.schritte.firstOrNull { it.erledigt == null }?.let { it to null }
    }

    /** Beschreibung der Regel, z. B. „3 Tage nach Ende der Bewerbungsfrist“. */
    fun regel(x: Schritt, alle: List<Schritt>): String {
        val ziel = when {
            x.bezug == Bezug.START -> "Veröffentlichung"
            x.bezug == Bezug.ENDE -> "Ende der Bewerbungsfrist"
            x.bezug.startsWith(Bezug.SCHRITT) ->
                "„" + (alle.firstOrNull { it.id == x.bezug.removePrefix(Bezug.SCHRITT) }?.name ?: "gelöschter Schritt") + "“"
            else -> return "ohne festes Datum"
        }
        val teile = mutableListOf<String>()
        val m = Math.abs(x.monate); val t = Math.abs(x.tage)
        if (m != 0) teile += "$m ${if (m == 1) "Monat" else "Monate"}"
        if (t != 0) teile += "$t ${if (t == 1) "Tag" else "Tage"}"
        if (teile.isEmpty()) return "am selben Tag wie $ziel"
        val richtung = if (x.monate < 0 || x.tage < 0) "vor" else "nach"
        return teile.joinToString(" und ") + " $richtung $ziel"
    }

    private val fmtKurz = DateTimeFormatter.ofPattern("EE dd.MM.", Locale.GERMANY)
    private val fmtLang = DateTimeFormatter.ofPattern("EE dd.MM.yyyy", Locale.GERMANY)

    fun datum(tag: Long, mitJahr: Boolean = false): String =
        LocalDate.ofEpochDay(tag).format(if (mitJahr) fmtLang else fmtKurz)

    /** „heute“, „morgen“, „in 5 Tagen“, „seit 2 Tagen überfällig“ */
    fun abstand(tag: Long, heute: Long = heute()): String {
        val d = tag - heute
        return when {
            d == 0L -> "heute"
            d == 1L -> "morgen"
            d == -1L -> "seit gestern überfällig"
            d < 0 -> "seit ${-d} Tagen überfällig"
            else -> "in $d Tagen"
        }
    }

    fun istWochenende(tag: Long) = LocalDate.ofEpochDay(tag).dayOfWeek.let { it == DayOfWeek.SATURDAY || it == DayOfWeek.SUNDAY }
}

/** Standard-Ablauf eines Stellenbesetzungsverfahrens im öffentlichen Dienst (Schleswig-Holstein). Frei änderbar. */
object Vorlage {
    fun standard(): List<Schritt> = listOf(
        Schritt("freigabe", "Stelle freigegeben & Ausschreibungstext abgestimmt",
            "Stellenfreigabe, Anforderungsprofil mit der Fachabteilung, Text mit Kennziffer und Bewerbungsfrist.",
            Bezug.START, -7),
        Schritt("gremien_info", "Personalrat, Gleichstellung & SBV über Ausschreibung informiert",
            "Personalrat, Gleichstellungsbeauftragte und Schwerbehindertenvertretung vor der Veröffentlichung beteiligen.",
            Bezug.START, -3),
        Schritt("agentur", "Stelle der Agentur für Arbeit gemeldet",
            "Öffentliche Arbeitgeber melden freie Stellen frühzeitig der Agentur für Arbeit (§ 165 SGB IX).",
            Bezug.START, 0),
        Schritt("veroeffentlicht", "Ausschreibung veröffentlicht",
            "Intern und/oder extern (Homepage, Stellenportal, interessierte Kreise).",
            Bezug.START, 0),
        Schritt("fristende", "Bewerbungsfrist abgelaufen – Eingang abgeschlossen",
            "Eingangsliste vervollständigen, Eingangsbestätigungen verschickt?",
            Bezug.ENDE, 0),
        Schritt("sbv_bew", "SBV über schwerbehinderte Bewerber unterrichtet",
            "Die Schwerbehindertenvertretung unmittelbar nach Eingang von Bewerbungen schwerbehinderter oder gleichgestellter Menschen unterrichten.",
            Bezug.ENDE, 1),
        Schritt("sichtung", "Bewerbungen gesichtet & Vorauswahl getroffen",
            "Muss-Kriterien prüfen, Übersicht/Synopse erstellen.",
            Bezug.ENDE, 10),
        Schritt("einladungsliste", "Einladungsliste mit Gremien abgestimmt",
            "Mit Personalrat, Gleichstellungsbeauftragter und SBV abstimmen. Schwerbehinderte Bewerber grundsätzlich einladen, außer die fachliche Eignung fehlt offensichtlich.",
            Bezug.ENDE, 14),
        Schritt("einladungen", "Einladungen zu Vorstellungsgesprächen verschickt",
            "Mit ausreichend Vorlauf (mind. 1 Woche). Kommission und Gremien über Termine informieren.",
            Bezug.ENDE, 16),
        Schritt("gespraeche", "Vorstellungsgespräche geführt",
            "Termine unten unter „Gespräche & Termine“ eintragen – dann kommt eine Erinnerung vorher.",
            Bezug.ENDE, 28),
        Schritt("vermerk", "Auswahlvermerk geschrieben",
            "Auswahlentscheidung nachvollziehbar dokumentieren (Bestenauslese, Art. 33 Abs. 2 GG).",
            Bezug.SCHRITT + "gespraeche", 3),
        Schritt("personalrat", "Zustimmung des Personalrats beantragt",
            "Mitbestimmung bei der Einstellung. Frist des Personalrats im Blick behalten.",
            Bezug.SCHRITT + "vermerk", 2),
        Schritt("zusage", "Zusage erteilt",
            "Erst nach Zustimmung des Personalrats. Ggf. Konkurrentenmitteilung an die Mitbewerber (bei Beamten 2 Wochen Wartefrist).",
            Bezug.SCHRITT + "personalrat", 14),
        Schritt("absagen", "Absagen verschickt",
            "Erledigt-Datum = Versanddatum der Absagen. Daraus berechnet die App die AGG-Frist und den Löschtermin.",
            Bezug.SCHRITT + "zusage", 3),
        Schritt("vertrag", "Arbeitsvertrag / Einstellung vorbereitet",
            "Unterlagen anfordern, Vertrag, Eintrittsdatum, Arbeitsplatz.",
            Bezug.SCHRITT + "zusage", 14),
        Schritt("agg", "AGG-Frist abgelaufen (2 Monate nach Absage)",
            "Bis hierhin können abgelehnte Bewerber Ansprüche nach § 15 Abs. 4 AGG geltend machen – Unterlagen bis dahin aufheben.",
            Bezug.SCHRITT + "absagen", 0, 2),
        Schritt("loeschen", "Bewerbungsunterlagen gelöscht / zurückgeschickt",
            "Etwa 6 Monate nach der Absage (Datenschutz). Ausnahme: Einwilligung für Bewerberpool.",
            Bezug.SCHRITT + "absagen", 0, 6),
    )
}

/** Speichert alles als JSON-Datei im App-Ordner. */
class Store private constructor(private val file: File) {
    var stellen: MutableList<Stelle> = mutableListOf()
    var vorlage: MutableList<Schritt> = mutableListOf()

    fun stelle(id: String?) = stellen.firstOrNull { it.id == id }

    fun toJson(): JSONObject = JSONObject().apply {
        put("app", "stellenwerk"); put("format", 1)
        put("stellen", JSONArray().apply { stellen.forEach { put(it.toJson()) } })
        put("vorlage", JSONArray().apply { vorlage.forEach { put(it.toJson()) } })
    }

    fun ladeAus(j: JSONObject) {
        stellen = j.optJSONArray("stellen").objs().map { Stelle.from(it) }.toMutableList()
        vorlage = if (j.has("vorlage")) j.optJSONArray("vorlage").objs().map { Schritt.from(it) }.toMutableList()
        else Vorlage.standard().toMutableList()
    }

    fun save() {
        val tmp = File(file.parentFile, file.name + ".tmp")
        tmp.writeText(toJson().toString())
        tmp.renameTo(file)
    }

    fun neueStelle(titel: String): Stelle {
        val s = Stelle(titel = titel, schritte = vorlage.map { it.frisch() }.toMutableList())
        stellen.add(0, s)
        save()
        return s
    }

    companion object {
        @Volatile private var inst: Store? = null

        fun get(ctx: Context): Store = inst ?: synchronized(this) {
            inst ?: Store(File(ctx.applicationContext.filesDir, "daten.json")).also { st ->
                if (st.file.exists()) {
                    try { st.ladeAus(JSONObject(st.file.readText())) } catch (_: Exception) { st.vorlage = Vorlage.standard().toMutableList() }
                } else st.vorlage = Vorlage.standard().toMutableList()
                inst = st
            }
        }
    }
}
