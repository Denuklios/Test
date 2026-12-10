package de.nordlicht.os

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import java.util.Calendar

/** Ein Farbthema von Nordlicht OS: Himmel, Lichtbänder und Akzent. */
data class NordTheme(
    val id: String,
    val name: String,
    val skyTop: Int,
    val skyBottom: Int,
    val lights: IntArray,
    val accent: Int,
    val accent2: Int,
    /** eigenes Hintergrundbild (Datei), über dem das Nordlicht leuchtet */
    val image: String? = null,
    /** Lichtbänder zeichnen */
    val rays: Boolean = true,
    val info: String = "",
    /** eigene Symbol-Unterlage (Datei, rund freigestellt) und Farbe der Zeichen darauf */
    val iconFrame: String? = null,
    val iconGlyph: Int = 0xFFFFFFFF.toInt(),
    val iconVersion: Int = 0,
    /** mehrere runde Unterlagen (z. B. bunte Weihnachtskugeln) – jede App bekommt fest eine davon */
    val iconFrames: List<String> = emptyList(),
) {
    fun json(): org.json.JSONObject = org.json.JSONObject().put("id", id).put("name", name).put("skyTop", hex(skyTop)).put("skyBottom", hex(skyBottom))
        .put("lights", org.json.JSONArray(lights.map { hex(it) })).put("accent", hex(accent)).put("accent2", hex(accent2))
        .put("rays", rays).put("info", info).put("hasImage", image != null)
        .put("icons", org.json.JSONObject().put("glyph", hex(iconGlyph)).put("hasFrame", iconFrame != null))

    companion object {
        fun hex(c: Int) = String.format("#%08X", c)
        private fun col(s: String?, def: Int) = try { Color.parseColor(s) } catch (_: Exception) { def }

        /** Thema aus JSON (vom Server oder vom Startbildschirm) */
        fun fromJson(j: org.json.JSONObject, image: String? = null, iconFrame: String? = null, iconFrames: List<String> = emptyList()): NordTheme {
            val base = ALL[0]
            val l = j.optJSONArray("lights")
            return NordTheme(j.getString("id"), j.optString("name", j.getString("id")), col(j.optString("skyTop"), base.skyTop), col(j.optString("skyBottom"), base.skyBottom),
                if (l != null && l.length() > 0) IntArray(l.length()) { col(l.optString(it), base.lights[it % base.lights.size]) } else base.lights,
                col(j.optString("accent"), base.accent), col(j.optString("accent2"), base.accent2), image, j.optBoolean("rays", true), j.optString("info"),
                iconFrame ?: iconFrames.firstOrNull(), col(j.optJSONObject("icons")?.optString("glyph"), 0xFFFFFFFF.toInt()), j.optInt("version", 1), iconFrames)
        }

        val ALL = listOf(
            NordTheme("nordlicht", "Nordlicht", 0xFF03050E.toInt(), 0xFF0B1430.toInt(),
                intArrayOf(0xFF2EF2A6.toInt(), 0xFF27C4F5.toInt(), 0xFF9F7BFF.toInt(), 0xFF17E3C4.toInt()),
                0xFF6EF2C6.toInt(), 0xFFA78BFA.toInt()),
            NordTheme("ozean", "Tiefsee", 0xFF020814.toInt(), 0xFF06243F.toInt(),
                intArrayOf(0xFF1E90FF.toInt(), 0xFF00D1FF.toInt(), 0xFF3A5BFF.toInt(), 0xFF00FFC8.toInt()),
                0xFF4FD6FF.toInt(), 0xFF6C8CFF.toInt()),
            NordTheme("glut", "Glut", 0xFF0E0406.toInt(), 0xFF2A0A12.toInt(),
                intArrayOf(0xFFFF5E3A.toInt(), 0xFFFF2D6F.toInt(), 0xFFFFB020.toInt(), 0xFFC81DFF.toInt()),
                0xFFFF8A5C.toInt(), 0xFFFF4F8B.toInt()),
            NordTheme("wald", "Fjordwald", 0xFF020A06.toInt(), 0xFF0A2219.toInt(),
                intArrayOf(0xFF44FF8A.toInt(), 0xFFB8FF4A.toInt(), 0xFF20C9A0.toInt(), 0xFF6CFFD8.toInt()),
                0xFF7CFFA8.toInt(), 0xFFD4FF6A.toInt()),
            NordTheme("mitternacht", "Mitternacht", 0xFF000000.toInt(), 0xFF0A0A12.toInt(),
                intArrayOf(0xFF5B5BFF.toInt(), 0xFF9C4BFF.toInt(), 0xFF2B2B66.toInt(), 0xFFE04BFF.toInt()),
                0xFFB8A6FF.toInt(), 0xFFE07BFF.toInt()),
            NordTheme("polar", "Polartag", 0xFF0B1A2E.toInt(), 0xFF3A6EA5.toInt(),
                intArrayOf(0xFFFFFFFF.toInt(), 0xFF9AE7FF.toInt(), 0xFFFFE3A3.toInt(), 0xFFB8C8FF.toInt()),
                0xFFFFFFFF.toInt(), 0xFF9AE7FF.toInt()),
        )

        fun byId(id: String) = ALL.firstOrNull { it.id == id } ?: ALL[0]

        /** „Automatisch“: morgens Glut, tagsüber Polartag, abends Tiefsee, nachts Nordlicht */
        fun forHour(h: Int) = when (h) {
            in 5..7 -> byId("glut")
            in 8..16 -> byId("polar")
            in 17..20 -> byId("ozean")
            else -> byId("nordlicht")
        }

        /** eingebaut oder aus dem Themen-Laden */
        fun find(ctx: Context, id: String): NordTheme = ALL.firstOrNull { it.id == id } ?: Themes.installed(ctx).firstOrNull { it.id == id } ?: ALL[0]

        fun current(ctx: Context): NordTheme {
            val id = Prefs(ctx).theme
            return if (id == "auto") forHour(Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) else find(ctx, id)
        }
    }
}

