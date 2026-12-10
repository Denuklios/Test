package de.nordlicht.os

import java.text.Normalizer
import java.util.Locale
import kotlin.math.abs
import kotlin.math.floor

/** Suchlogik ohne Android – lässt sich in Tests prüfen. */
object Search {

    fun norm(s: String): String {
        val lower = s.lowercase(Locale.GERMAN)
            .replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
            .replace("æ", "ae").replace("ø", "oe").replace("å", "aa")
        return Normalizer.normalize(lower, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
    }

    /**
     * Punkte für einen Treffer (0 = kein Treffer). Findet Wortanfänge,
     * Teilwörter, Anfangsbuchstaben („gm“ → Google Maps) und Umlaute ohne Umlaut.
     */
    fun score(label: String, query: String): Int {
        val q = norm(query.trim())
        if (q.isEmpty()) return 0
        val l = norm(label)
        if (l == q) return 1000
        if (l.startsWith(q)) return 800 - l.length
        val words = l.split(Regex("[^a-z0-9]+")).filter { it.isNotEmpty() }
        if (words.any { it.startsWith(q) }) return 600 - l.length
        val initials = words.joinToString("") { it.take(1) }
        if (initials.startsWith(q) && q.length >= 2) return 500
        if (l.contains(q)) return 400 - l.indexOf(q)
        // Buchstaben in Reihenfolge („wtsp“ → WhatsApp)
        var i = 0
        for (ch in l) if (i < q.length && ch == q[i]) i++
        if (i == q.length && q.length >= 3) return 150
        return 0
    }

    /** Eingebaute Befehle der Suche: Stichwörter → Befehl */
    val COMMANDS: List<Pair<String, List<String>>> = listOf(
        "wlan" to listOf("wlan", "wifi", "internet", "netzwerk"),
        "bluetooth" to listOf("bluetooth", "kopfhoerer", "lautsprecher"),
        "licht" to listOf("taschenlampe", "lampe", "licht"),
        "ruhe" to listOf("nicht stoeren", "ruhe", "lautlos", "stumm"),
        "akku" to listOf("akku", "batterie", "energie"),
        "anzeige" to listOf("helligkeit", "anzeige", "bildschirm", "display"),
        "ton" to listOf("lautstaerke", "ton", "klingelton", "sound"),
        "speicher" to listOf("speicher", "platz"),
        "system" to listOf("einstellungen", "systemsteuerung", "system"),
        "nordlicht" to listOf("nordlicht", "aussehen", "design", "thema", "hintergrund"),
        "update" to listOf("update", "aktualisieren", "version"),
        "wecker" to listOf("wecker", "alarm"),
        "timer" to listOf("timer", "eieruhr", "countdown"),
        "notiz" to listOf("notiz", "merken", "notizen"),
        "standort" to listOf("standort", "gps", "ortung"),
        "flugmodus" to listOf("flugmodus", "flugzeug"),
    )

    fun commands(query: String): List<String> {
        val q = norm(query.trim())
        if (q.length < 2) return emptyList()
        return COMMANDS.filter { (_, words) -> words.any { it.startsWith(q) || (q.length >= 4 && q.startsWith(it)) } }.map { it.first }
    }

    // ---------- Rechner ----------

    /** Rechnet einfache Ausdrücke: + - * / ^ % Klammern, Komma als Dezimalzeichen, „x“ und „:“ */
    fun calc(input: String): Double? {
        val s = input.replace(" ", "").replace(",", ".").replace("x", "*").replace("×", "*")
            .replace(":", "/").replace("÷", "/")
        if (s.isEmpty() || !s.any { it in "+-*/^%" } || !s.any { it.isDigit() }) return null
        if (!s.all { it.isDigit() || it in "+-*/^%.()" }) return null
        return try {
            val p = Parser(s)
            val v = p.expr()
            if (p.pos != s.length || v.isNaN() || v.isInfinite()) null else v
        } catch (_: Exception) { null }
    }

    fun formatNumber(v: Double): String {
        if (abs(v - floor(v)) < 1e-9 && abs(v) < 1e15) return String.format(Locale.GERMAN, "%,d", v.toLong())
        return String.format(Locale.GERMAN, "%,.6f", v).trimEnd('0').trimEnd(',')
    }

    private class Parser(val s: String) {
        var pos = 0
        fun peek() = if (pos < s.length) s[pos] else '\u0000'
        fun expr(): Double {
            var v = term()
            while (true) when (peek()) {
                '+' -> { pos++; v += term() }
                '-' -> { pos++; v -= term() }
                else -> return v
            }
        }
        fun term(): Double {
            var v = power()
            while (true) when (peek()) {
                '*' -> { pos++; v *= power() }
                '/' -> { pos++; v /= power() }
                else -> return v
            }
        }
        fun power(): Double {
            val b = unary()
            if (peek() == '^') { pos++; return Math.pow(b, power()) }
            return b
        }
        fun unary(): Double {
            if (peek() == '-') { pos++; return -unary() }
            if (peek() == '+') { pos++; return unary() }
            var v = atom()
            if (peek() == '%') { pos++; v /= 100.0 }
            return v
        }
        fun atom(): Double {
            if (peek() == '(') {
                pos++; val v = expr()
                if (peek() != ')') throw IllegalArgumentException(); pos++
                return v
            }
            val st = pos
            while (peek().isDigit() || peek() == '.') pos++
            if (st == pos) throw IllegalArgumentException()
            return s.substring(st, pos).toDouble()
        }
    }

    // ---------- Timer: „timer 10“, „10 min“ ----------

    fun timerMinutes(input: String): Int? {
        val q = norm(input.trim())
        val m = Regex("^(?:timer|eieruhr|countdown)?\\s*(\\d{1,3})\\s*(?:min|minuten|m)?$").find(q) ?: return null
        if (!q.startsWith("timer") && !q.startsWith("eieruhr") && !q.startsWith("countdown") && !Regex("min|m$").containsMatchIn(q)) return null
        return m.groupValues[1].toIntOrNull()?.takeIf { it in 1..999 }
    }
}
