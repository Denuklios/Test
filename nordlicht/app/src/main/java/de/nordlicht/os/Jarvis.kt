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

/** Das Jarvis-Fenster */
@SuppressLint("ViewConstructor")
class JarvisView(private val act: HomeActivity) : FrameLayout(act) {
    private val ctx: Context = act
    private val t = NordTheme.current(ctx)
    val orb = JarvisOrb(ctx).apply { accent = t.accent }
    private val status = ctx.text("Tippe auf die Kugel und sprich", 14f, Nord.TEXT_DIM, Nord.regular)
    private val heard = ctx.text("", 18f, Nord.TEXT_FAINT, Nord.light)
    val answer = ctx.text("", 22f, Nord.TEXT, Nord.light)
    private val input = EditText(ctx)
    private var rec: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingSay: String? = null
    private var closed = false
    var autoListen = true

    init {
        val col = ctx.vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
        val top = ctx.hbox()
        top.addView(ctx.text("JARVIS", 13f, t.accent, Nord.medium).apply { letterSpacing = 0.4f }, lp(0, WRAP, 1f))
        top.addView(ctx.text("✕", 20f, Nord.TEXT_DIM).apply { setPadding(dpi(12), dpi(4), dpi(4), dpi(4)); setOnClickListener { act.overlay.back() } }, lp(WRAP, WRAP))
        col.addView(top, lp().apply { topMargin = dpi(44); marginStart = dpi(24); marginEnd = dpi(20) })
        col.addView(orb, lp(MATCH, dpi(290)).apply { topMargin = dpi(6) })
        orb.setOnClickListener { it.haptic(); if (orb.mode == JarvisOrb.Mode.LISTEN) stopListening() else listen() }
        status.gravity = Gravity.CENTER
        col.addView(status, lp())
        heard.gravity = Gravity.CENTER
        answer.gravity = Gravity.CENTER
        val sc = ScrollView(ctx).apply { isVerticalScrollBarEnabled = false }
        val inner = ctx.vbox()
        inner.addView(heard, lp().apply { topMargin = dpi(18) })
        inner.addView(answer, lp().apply { topMargin = dpi(12) })
        sc.addView(inner, FrameLayout.LayoutParams(MATCH, WRAP))
        col.addView(sc, lp(MATCH, 0, 1f).apply { marginStart = dpi(28); marginEnd = dpi(28) })

        // Vorschläge
        val sug = FlowRow(ctx)
        for (s in listOf("Überblick", "Wetter morgen", "Wann arbeite ich morgen?", "Was steht heute an?", "Licht an", "Timer 10 Minuten")) {
            sug.addView(ctx.text(s, 13f, Nord.TEXT_DIM).apply {
                background = Nord.glass(ctx, 100f, 0)
                setPadding(dpi(14), dpi(8), dpi(14), dpi(8))
                setOnClickListener { haptic(); handle(s) }
            })
        }
        col.addView(sug, lp().apply { setMargins(dpi(16), dpi(8), dpi(16), dpi(8)) })

        // Eintippen
        input.apply {
            hint = "Oder hier schreiben …"
            setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f
            background = Nord.glass(ctx, 100f, 1)
            setPadding(dpi(20), dpi(12), dpi(20), dpi(12))
            isSingleLine = true
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            imeOptions = EditorInfo.IME_ACTION_SEND
            setOnEditorActionListener { v, _, _ ->
                val s = v.text.toString(); if (s.isNotBlank()) { v.text = ""; handle(s) }; true
            }
        }
        col.addView(input, lp().apply { setMargins(dpi(20), 0, dpi(20), dpi(30)) })
        background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
            intArrayOf(0xFF03060F.toInt(), 0xFF050B1A.toInt(), 0xFF02040A.toInt()))
        addView(col, flp())