/** Schriften und Glas-Flächen – alles, was nach „Nordlicht“ aussieht. */
object Nord {
    val thin: Typeface = Typeface.create("sans-serif-thin", Typeface.NORMAL)
    val light: Typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
    val regular: Typeface = Typeface.create("sans-serif", Typeface.NORMAL)
    val medium: Typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    val mono: Typeface = Typeface.create("monospace", Typeface.NORMAL)

    const val TEXT = 0xFFF2F5FF.toInt()
    const val TEXT_DIM = 0xB3DDE4FF.toInt()
    const val TEXT_FAINT = 0x73C8D0F0

    fun dp(ctx: Context, v: Float) = v * ctx.resources.displayMetrics.density
    fun dpi(ctx: Context, v: Int) = (v * ctx.resources.displayMetrics.density + 0.5f).toInt()

    fun alpha(c: Int, a: Int) = Color.argb(a, Color.red(c), Color.green(c), Color.blue(c))
    fun luminance(c: Int) = (0.299f * Color.red(c) + 0.587f * Color.green(c) + 0.114f * Color.blue(c)) / 255f

    fun mix(a: Int, b: Int, t: Float): Int {
        val u = t.coerceIn(0f, 1f)
        return Color.argb(
            (Color.alpha(a) + (Color.alpha(b) - Color.alpha(a)) * u).toInt(),
            (Color.red(a) + (Color.red(b) - Color.red(a)) * u).toInt(),
            (Color.green(a) + (Color.green(b) - Color.green(a)) * u).toInt(),
            (Color.blue(a) + (Color.blue(b) - Color.blue(a)) * u).toInt(),
        )
    }

