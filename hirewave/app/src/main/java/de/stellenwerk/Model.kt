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
    const val START = "START"            // Veröffentlichung der Ausschreibung
    const val ENDE = "ENDE"              // Ende der Bewerbungsfrist
    const val BEGINN = "BEGINN"          // Dienstantritt / Ausbildungsbeginn
    const val BEFRISTUNG = "BEFRISTUNG"  // Ende eines befristeten Vertrags
    const val SCHRITT = "SCHRITT:"       // Erledigt-Datum eines anderen Schritts

    fun schritt(id: String) = SCHRITT + id

    fun name(b: String) = when (b) {
        START -> "Veröffentlichung"
        ENDE -> "Ende der Bewerbungsfrist"
        BEGINN -> "Dienstantritt / Beginn"
        BEFRISTUNG -> "Ende der Befristung"
        else -> "kein festes Datum"
    }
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
    var entfaellt: Boolean = false,
) {
    val fertig get() = erledigt != null || entfaellt

    /** Kopie für eine neue Stelle (ohne Erledigt-Stand) */
    fun frisch() = Schritt(id, name, hinweis, bezug, tage, monate)

    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("name", name); put("hinweis", hinweis); put("bezug", bezug)
        put("tage", tage); put("monate", monate); put("notiz", notiz)
        manuell?.let { put("manuell", it) }
        erledigt?.let { put("erledigt", it) }
        if (entfaellt) put("entfaellt", true)
    }

    companion object {
        fun from(j: JSONObject) = Schritt(
            j.optString("id", newId()), j.optString("name"), j.optString("hinweis"),
            j.optString("bezug", Bezug.KEINER), j.optInt("tage"), j.optInt("monate"),
            if (j.has("manuell")) j.getLong("manuell") else null,
            if (j.has("erledigt")) j.getLong("erledigt") else null,
            j.optString("notiz"), j.optBoolean("entfaellt"),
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

/** Eine benannte Ablauf-Vorlage, z. B. „Stelle“ oder „Ausbildung“. */
class Ablauf(var id: String, var name: String, var schritte: MutableList<Schritt>) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("name", name)
        put("schritte", JSONArray().apply { schritte.forEach { put(it.toJson()) } })
    }

    companion object {
        fun from(j: JSONObject) = Ablauf(j.optString("id", newId()), j.optString("name"),
            j.optJSONArray("schritte").objs().map { Schritt.from(it) }.toMutableList())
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
    var entgelt: String = "",
    var beginn: Long? = null,
    var befristetBis: Long? = null,
    var ablauf: String = "stelle",
    var bewerbungen: Int = 0,
    var schwerbehindert: Int = 0,
) {
    fun schritt(id: String) = schritte.firstOrNull { it.id == id }
    fun erledigtAnzahl() = schritte.count { it.fertig }
    fun untertitel(): String = listOf(kennziffer, ort, entgelt).filter { it.isNotBlank() }.joinToString(" · ")

    /** Welche Angaben fehlen noch, damit die App alle Fristen rechnen kann? */
    fun fehlt(): List<String> = buildList {
        if (start == null) add("Veröffentlichungsdatum")
        if (ende == null) add("Bewerbungsfrist")
        if (beginn == null && schritt("zusage")?.erledigt != null) add("Eintrittsdatum")
    }

    fun toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("titel", titel); put("kennziffer", kennziffer); put("ort", ort); put("art", art)
        start?.let { put("start", it) }
        ende?.let { put("ende", it) }
        beginn?.let { put("beginn", it) }
        befristetBis?.let { put("befristetBis", it) }
        put("notiz", notiz); put("archiviert", archiviert); put("angelegt", angelegt)
        put("entgelt", entgelt); put("ablauf", ablauf); put("bewerbungen", bewerbungen); put("schwerbehindert", schwerbehindert)
        put("schritte", JSONArray().apply { schritte.forEach { put(it.toJson()) } })
        put("termine", JSONArray().apply { termine.forEach { put(it.toJson()) } })
    }

    companion object {
        private fun JSONObject.day(k: String) = if (has(k)) getLong(k) else null

        fun from(j: JSONObject) = Stelle(
            j.optString("id", newId()), j.optString("titel"), j.optString("kennziffer"), j.optString("ort"),
            j.optString("art", "extern"), j.day("start"), j.day("ende"), j.optString("notiz"),
            j.optJSONArray("schritte").objs().map { Schritt.from(it) }.toMutableList(),
            j.optJSONArray("termine").objs().map { Termin.from(it) }.toMutableList(),
            j.optBoolean("archiviert"), j.optLong("angelegt", System.currentTimeMillis()),
            j.optString("entgelt"), j.day("beginn"), j.day("befristetBis"), j.optString("ablauf", "stelle"),
            j.optInt("bewerbungen"), j.optInt("schwerbehindert"),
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
            x.bezug == Bezug.BEGINN -> s.beginn
            x.bezug == Bezug.BEFRISTUNG -> s.befristetBis
            x.bezug.startsWith(Bezug.SCHRITT) -> s.schritt(x.bezug.removePrefix(Bezug.SCHRITT))?.erledigt
            else -> null
        } ?: return null
        return LocalDate.ofEpochDay(basis).plusMonths(x.monate.toLong()).plusDays(x.tage.toLong()).toEpochDay()
    }

    class Eintrag(val stelle: Stelle, val schritt: Schritt, val tag: Long)

    /** Alle offenen Schritte mit Datum aus nicht archivierten Stellen, nach Datum sortiert. */
    fun offen(stellen: List<Stelle>): List<Eintrag> =
        stellen.filter { !it.archiviert }.flatMap { s ->
            s.schritte.filter { !it.fertig }.mapNotNull { x -> faellig(s, x)?.let { Eintrag(s, x, it) } }
        }.sortedBy { it.tag }

    /** Nächster offener Schritt einer Stelle (mit Datum zuerst, sonst der erste offene). */
    fun naechster(s: Stelle): Pair<Schritt, Long?>? {
        val mitDatum = s.schritte.filter { !it.fertig }.mapNotNull { x -> faellig(s, x)?.let { x to it } }.minByOrNull { it.second }
        if (mitDatum != null) return mitDatum.first to mitDatum.second
        return s.schritte.firstOrNull { !it.fertig && it.bezug != Bezug.BEFRISTUNG }?.let { it to null }
    }

    /** Dauer von der Veröffentlichung bis zur Zusage in Tagen (wie „Time to hire“ in großen Systemen). */
    fun verfahrensdauer(s: Stelle): Long? {
        val a = s.start ?: return null
        val z = s.schritt("zusage")?.erledigt ?: return null
        return z - a
    }

    /** Beschreibung der Regel, z. B. „3 Tage nach Ende der Bewerbungsfrist“. */
    fun regel(x: Schritt, alle: List<Schritt>): String {
        val ziel = when {
            x.bezug.startsWith(Bezug.SCHRITT) ->
                "„" + (alle.firstOrNull { it.id == x.bezug.removePrefix(Bezug.SCHRITT) }?.name ?: "gelöschter Schritt") + "“"
            x.bezug == Bezug.KEINER -> return "ohne festes Datum"
            else -> Bezug.name(x.bezug)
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
    fun istMontag(tag: Long) = LocalDate.ofEpochDay(tag).dayOfWeek == DayOfWeek.MONDAY
}

/** Standard-Abläufe im öffentlichen Dienst (Schleswig-Holstein). Frei änderbar. */
object Vorlage {
    private fun s(id: String, name: String, hinweis: String, bezug: String, tage: Int = 0, monate: Int = 0) =
        Schritt(id, name, hinweis, bezug, tage, monate)

    private fun nach(id: String) = Bezug.SCHRITT + id

    fun stelle(): List<Schritt> = listOf(
        s("freigabe", "Stelle freigegeben & Ausschreibungstext abgestimmt",
            "Stellenfreigabe, Anforderungsprofil mit der Fachabteilung, Text mit Kennziffer und Bewerbungsfrist.", Bezug.START, -7),
        s("gremien_info", "Personalrat, Gleichstellung & SBV über Ausschreibung informiert",
            "Personalrat, Gleichstellungsbeauftragte und Schwerbehindertenvertretung vor der Veröffentlichung beteiligen.", Bezug.START, -3),
        s("agentur", "Stelle der Agentur für Arbeit gemeldet",
            "Öffentliche Arbeitgeber melden freie Stellen frühzeitig der Agentur für Arbeit (§ 165 SGB IX).", Bezug.START),
        s("veroeffentlicht", "Ausschreibung veröffentlicht",
            "Intern und/oder extern (Interamt, Landesportal, interessierte Kreise).", Bezug.START),
        s("fristende", "Bewerbungsfrist abgelaufen – Eingang abgeschlossen",
            "Eingangsliste vervollständigen, Eingangsbestätigungen verschickt? Anzahl Bewerbungen oben eintragen.", Bezug.ENDE),
        s("sbv_bew", "SBV über schwerbehinderte Bewerber unterrichtet",
            "Die Schwerbehindertenvertretung unmittelbar nach Eingang von Bewerbungen schwerbehinderter oder gleichgestellter Menschen unterrichten.", Bezug.ENDE, 1),
        s("sichtung", "Bewerbungen gesichtet & Vorauswahl getroffen", "Muss-Kriterien prüfen, Übersicht/Synopse erstellen.", Bezug.ENDE, 10),
        s("einladungsliste", "Einladungsliste mit Gremien abgestimmt",
            "Mit Personalrat, Gleichstellungsbeauftragter und SBV abstimmen. Schwerbehinderte Bewerber grundsätzlich einladen, außer die fachliche Eignung fehlt offensichtlich.", Bezug.ENDE, 14),
        s("einladungen", "Einladungen zu Vorstellungsgesprächen verschickt",
            "Mit ausreichend Vorlauf (mind. 1 Woche). Kommission und Gremien über Termine informieren.", Bezug.ENDE, 16),
        s("gespraeche", "Vorstellungsgespräche geführt",
            "Termine unten unter „Gespräche & Termine“ eintragen – dann kommt eine Erinnerung vorher.", Bezug.ENDE, 28),
        s("vermerk", "Auswahlvermerk geschrieben",
            "Auswahlentscheidung nachvollziehbar dokumentieren (Bestenauslese, Art. 33 Abs. 2 GG).", nach("gespraeche"), 3),
        s("personalrat", "Zustimmung des Personalrats beantragt", "Mitbestimmung bei der Einstellung. Frist des Personalrats im Blick behalten.", nach("vermerk"), 2),
        s("zusage", "Zusage erteilt",
            "Erst nach Zustimmung des Personalrats. Bei Beamten: Konkurrentenmitteilung an Mitbewerber und 2 Wochen warten. Danach oben das Eintrittsdatum eintragen.", nach("personalrat"), 14),
        s("absagen", "Absagen verschickt",
            "Erledigt-Datum = Versanddatum der Absagen. Daraus berechnet die App die AGG-Frist und den Löschtermin.", nach("zusage"), 3),
        s("vertrag", "Arbeitsvertrag / Einstellung vorbereitet", "Unterlagen anfordern (Führungszeugnis, Nachweise), Vertrag, Personalakte.", nach("zusage"), 14),
        s("antritt_vorb", "Erster Arbeitstag vorbereitet",
            "Arbeitsplatz, IT-Zugang, Schlüssel, Arbeitskleidung/PSA, Einarbeitungsplan, Begrüßung im Team.", Bezug.BEGINN, -7),
        s("antritt", "Dienstantritt", "Vereidigung/Belehrung, Unterlagen vollständig?", Bezug.BEGINN),
        s("probezeit_beurteilung", "Beurteilung zur Probezeit angefordert",
            "Rechtzeitig vor Ende der Probezeit (TV-L: 6 Monate) bei der Führungskraft anfordern.", Bezug.BEGINN, 0, 5),
        s("probezeit", "Probezeit endet", "Bei Bedenken muss vorher gehandelt werden.", Bezug.BEGINN, 0, 6),
        s("befristung", "Befristung läuft aus – Verlängerung/Entfristung klären",
            "Nur bei befristeten Verträgen: oben „Befristet bis“ eintragen. Rechtzeitig mit Fachbereich und Personalrat klären.", Bezug.BEFRISTUNG, 0, -3),
        s("agg", "AGG-Frist abgelaufen (2 Monate nach Absage)",
            "Bis hierhin können abgelehnte Bewerber Ansprüche nach § 15 Abs. 4 AGG geltend machen – Unterlagen bis dahin aufheben.", nach("absagen"), 0, 2),
        s("loeschen", "Bewerbungsunterlagen gelöscht / zurückgeschickt",
            "Etwa 6 Monate nach der Absage (Datenschutz). Ausnahme: Einwilligung für Bewerberpool.", nach("absagen"), 0, 6),
    )

    fun ausbildung(): List<Schritt> = listOf(
        s("freigabe", "Ausbildungsplätze freigegeben & Ausschreibung abgestimmt",
            "Anzahl Plätze, Ausbildungsorte, Ausschreibungstext. Ausbildungsmessen und Schulen einplanen.", Bezug.START, -7),
        s("gremien_info", "Personalrat, JAV, Gleichstellung & SBV informiert",
            "Bei Ausbildung auch die Jugend- und Auszubildendenvertretung (JAV) beteiligen.", Bezug.START, -3),
        s("agentur", "Ausbildungsplätze der Agentur für Arbeit gemeldet", "Auch Ausbildungsbörsen (IHK, Landesportal, Schulen).", Bezug.START),
        s("veroeffentlicht", "Ausschreibung veröffentlicht", "Landesportal, Interamt, Schulen, Social Media, Praktikumsnetzwerk.", Bezug.START),
        s("fristende", "Bewerbungsfrist abgelaufen – Eingang abgeschlossen", "Anzahl Bewerbungen oben eintragen.", Bezug.ENDE),
        s("sbv_bew", "SBV über schwerbehinderte Bewerber unterrichtet", "Unmittelbar nach Eingang unterrichten.", Bezug.ENDE, 1),
        s("sichtung", "Bewerbungen gesichtet (Zeugnisse, Schulabschluss)", "Muss-Kriterien: Schulabschluss, ggf. Führerschein, gesundheitliche Eignung.", Bezug.ENDE, 10),
        s("einladungsliste", "Einladungsliste mit Gremien inkl. JAV abgestimmt", "Schwerbehinderte Bewerber grundsätzlich einladen.", Bezug.ENDE, 14),
        s("einladungen", "Einladungen zu Auswahltest / Gespräch verschickt", "Mind. 1 Woche Vorlauf, bei Minderjährigen Eltern mit informieren.", Bezug.ENDE, 16),
        s("gespraeche", "Auswahltag / Gespräche durchgeführt", "Termine unten eintragen – dann kommt eine Erinnerung vorher.", Bezug.ENDE, 28),
        s("vermerk", "Auswahlvermerk geschrieben", "Reihenfolge und Begründung dokumentieren.", nach("gespraeche"), 3),
        s("personalrat", "Zustimmung des Personalrats beantragt", "Mitbestimmung bei der Einstellung von Auszubildenden.", nach("vermerk"), 2),
        s("zusage", "Zusagen verschickt", "Mit Frist zur Rückmeldung. Danach oben Ausbildungsbeginn eintragen.", nach("personalrat"), 14),
        s("absagen", "Absagen verschickt", "Erledigt-Datum = Versanddatum. Daraus rechnet die App AGG-Frist und Löschtermin.", nach("zusage"), 3),
        s("vertrag", "Ausbildungsvertrag unterschrieben zurück", "Bei Minderjährigen unterschreiben die Eltern mit.", nach("zusage"), 21),
        s("eintragung", "Ausbildungsvertrag bei der zuständigen Stelle eingetragen",
            "Unverzüglich nach Vertragsschluss in das Verzeichnis der Berufsausbildungsverhältnisse eintragen lassen (§ 36 BBiG).", nach("vertrag"), 7),
        s("jarbschg", "Ärztliche Erstuntersuchung liegt vor (unter 18)",
            "Nur bei Minderjährigen (§ 32 JArbSchG): Bescheinigung muss vor Beginn vorliegen und darf nicht älter als 14 Monate sein. Bei Volljährigen „Entfällt“ wählen.", Bezug.BEGINN, -14),
        s("berufsschule", "Bei der Berufsschule angemeldet", "Z. B. Wasserbauer: Berufsschule Niebüll bzw. Meldorf.", Bezug.BEGINN, -28),
        s("antritt_vorb", "Ersten Ausbildungstag vorbereitet",
            "Arbeitskleidung/PSA, Ausbildungsplan, Ausbilder/in informiert, Einführungstage.", Bezug.BEGINN, -7),
        s("antritt", "Ausbildungsbeginn", "Belehrungen, Unterlagen vollständig?", Bezug.BEGINN),
        s("probezeit_beurteilung", "Rückmeldung der Ausbilder zur Probezeit eingeholt", "Probezeit in der Ausbildung (TVA-L BBiG: 3 Monate).", Bezug.BEGINN, 0, 2),
        s("probezeit", "Probezeit endet", "Kündigung in der Probezeit nur bis hier möglich.", Bezug.BEGINN, 0, 3),
        s("agg", "AGG-Frist abgelaufen (2 Monate nach Absage)", "Unterlagen bis dahin aufheben (§ 15 Abs. 4 AGG).", nach("absagen"), 0, 2),
        s("loeschen", "Bewerbungsunterlagen gelöscht / zurückgeschickt", "Etwa 6 Monate nach der Absage.", nach("absagen"), 0, 6),
    )

    fun ablaeufe() = mutableListOf(
        Ablauf("stelle", "Stelle (Tarif / Beamte)", stelle().toMutableList()),
        Ablauf("ausbildung", "Ausbildung / Duales Studium", ausbildung().toMutableList()),
    )

    fun standard(id: String): List<Schritt> = if (id == "ausbildung") ausbildung() else stelle()
}

/** Typische Ausschreibungen beim LKN.SH – als Vorschlag beim Anlegen. Werte sind Anhaltspunkte. */
class KatalogEintrag(
    val titel: String, val ort: String = "", val entgelt: String = "", val art: String = "extern",
    val ablauf: String = "stelle", val fristTage: Int = 21, val notiz: String = "",
)

object Katalog {
    val lkn = listOf(
        KatalogEintrag("Auszubildende/r Wasserbauer/in (m/w/d)", "Husum (Bauhof)", "TVA-L BBiG", ablauf = "ausbildung", fristTage = 42,
            notiz = "Ausbildung 3 Jahre, Beginn meist 1.8. Berufsschule Niebüll/Meldorf, betrieblicher Teil blockweise."),
        KatalogEintrag("Auszubildende/r Metallbauer/in (m/w/d)", "Husum", "TVA-L BBiG", ablauf = "ausbildung", fristTage = 42),
        KatalogEintrag("Auszubildende/r Land- und Baumaschinenmechatroniker/in (m/w/d)", "Husum", "TVA-L BBiG", ablauf = "ausbildung", fristTage = 42),
        KatalogEintrag("Duales Studium Bauingenieurwesen – Wasserwirtschaft/Küstenschutz (B. Eng.)", "Husum", "TVSöD", ablauf = "ausbildung", fristTage = 42),
        KatalogEintrag("Wasserbauer/in (m/w/d)", "Husum"),
        KatalogEintrag("Wasserbauer/in (m/w/d)", "Amrum"),
        KatalogEintrag("Wasserbauer/in (m/w/d)", "Sylt"),
        KatalogEintrag("Ingenieur/in Küstenschutz Nordsee (m/w/d)", "Husum", "TV-L E 12"),
        KatalogEintrag("Ingenieur/in Ostsee Küstenschutz (m/w/d)", "Kiel", "TV-L E 12"),
        KatalogEintrag("Ingenieur/in Marinebau (m/w/d)", "Kiel", "TV-L E 12"),
        KatalogEintrag("Elektroingenieur/in Konstruktiver Neubau (m/w/d)", "Husum", "TV-L E 13"),
        KatalogEintrag("Techniker/in Konstruktiver Neubau (m/w/d)", "Husum", "TV-L E 9a"),
        KatalogEintrag("Bauzeichner/in / Technische/r Zeichner/in (m/w/d)", "Husum"),
        KatalogEintrag("Vermessungstechniker/in (m/w/d)", "Husum"),
        KatalogEintrag("Sachbearbeiter/in Verwaltung (m/w/d)", "Husum", "bis TV-L E 9a"),
        KatalogEintrag("Sachbearbeiter/in Verwaltung (m/w/d)", "Tönning", "bis TV-L E 9a"),
        KatalogEintrag("Hafenmeister/in (m/w/d)", "Husum"),
        KatalogEintrag("Hafenmeister/in (m/w/d)", "Glückstadt"),
        KatalogEintrag("Steuermann/-frau, Nautische/r Springer/in (m/w/d)", "Husum"),
        KatalogEintrag("Schiffsführer/in (m/w/d)", "Husum"),
        KatalogEintrag("Matrose/Matrosin (m/w/d)", "Husum"),
        KatalogEintrag("Baggerführer/in / Maschinist/in (m/w/d)", "Husum"),
        KatalogEintrag("Metallbauer/in / Schlosser/in (m/w/d)", "Husum"),
        KatalogEintrag("Elektroniker/in (m/w/d)", "Husum"),
        KatalogEintrag("Wissenschaftliche/r Mitarbeiter/in Nationalparkverwaltung (m/w/d)", "Tönning", "TV-L E 13"),
        KatalogEintrag("Mitarbeiter/in Nationalpark-Service / Besucherinformation, saisonal (m/w/d)", "Tönning", "TV-L E 4", fristTage = 14,
            notiz = "Saisonstelle – „Befristet bis“ eintragen, dann erinnert die App rechtzeitig."),
        KatalogEintrag("Mitarbeiter/in Öffentlichkeitsarbeit (m/w/d)", "Tönning", "TV-L E 8"),
        KatalogEintrag("Leitung Fachbereich (m/w/d)", "Husum", "A 13–A 14 / TV-L E 14", art = "intern & extern",
            notiz = "Führungsposition: bei Beamten Konkurrentenmitteilung und Wartefrist beachten."),
    )
}

/** Speichert alles als JSON-Datei im App-Ordner. */
class Store private constructor(private val file: File) {
    var stellen: MutableList<Stelle> = mutableListOf()
    var ablaeufe: MutableList<Ablauf> = Vorlage.ablaeufe()

    fun stelle(id: String?) = stellen.firstOrNull { it.id == id }
    fun ablauf(id: String) = ablaeufe.firstOrNull { it.id == id } ?: ablaeufe.first()

    fun toJson(): JSONObject = JSONObject().apply {
        put("app", "stellenwerk"); put("format", 2)
        put("stellen", JSONArray().apply { stellen.forEach { put(it.toJson()) } })
        put("ablaeufe", JSONArray().apply { ablaeufe.forEach { put(it.toJson()) } })
    }

    fun ladeAus(j: JSONObject) {
        stellen = j.optJSONArray("stellen").objs().map { Stelle.from(it) }.toMutableList()
        ablaeufe = when {
            j.has("ablaeufe") -> j.optJSONArray("ablaeufe").objs().map { Ablauf.from(it) }.toMutableList()
            j.has("vorlage") -> {
                // Version 1.0: eine Vorlage. Eigene Änderungen behalten, neue Standard-Schritte ergänzen.
                val alt = j.optJSONArray("vorlage").objs().map { Schritt.from(it) }.toMutableList()
                val ids = alt.map { it.id }.toSet()
                alt += Vorlage.stelle().filter { it.id !in ids }
                mutableListOf(Ablauf("stelle", "Stelle (Tarif / Beamte)", alt), Ablauf("ausbildung", "Ausbildung / Duales Studium", Vorlage.ausbildung().toMutableList()))
            }
            else -> Vorlage.ablaeufe()
        }
        if (ablaeufe.isEmpty()) ablaeufe = Vorlage.ablaeufe()
    }

    fun save() {
        val tmp = File(file.parentFile, file.name + ".tmp")
        tmp.writeText(toJson().toString())
        tmp.renameTo(file)
    }

    /** Neue Stelle aus Katalog-Vorschlag, früherer Stelle oder frei. Veröffentlichung in 7 Tagen geplant, Frist vorgeschlagen – beides änderbar. */
    fun neueStelle(titel: String, k: KatalogEintrag? = null, vorbild: Stelle? = null): Stelle {
        val heute = Plan.heute()
        val s = Stelle(titel = titel)
        if (vorbild != null) {
            s.ort = vorbild.ort; s.art = vorbild.art; s.entgelt = vorbild.entgelt; s.ablauf = vorbild.ablauf; s.notiz = vorbild.notiz
            s.kennziffer = vorbild.kennziffer
            s.schritte = vorbild.schritte.map { it.frisch() }.toMutableList()
            val dauer = if (vorbild.start != null && vorbild.ende != null) vorbild.ende!! - vorbild.start!! else 21L
            s.start = heute + 7; s.ende = heute + 7 + dauer
        } else {
            if (k != null) { s.ort = k.ort; s.art = k.art; s.entgelt = k.entgelt; s.ablauf = k.ablauf; s.notiz = k.notiz }
            s.schritte = ablauf(s.ablauf).schritte.map { it.frisch() }.toMutableList()
            s.start = heute + 7; s.ende = heute + 7 + (k?.fristTage ?: 21)
        }
        stellen.add(0, s)
        save()
        return s
    }

    /** Frühere Ausschreibungen zum Wiederverwenden – je Titel + Ort nur die neueste. */
    fun fruehere(): List<Stelle> = stellen.sortedByDescending { it.angelegt }
        .distinctBy { (it.titel.trim() + "|" + it.ort.trim()).lowercase() }

    companion object {
        @Volatile private var inst: Store? = null

        fun get(ctx: Context): Store = inst ?: synchronized(this) {
            inst ?: Store(File(ctx.applicationContext.filesDir, "daten.json")).also { st ->
                if (st.file.exists()) {
                    try { st.ladeAus(JSONObject(st.file.readText())) } catch (_: Exception) { }
                }
                inst = st
            }
        }
    }
}
