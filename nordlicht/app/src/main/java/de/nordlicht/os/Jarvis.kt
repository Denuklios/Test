package de.nordlicht.os

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.Uri
import android.os.Bundle
import android.provider.ContactsContract
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import de.nordlicht.os.apps.Alarm
import de.nordlicht.os.apps.Alarms
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Jarvis – der Sprach-Assistent hinter „Guten Abend, Robert“.
 * Versteht einfache deutsche Sätze und antwortet mit Stimme. Alles läuft auf dem Handy, ohne Konto.
 */
object JarvisBrain {

    sealed class Act {
        data class OpenApp(val app: AppEntry) : Act()
        data class Call(val name: String) : Act()
        data class SetAlarm(val h: Int, val m: Int, val dayOffset: Int) : Act()
        data class Timer(val seconds: Int) : Act()
        data class Torch(val on: Boolean) : Act()
        data class Note(val text: String) : Act()
        data class Web(val query: String) : Act()
    }

    data class Reply(val say: String, val act: Act? = null)

    class Facts(
        val now: Long,
        val weather: Weather.Now?,
        val items: List<Agenda.Item>,
        val apps: List<AppEntry>,
        val name: String,
        val notes: List<String>,
    )

    private val hm = SimpleDateFormat("H:mm", Locale.GERMAN)
    private val longDate = SimpleDateFormat("EEEE, 'der' d. MMMM", Locale.GERMAN)
    private val iso = SimpleDateFormat("yyyy-MM-dd", Locale.GERMAN)
    private val WEEKDAYS = listOf("sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag")

    private val NUMBERS = mapOf(
        "eine" to 1, "einen" to 1, "ein" to 1, "eins" to 1, "zwei" to 2, "drei" to 3, "vier" to 4, "fuenf" to 5,
        "sechs" to 6, "sieben" to 7, "acht" to 8, "neun" to 9, "zehn" to 10, "elf" to 11, "zwoelf" to 12,
        "dreizehn" to 13, "vierzehn" to 14, "fuenfzehn" to 15, "zwanzig" to 20, "dreissig" to 30,
        "vierzig" to 40, "fuenfundvierzig" to 45, "fuenfzig" to 50, "sechzig" to 60, "neunzig" to 90,
    )

    private fun has(n: String, vararg w: String) = w.any { Regex("(^|\\W)$it(\\W|$)").containsMatchIn(n) }
    private fun hasPart(n: String, vararg w: String) = w.any { n.contains(it) }