    /** Milchglas: leicht heller Verlauf, feiner Lichtrand */
    fun glass(ctx: Context, radiusDp: Float = 26f, strength: Int = 1, tint: Int = Color.WHITE): GradientDrawable {
        val a1 = when (strength) { 0 -> 0x12; 2 -> 0x30; else -> 0x1E }
        val a2 = when (strength) { 0 -> 0x08; 2 -> 0x1C; else -> 0x0E }
        return GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(alpha(tint, a1), alpha(tint, a2))).apply {
            cornerRadius = dp(ctx, radiusDp)
            setStroke(dpi(ctx, 1), alpha(tint, if (strength == 2) 0x50 else 0x2A))
        }
    }

    /** Dunkles Glas für Bereiche über hellem Himmel */
    fun darkGlass(ctx: Context, radiusDp: Float = 28f): GradientDrawable =
        GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xD9060A18.toInt(), 0xE6040712.toInt())).apply {
            cornerRadius = dp(ctx, radiusDp)
            setStroke(dpi(ctx, 1), 0x26FFFFFF)
        }

    fun pill(ctx: Context, color: Int, radiusDp: Float = 100f): GradientDrawable =
        GradientDrawable().apply { setColor(color); cornerRadius = dp(ctx, radiusDp) }
}

/**
 * Themen-Laden: neue Themen liegen auf dem Server unter kalender/nordlicht/themen/
 * (themen.json + Bilder) und lassen sich auf dem Handy herunterladen und auswählen.
 */
object Themes {
    const val URL = "https://www.wunsch-fabrik.dk/kalender/nordlicht/themen/"
    private fun dir(ctx: Context) = java.io.File(ctx.filesDir, "themen").apply { mkdirs() }
    private fun listFile(ctx: Context) = java.io.File(dir(ctx), "installiert.json")
    @Volatile private var cache: List<NordTheme>? = null

    fun installed(ctx: Context): List<NordTheme> {
        cache?.let { return it }
        val l = try {
            val a = org.json.JSONArray(listFile(ctx).readText())
            (0 until a.length()).map { val j = a.getJSONObject(it); val img = java.io.File(dir(ctx), j.getString("id") + ".jpg")
                val ic = java.io.File(dir(ctx), j.getString("id") + "-symbol.png")
                NordTheme.fromJson(j, if (img.exists()) img.absolutePath else null, if (ic.exists()) ic.absolutePath else null, variants(ctx, j.getString("id")).map { it.absolutePath }) }
        } catch (_: Exception) { emptyList() }
        cache = l; return l
    }

    private fun variants(ctx: Context, id: String): List<java.io.File> =
        (dir(ctx).listFiles() ?: emptyArray()).filter { it.name.startsWith("$id-symbol-v") && it.name.endsWith(".png") }.sortedBy { it.name.removePrefix("$id-symbol-v").removeSuffix(".png").toIntOrNull() ?: 0 }

    /** Thema speichern (Bild als Bytes, falls vorhanden) */
    fun save(ctx: Context, j: org.json.JSONObject, image: ByteArray?, frame: ByteArray? = null, frameSquare: ByteArray? = null, frames: List<ByteArray>? = null) {
        val id = j.getString("id")
        if (frames != null || frame != null) { variants(ctx, id).forEach { it.delete() }; frames?.forEachIndexed { i, b -> java.io.File(dir(ctx), "$id-symbol-v$i.png").writeBytes(b) } }
        val sq = java.io.File(dir(ctx), "$id-symbol-eckig.png")
        if (frameSquare != null) sq.writeBytes(frameSquare) else if (frame != null) sq.delete()
        val ic = java.io.File(dir(ctx), "$id-symbol.png")
        if (frame != null) ic.writeBytes(frame) else if (j.optJSONObject("icons")?.let { it.optString("frame").isNotEmpty() || it.optBoolean("hasFrame") } != true) ic.delete()
        val img = java.io.File(dir(ctx), "$id.jpg")
        if (image != null) img.writeBytes(image) else if (!j.optBoolean("hasImage") && j.optString("image").isEmpty()) img.delete()
        val a = try { org.json.JSONArray(listFile(ctx).readText()) } catch (_: Exception) { org.json.JSONArray() }
        val out = org.json.JSONArray()
        for (i in 0 until a.length()) if (a.getJSONObject(i).optString("id") != id) out.put(a.getJSONObject(i))
        out.put(j); listFile(ctx).writeText(out.toString()); cache = null
    }