        tts = try {
            TextToSpeech(ctx) { st ->
                if (st == TextToSpeech.SUCCESS) {
                    tts?.language = Locale.GERMAN
                    tts?.setSpeechRate(1.05f); tts?.setPitch(0.92f)
                    ttsReady = true
                    pendingSay?.let { pendingSay = null; speak(it) }
                }
            }.apply {
                setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String?) { post { orb.mode = JarvisOrb.Mode.SPEAK } }
                    override fun onDone(id: String?) { post { if (orb.mode == JarvisOrb.Mode.SPEAK) idle() } }
                    @Deprecated("alt") override fun onError(id: String?) { post { idle() } }
                })
            }
        } catch (_: Exception) { null }
    }

    private fun idle() { orb.mode = JarvisOrb.Mode.IDLE; status.text = "Tippe auf die Kugel und sprich" }

    fun facts() = JarvisBrain.Facts(
        System.currentTimeMillis(), Weather.cached(ctx), Agenda.cached(),
        if (act.isAppsReady()) act.apps.all else emptyList(), Prefs(ctx).greetingName.trim(), Prefs(ctx).notes,
    )

    /** Morgens: Überblick vorlesen */
    fun greet() { handle("Überblick", show = false) }

    fun handle(text: String, show: Boolean = true) {
        byWake = false
        heard.text = if (show) "„$text“" else ""
        orb.mode = JarvisOrb.Mode.THINK
        status.text = "…"
        val r = JarvisBrain.answer(text, facts())
        answer.text = r.say
        answer.alpha = 0f; answer.translationY = dp(10f)
        answer.animate().alpha(1f).translationY(0f).setDuration(300).start()
        speak(r.say)
        r.act?.let { postDelayed({ run(it) }, 250) }
    }

    private fun speak(s: String) {
        status.text = "Jarvis spricht"
        val e = tts
        if (e == null) { idle(); return }
        if (!ttsReady) { pendingSay = s; return }
        e.speak(s.replace("„", "").replace("“", ""), TextToSpeech.QUEUE_FLUSH, Bundle(), "j" + System.nanoTime())
    }

    private fun run(a: JarvisBrain.Act) {
        when (a) {
            is JarvisBrain.Act.OpenApp -> postDelayed({ if (!closed) { act.overlay.back(); act.apps.launch(a.app) } }, 700)
            is JarvisBrain.Act.Torch -> torch(a.on)
            is JarvisBrain.Act.Timer -> Alarms.startTimer(ctx, a.seconds * 1000L)
            is JarvisBrain.Act.SetAlarm -> {
                val l = Alarms.all(ctx)
                l += Alarm(Alarms.newId(ctx), a.h, a.m, 0, "Jarvis", true)
                Alarms.save(ctx, l)
            }
            is JarvisBrain.Act.Note -> Prefs(ctx).notes = Prefs(ctx).notes.apply { add(0, a.text) }
            is JarvisBrain.Act.Call -> call(a.name)
            is JarvisBrain.Act.Web -> postDelayed({
                if (closed) return@postDelayed
                act.startSafe(
                    Intent(Intent.ACTION_WEB_SEARCH).putExtra(android.app.SearchManager.QUERY, a.query),
                    Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(a.query))),
                )
            }, 1600)
        }
    }

    private fun torch(on: Boolean) {
        try {
            val cm = ctx.getSystemService(CameraManager::class.java)
            val id = cm.cameraIdList.firstOrNull { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
                ?: return say("Ich finde keine Lampe.")
            cm.setTorchMode(id, on)
        } catch (_: Exception) { say("Die Lampe ist gerade belegt.") }
    }

    private fun say(s: String) { answer.text = s; speak(s) }

    private fun call(name: String) {
        val num = lookupNumber(name)
        if (num == null) {
            if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
                say("Dafür brauche ich Zugriff auf deine Kontakte."); act.askPermission(Manifest.permission.READ_CONTACTS)
            } else say("Ich finde $name nicht in deinen Kontakten.")
            return
        }
        val tel = Uri.parse("tel:" + Uri.encode(num))
        postDelayed({
            if (closed) return@postDelayed
            if (ctx.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) act.startSafe(Intent(Intent.ACTION_CALL, tel), Intent(Intent.ACTION_DIAL, tel))
            else { act.startSafe(Intent(Intent.ACTION_DIAL, tel)); act.askPermission(Manifest.permission.CALL_PHONE) }
        }, 1200)
    }

    private fun lookupNumber(name: String): String? {
        if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null
        val tries = listOf(name, name.split(" ").first())
        for (q in tries.distinct()) try {
            ctx.contentResolver.query(
                Uri.withAppendedPath(ContactsContract.CommonDataKinds.Phone.CONTENT_FILTER_URI, Uri.encode(q)),
                arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER), null, null, null,
            )?.use { c -> if (c.moveToFirst()) return c.getString(0) }
        } catch (_: Exception) {}
        return null
    }

    // ---------- Zuhören ----------

    /** durch das Wort „Jarvis“ geöffnet: kommt danach nichts, war es wohl ein Versehen – dann still wieder zu */
    var byWake = false

    fun listen() {
        if (ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            status.text = "Bitte das Mikrofon erlauben"
            act.askPermission(Manifest.permission.RECORD_AUDIO)
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(ctx)) {
            status.text = "Spracherkennung fehlt auf diesem Handy – schreib unten"
            return
        }
        tts?.stop()
        val r = rec ?: SpeechRecognizer.createSpeechRecognizer(ctx).also { rec = it }
        r.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(b: Bundle?) { orb.mode = JarvisOrb.Mode.LISTEN; status.text = "Ich höre …" }
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(db: Float) { orb.level = ((db + 2f) / 12f).coerceIn(0f, 1f) }
            override fun onBufferReceived(b: ByteArray?) {}
            override fun onEndOfSpeech() { orb.mode = JarvisOrb.Mode.THINK; status.text = "…" }
            override fun onError(err: Int) {
                idle()
                if (byWake && (err == SpeechRecognizer.ERROR_NO_MATCH || err == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)) {
                    byWake = false; act.overlay.back(); return
                }
                status.text = when (err) {
                    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "Nichts verstanden – tippe die Kugel nochmal an"
                    SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Kein Netz für die Spracherkennung – schreib unten"
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Bitte das Mikrofon erlauben"
                    else -> "Spracherkennung gerade nicht bereit – tippe nochmal"
                }
            }
            override fun onResults(b: Bundle?) {
                val s = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (s.isNullOrBlank()) { idle(); if (byWake) { byWake = false; act.overlay.back() }; return }
                byWake = false
                handle(s)
            }
            override fun onPartialResults(b: Bundle?) {
                b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.takeIf { it.isNotBlank() }?.let { heard.text = "„$it …“" }
            }
            override fun onEvent(type: Int, b: Bundle?) {}
        })
        val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        try { r.startListening(i) } catch (_: Exception) { status.text = "Spracherkennung gerade nicht bereit" }
    }

    fun pause() { stopListening(); try { tts?.stop() } catch (_: Exception) {}; if (orb.mode != JarvisOrb.Mode.IDLE) idle() }

    private fun stopListening() { try { rec?.stopListening() } catch (_: Exception) {} }

    fun onPermission() {
        if (ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED && orb.mode == JarvisOrb.Mode.IDLE) listen()
    }

    fun shutdown() {
        closed = true
        try { rec?.destroy() } catch (_: Exception) {}
        rec = null
        try { tts?.stop(); tts?.shutdown() } catch (_: Exception) {}
        tts = null
    }
}