    fun answer(input: String, f: Facts): Reply {
        val raw = input.trim()
        val n = Search.norm(raw).replace(Regex("[?!.,;]"), " ").replace(Regex("\\s+"), " ").trim()
            .removePrefix("jarvis ").removePrefix("hey jarvis ").removePrefix("hallo jarvis ").trim()
        val who = f.name.ifBlank { "Sir" }
        if (n.isEmpty() || n == "jarvis") return Reply("Ja, $who? Ich höre.")

        // Höflichkeiten
        if (has(n, "danke", "dankeschoen", "vielen dank")) return Reply("Sehr gern, $who.")
        if (n in setOf("hallo", "hi", "hey", "moin", "servus", "hey jarvis", "hallo jarvis")) return Reply("Zu Diensten, $who. Was kann ich für dich tun?")
        if (hasPart(n, "wer bist du", "wie heisst du")) return Reply("Ich bin Jarvis, dein Assistent in Nordlicht. Ich kenne dein Wetter, deine Schichten und Termine, öffne Apps, stelle Wecker und mache das Licht an.")
        if (hasPart(n, "was kannst du", "hilfe", "was geht alles")) return Reply(
            "Frag mich zum Beispiel: Wie wird das Wetter morgen? Wann arbeite ich morgen? Was steht heute an? " +
                "Weck mich um 5 Uhr. Timer 10 Minuten. Licht an. Öffne WhatsApp. Ruf Mama an. Merk dir Milch kaufen. Oder: Überblick.")
        if (hasPart(n, "wie geht es dir", "wie gehts")) return Reply("Alle Systeme laufen einwandfrei, $who. Danke der Nachfrage.")

        // Licht
        if (has(n, "lampe", "licht", "taschenlampe")) {
            val off = has(n, "aus", "ausschalten", "ausmachen")
            return Reply(if (off) "Licht ist aus." else "Licht ist an.", Act.Torch(!off))
        }

        // Timer
        if (hasPart(n, "timer", "countdown", "eieruhr") || (hasPart(n, "stell", "erinner") && hasPart(n, "minute", "sekunde", "stunde") && !hasPart(n, "weck"))) {
            val sec = duration(n) ?: return Reply("Wie lange soll der Timer laufen?")
            return Reply("Timer läuft: ${durationText(sec)}.", Act.Timer(sec))
        }

        // Wecker
        if (hasPart(n, "weck", "wecker", "alarm")) {
            val t = clockTime(n) ?: return Reply("Um wie viel Uhr soll ich dich wecken?")
            val off = if (has(n, "morgen")) 1 else 0
            val txt = "%d:%02d".format(t.first, t.second)
            return Reply("Wecker ist gestellt auf $txt Uhr.", Act.SetAlarm(t.first, t.second, off))
        }

        // Anrufen
        Regex("^(?:bitte )?(?:ruf|rufe|anrufen|telefoniere mit|telefonier mit)\\s+(.+?)(?:\\s+an)?$").find(n)?.let { m ->
            val who2 = m.groupValues[1].removePrefix("bei ").trim()
            if (who2.isNotEmpty()) return Reply("Ich rufe ${titleCase(originalWords(raw, who2))} an.", Act.Call(originalWords(raw, who2)))
        }

        // Notizen
        if (hasPart(n, "notizen", "was habe ich notiert", "was hab ich notiert", "was sollte ich mir merken")) {
            if (f.notes.isEmpty()) return Reply("Du hast keine Notizen.")
            return Reply("Deine Notizen: " + f.notes.take(5).joinToString(". ") + ".")
        }
        Regex("^(?:bitte )?(?:notiere|notier|merke dir|merk dir|schreib auf|schreibe auf|notiz)\\s*:?\\s*(.*)$").find(n)?.let { m ->
            val text = originalWords(raw, m.groupValues[1]).trim()
            if (text.isEmpty()) return Reply("Was soll ich mir merken?")
            return Reply("Notiert: $text.", Act.Note(text))
        }

        // Uhrzeit und Datum
        if (hasPart(n, "wie spaet", "uhrzeit", "wieviel uhr", "wie viel uhr")) return Reply("Es ist ${hm.format(Date(f.now))} Uhr.")
        if (hasPart(n, "welcher tag", "datum", "der wievielte", "den wievielten", "welchen tag")) return Reply("Heute ist ${longDate.format(Date(f.now))}.")

        // Überblick
        if (hasPart(n, "ueberblick", "briefing", "lagebericht", "zusammenfassung", "was gibt es neues", "was gibts neues", "status") ||
            n == "guten morgen" || n == "guten abend" || n == "guten tag" || n == "moin moin"
        ) return Reply(briefing(n, f))

        val day = dayOffset(n)

        // Schicht
        if (hasPart(n, "schicht", "arbeite", "muss ich los") || has(n, "dienst", "frei", "arbeiten")) {
            if (hasPart(n, "naechste", "wann") && day == null) return Reply(nextShift(f))
            return Reply(shiftOn(day ?: 0, f))
        }

        // Wetter
        if (hasPart(n, "wetter", "regen", "regnet", "temperatur", "schnee", "schneit", "jacke", "schirm") || has(n, "grad", "warm", "kalt", "sonne", "sonnig")) {
            return Reply(weatherOn(day ?: 0, f))
        }

        // Termine
        if (hasPart(n, "termin", "kalender", "was steht", "was habe ich", "was hab ich", "vorhaben", "was ist los", "was liegt an", "was muss ich")) {
            return Reply(termineOn(day ?: 0, f))
        }

        // Apps öffnen
        Regex("^(?:bitte )?(?:oeffne|offne|starte|start|zeig mir|zeige mir|zeig|zeige|geh zu|gehe zu)\\s+(?:die |den |das |mir )?(.+?)(?:\\s+(?:auf|an|app))?$").find(n)?.let { m ->
            val app = findApp(m.groupValues[1].removeSuffix(" app").trim(), f.apps)
            if (app != null) return Reply("Öffne ${app.label}.", Act.OpenApp(app))
        }
        findApp(n, f.apps)?.takeIf { Search.norm(it.label) == n }?.let { return Reply("Öffne ${it.label}.", Act.OpenApp(it)) }

        // Rechnen
        calcText(n)?.let { return Reply("Das ergibt ${fmtNum(it)}.") }

        return Reply("Dazu suche ich im Netz nach „$raw“.", Act.Web(raw))
    }

