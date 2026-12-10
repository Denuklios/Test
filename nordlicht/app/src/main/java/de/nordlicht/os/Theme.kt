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
) {
    companion object {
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

        fun current(ctx: Context): NordTheme {
            val id = Prefs(ctx).theme
            return if (id == "auto") forHour(Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) else byId(id)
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