    fun remove(ctx: Context, id: String) {
        val a = try { org.json.JSONArray(listFile(ctx).readText()) } catch (_: Exception) { org.json.JSONArray() }
        val out = org.json.JSONArray()
        for (i in 0 until a.length()) if (a.getJSONObject(i).optString("id") != id) out.put(a.getJSONObject(i))
        listFile(ctx).writeText(out.toString()); java.io.File(dir(ctx), "$id.jpg").delete(); java.io.File(dir(ctx), "$id-symbol.png").delete(); java.io.File(dir(ctx), "$id-symbol-eckig.png").delete(); variants(ctx, id).forEach { it.delete() }; cache = null
    }

    private fun get(u: String): ByteArray {
        val c = (java.net.URL(u).openConnection() as java.net.HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 30000; useCaches = false }
        try { if (c.responseCode != 200) throw IllegalStateException("HTTP ${c.responseCode}"); return c.inputStream.readBytes() } finally { c.disconnect() }
    }

    /** Liste vom Server (nicht im Haupt-Thread) */
    fun store(): List<org.json.JSONObject> {
        val a = org.json.JSONObject(String(get(URL + "themen.json?t=" + System.currentTimeMillis()))).getJSONArray("themen")
        return (0 until a.length()).map { a.getJSONObject(it) }
    }

    /** Vorschaubild vom Server (klein) */
    fun preview(j: org.json.JSONObject): ByteArray? = j.optString("image").takeIf { it.isNotEmpty() }?.let { try { get(URL + it) } catch (_: Exception) { null } }

    /** Herunterladen und installieren (nicht im Haupt-Thread) */
    fun download(ctx: Context, j: org.json.JSONObject) {
        val img = j.optString("image").takeIf { it.isNotEmpty() }?.let { get(URL + it) }
        val frame = j.optJSONObject("icons")?.optString("frame")?.takeIf { it.isNotEmpty() }?.let { try { get(URL + it) } catch (_: Exception) { null } }
        val square = j.optJSONObject("icons")?.optString("frameSquare")?.takeIf { it.isNotEmpty() }?.let { try { get(URL + it) } catch (_: Exception) { null } }
        val va = j.optJSONObject("icons")?.optJSONArray("variants")
        val frames = if (va == null) null else (0 until va.length()).mapNotNull { try { get(URL + va.getString(it)) } catch (_: Exception) { null } }
        save(ctx, j, img, frame, square, frames)
    }

    /** Neuere Fassungen bereits geladener Themen still nachziehen */
    fun refresh(ctx: Context): Boolean {
        var changed = false
        try {
            val have = installed(ctx).associateBy { it.id }
            for (j in store()) { val h = have[j.optString("id")] ?: continue
                // bunte Symbol-Varianten fehlen noch (z. B. vom älteren Nordlicht übersprungen) → nachladen
                val va = j.optJSONObject("icons")?.optJSONArray("variants")?.length() ?: 0
                val old = try { org.json.JSONArray(listFile(ctx).readText()).let { a -> (0 until a.length()).map { a.getJSONObject(it) }.first { it.optString("id") == h.id }.optInt("version", 1) } } catch (_: Exception) { 1 }
                if ((va > 0 && h.iconFrames.size < va) || j.optInt("version", 1) != old) { download(ctx, j); changed = true }
            }
        } catch (_: Exception) {}
        return changed
    }
}