    // ---------- Wissen ----------

    fun briefing(n: String, f: Facts): String {
        val cal = Calendar.getInstance().apply { timeInMillis = f.now }
        val h = cal.get(Calendar.HOUR_OF_DAY)
        val greet = when (h) { in 5..10 -> "Guten Morgen"; in 11..17 -> "Hallo"; in 18..22 -> "Guten Abend"; else -> "Hallo" }
        val sb = StringBuilder("$greet, ${f.name.ifBlank { "Sir" }}. Es ist ${hm.format(Date(f.now))} Uhr. ")
        f.weather?.let { w -> sb.append("Draußen sind es ${w.temp.roundToInt()} Grad, ${Weather.describe(w.code).first.lowercase(Locale.GERMAN)}. ") }
        val tomorrowEvening = h >= 16
        val sday = if (tomorrowEvening) 1 else 0
        sb.append(shiftOn(sday, f)).append(' ')
        val t = itemsOn(sday, f).filter { it.shift == null && (it.allDay || it.end > f.now) }
        if (t.isNotEmpty()) sb.append(termineOn(sday, f))
        else sb.append(if (sday == 0) "Sonst steht heute nichts an." else "Sonst steht morgen nichts an.")
        return sb.toString().replace("  ", " ").trim()
    }

    private fun dayStart(now: Long, off: Int): Long = Calendar.getInstance().apply {
        timeInMillis = now; set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
        add(Calendar.DAY_OF_YEAR, off)
    }.timeInMillis

    private fun dayWord(off: Int, now: Long): String = when (off) {
        0 -> "Heute"; 1 -> "Morgen"; 2 -> "Übermorgen"
        else -> "Am " + SimpleDateFormat("EEEE", Locale.GERMAN).format(Date(dayStart(now, off)))
    }

    /** Tag im Satz: heute = 0, morgen = 1 … Wochentage → nächster solcher Tag */
    fun dayOffset(n: String): Int? {
        val s = n.replace("guten morgen", "")
        if (has(s, "uebermorgen")) return 2
        if (has(s, "morgen")) return 1
        if (has(s, "heute", "heut", "jetzt", "gerade")) return 0
        val today = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) - 1
        WEEKDAYS.forEachIndexed { i, w -> if (has(s, w, w + "s")) { var d = (i - today + 7) % 7; if (d == 0 && has(s, "naechsten", "naechste")) d = 7; return d } }
        return null
    }

    private fun itemsOn(off: Int, f: Facts): List<Agenda.Item> {
        val a = dayStart(f.now, off); val b = a + 86_400_000L
        return f.items.filter { it.start < b && it.end > a }.sortedBy { it.start }
    }

    fun shiftOn(off: Int, f: Facts): String {
        val d = dayWord(off, f.now)
        val s = itemsOn(off, f).firstOrNull { it.shift != null && (off != 0 || it.allDay || startOfDayEq(it.start, f.now) || it.end > f.now) }
            ?: return "Für ${if (off <= 2) d.lowercase(Locale.GERMAN) else d.removePrefix("Am ")} ist keine Schicht eingetragen."
        return when (s.shift) {
            "Frei" -> "$d hast du frei."
            "Urlaub" -> "$d hast du Urlaub."
            else -> {
                val time = if (s.allDay) "" else ", von ${hm.format(Date(s.start))} bis ${hm.format(Date(s.end))} Uhr"
                "$d hast du ${s.shift}schicht$time."
            }
        }
    }

    private fun startOfDayEq(a: Long, b: Long) = dayStart(a, 0) == dayStart(b, 0)

    fun nextShift(f: Facts): String {
        val s = f.items.filter { it.shift != null && it.shift !in setOf("Frei", "Urlaub") && it.end > f.now }.minByOrNull { it.start }
            ?: return "In den nächsten Tagen ist keine Schicht eingetragen."
        val off = ((dayStart(s.start, 0) - dayStart(f.now, 0)) / 86_400_000L).toInt()
        if (s.start <= f.now) return "Du bist gerade in der ${s.shift}schicht, bis ${hm.format(Date(s.end))} Uhr."
        val time = if (s.allDay) "" else " um ${hm.format(Date(s.start))} Uhr"
        return "Deine nächste Schicht ist ${dayWord(off, f.now).replaceFirstChar { it.lowercase() }}$time: ${s.shift}schicht."
    }

    fun termineOn(off: Int, f: Facts): String {
        val d = dayWord(off, f.now)
        val t = itemsOn(off, f).filter { it.shift == null && (off != 0 || it.allDay || it.end > f.now) }
        if (t.isEmpty()) return "$d steht nichts im Kalender."
        val parts = t.take(4).map { i -> if (i.allDay) "${i.title}, ganztägig" else "um ${hm.format(Date(i.start))} ${i.title}" }
        val head = if (t.size == 1) "$d hast du einen Termin: " else "$d hast du ${t.size} Termine: "
        return head + parts.joinToString("; ") + "."
    }

    fun weatherOn(off: Int, f: Facts): String {
        val w = f.weather ?: return "Ich habe gerade keine Wetterdaten. Prüfe, ob das Wetter in den Einstellungen eingeschaltet ist."
        val date = iso.format(Date(dayStart(f.now, off) + 3_600_000L * 12))
        val day = w.days.firstOrNull { it.date == date } ?: if (off == 0) w.days.firstOrNull() else null
        if (day == null) return "So weit reicht meine Vorhersage nicht."
        val desc = Weather.describe(day.code).first
        val sb = StringBuilder("${dayWord(off, f.now)}: $desc, ${day.min.roundToInt()} bis ${day.max.roundToInt()} Grad.")
        if (off == 0) sb.append(" Gerade sind es ${w.temp.roundToInt()} Grad.")
        when {
            day.code in 51..67 || day.code in 80..82 || day.code >= 95 -> sb.append(" Nimm lieber einen Schirm mit.")
            day.code in 71..77 || day.code in 85..86 -> sb.append(" Zieh dich warm an, es kann schneien.")
            day.min <= 0 -> sb.append(" Achtung, es kann glatt werden.")
        }
        return sb.toString()
    }

    // ---------- Zahlen, Zeiten ----------

    private fun num(word: String): Int? = word.toIntOrNull() ?: NUMBERS[word]

    /** „5 uhr 30“, „5:30“, „halb sechs“, „viertel nach 6“ */
    fun clockTime(n: String): Pair<Int, Int>? {
        Regex("(\\d{1,2})[:.](\\d{2})").find(n)?.let { return it.groupValues[1].toInt() to it.groupValues[2].toInt() }
        Regex("halb (\\w+)").find(n)?.let { m -> num(m.groupValues[1])?.let { return ((it + 23) % 24) to 30 } }
        Regex("viertel nach (\\w+)").find(n)?.let { m -> num(m.groupValues[1])?.let { return it to 15 } }
        Regex("viertel vor (\\w+)").find(n)?.let { m -> num(m.groupValues[1])?.let { return ((it + 23) % 24) to 45 } }
        Regex("(?:um|auf|fuer) (\\w+)(?: uhr)?(?: (\\w+))?").find(n)?.let { m ->
            val h = num(m.groupValues[1]) ?: return@let
            val min = m.groupValues[2].let { num(it) } ?: 0
            if (h in 0..23 && min in 0..59) return h to min
        }
        Regex("(\\w+) uhr").find(n)?.let { m -> num(m.groupValues[1])?.let { if (it in 0..23) return it to 0 } }
        return null
    }

    /** „10 minuten“, „eine halbe stunde“, „90 sekunden“, „1 stunde 20“ → Sekunden */
    fun duration(n: String): Int? {
        if (hasPart(n, "halbe stunde")) return 1800
        if (hasPart(n, "viertelstunde", "viertel stunde")) return 900
        var total = 0
        Regex("(\\w+) (stunde|stunden|std|minute|minuten|min|sekunde|sekunden|sek)").findAll(n).forEach { m ->
            val v = num(m.groupValues[1]) ?: return@forEach
            total += v * when (m.groupValues[2][0]) { 's' -> if (m.groupValues[2].startsWith("st")) 3600 else 1; else -> 60 }
        }
        if (total == 0) Regex("(\\d+)").find(n)?.let { total = it.groupValues[1].toInt() * 60 }
        return total.takeIf { it > 0 }
    }

    fun durationText(sec: Int): String {
        val h = sec / 3600; val m = sec % 3600 / 60; val s = sec % 60
        val p = ArrayList<String>()
        if (h > 0) p += if (h == 1) "1 Stunde" else "$h Stunden"
        if (m > 0) p += if (m == 1) "1 Minute" else "$m Minuten"
        if (s > 0) p += if (s == 1) "1 Sekunde" else "$s Sekunden"
        return p.joinToString(" und ")
    }

    private fun calcText(n: String): Double? {
        val e = n.replace(Regex("^(was ist|was sind|wie viel ist|wieviel ist|rechne|berechne|was ergibt)\\s*"), "")
            .replace("geteilt durch", "/").replace("durch", "/").replace("mal", "*").replace("plus", "+")
            .replace("minus", "-").replace("hoch", "^").replace("prozent von", "% *").replace("x", "*")
        if (!Regex("\\d").containsMatchIn(e) || !Regex("[-+*/^%]").containsMatchIn(e)) return null
        return try { Search.calc(e) } catch (_: Exception) { null }
    }

    private fun fmtNum(v: Double): String =
        if (abs(v - v.roundToInt()) < 1e-9 && abs(v) < 1e12) v.roundToInt().toString()
        else String.format(Locale.GERMAN, "%.4f", v).trimEnd('0').trimEnd(',')

    // ---------- Apps, Namen ----------

    fun findApp(q: String, apps: List<AppEntry>): AppEntry? {
        val k = Search.norm(q).replace(" ", "")
        if (k.length < 2) return null
        fun key(a: AppEntry) = Search.norm(a.label).replace(" ", "")
        return apps.firstOrNull { key(it) == k }
            ?: apps.firstOrNull { Search.norm(it.originalLabel).replace(" ", "") == k }
            ?: apps.firstOrNull { key(it).startsWith(k) }
            ?: apps.firstOrNull { k.length >= 4 && key(it).contains(k) }
            ?: apps.firstOrNull { key(it).length >= 4 && k.contains(key(it)) }
    }

    /** holt die Wörter in Originalschreibweise (Groß/Klein, Umlaute) aus der Eingabe zurück */
    private fun originalWords(raw: String, normPart: String): String {
        val words = raw.split(Regex("\\s+"))
        val want = normPart.split(" ").filter { it.isNotEmpty() }
        if (want.isEmpty()) return ""
        for (i in words.indices) {
            if (i + want.size > words.size) break
            val slice = words.subList(i, i + want.size)
            if (slice.map { Search.norm(it).replace(Regex("[?!.,;:]"), "") } == want) return slice.joinToString(" ").trimEnd('.', '!', '?', ',')
        }
        return normPart
    }

    private fun titleCase(s: String) = s.split(" ").joinToString(" ") { it.replaceFirstChar { c -> c.titlecase(Locale.GERMAN) } }
}

/** Die leuchtende Kugel – Ruhe, Zuhören, Sprechen */
class JarvisOrb(ctx: Context) : View(ctx) {
    enum class Mode { IDLE, LISTEN, THINK, SPEAK }
    var mode = Mode.IDLE
    var level = 0f
    var accent = 0xFF6FE7FF.toInt()
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val glow = Paint(Paint.ANTI_ALIAS_FLAG)
    private val start = System.nanoTime()
    private var shown = 0f

    override fun onDraw(c: Canvas) {
        val t = (System.nanoTime() - start) / 1e9f
        val cx = width / 2f; val cy = height / 2f
        val r = minOf(width, height) * 0.30f
        val target = when (mode) { Mode.LISTEN -> 0.35f + level * 0.65f; Mode.SPEAK -> 0.5f + 0.3f * sin(t * 9f).let { abs(it) }; Mode.THINK -> 0.4f; Mode.IDLE -> 0.15f }
        shown += (target - shown) * 0.2f
        val pulse = 1f + 0.06f * sin(t * 2.2f) + shown * 0.18f

        // Schein
        val gr = minOf(width, height) / 2f
        glow.shader = RadialGradient(cx, cy, gr, intArrayOf(alpha(accent, 0.35f + shown * 0.2f), alpha(accent, 0.10f), 0), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, gr, glow)

        // Kern
        glow.shader = RadialGradient(cx, cy, r * 0.62f * pulse, intArrayOf(0xFFFFFFFF.toInt(), alpha(accent, 0.95f), alpha(accent, 0f)), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r * 0.62f * pulse, glow)

        // Ringe
        p.style = Paint.Style.STROKE
        p.strokeCap = Paint.Cap.ROUND
        val speed = when (mode) { Mode.THINK -> 3.2f; Mode.LISTEN -> 1.6f; Mode.SPEAK -> 2.2f; Mode.IDLE -> 0.6f }
        val rings = listOf(Triple(0.78f, 1f, 3), Triple(1.0f, -0.7f, 5), Triple(1.2f, 0.45f, 2))
        for ((i, rg) in rings.withIndex()) {
            val (rr, dir, segs) = rg
            val rad = r * rr * pulse
            val box = RectF(cx - rad, cy - rad, cx + rad, cy + rad)
            p.strokeWidth = r * (0.05f - i * 0.012f)
            p.color = alpha(if (i == 1) 0xFFFFFFFF.toInt() else accent, 0.85f - i * 0.2f)
            val base = t * 60f * speed * dir
            val sweep = 360f / segs
            for (s in 0 until segs) c.drawArc(box, base + s * sweep, sweep * 0.62f, false, p)
        }
        // Wellen beim Zuhören/Sprechen
        if (mode == Mode.LISTEN || mode == Mode.SPEAK) {
            p.strokeWidth = r * 0.02f
            for (k in 0 until 3) {
                val ph = ((t * 0.9f + k / 3f) % 1f)
                p.color = alpha(accent, (1f - ph) * 0.6f * (0.4f + shown))
                c.drawCircle(cx, cy, r * (1.25f + ph * 0.9f), p)
            }
        }
        // Takt-Striche rundherum
        p.strokeWidth = r * 0.025f
        val bars = 48
        for (k in 0 until bars) {
            val a = (k / bars.toFloat()) * 2 * PI.toFloat() + t * 0.2f
            val amp = if (mode == Mode.IDLE) 0.04f else 0.05f + shown * 0.18f * (0.5f + 0.5f * sin(t * 7f + k * 1.7f))
            val r1 = r * 1.36f; val r2 = r * (1.36f + amp)
            p.color = alpha(accent, 0.55f)
            c.drawLine(cx + r1 * kotlin.math.cos(a), cy + r1 * sin(a), cx + r2 * kotlin.math.cos(a), cy + r2 * sin(a), p)
        }
        postInvalidateOnAnimation()
    }

    private fun alpha(col: Int, a: Float) = (col and 0xFFFFFF) or ((a.coerceIn(0f, 1f) * 255).toInt() shl 24)
}
