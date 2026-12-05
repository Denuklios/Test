package de.drehfoto

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.Switch
import android.widget.TextView

/** Design von Rundblick: dunkel, ruhig, ein Farbverlauf (Himmelblau → Indigo) als Akzent. Ohne XML-Layouts. */
object Ui {
    const val BG = 0xFF0B0F17.toInt()
    const val SURFACE = 0xFF141A26.toInt()
    const val SURFACE2 = 0xFF1C2433.toInt()
    const val STROKE = 0xFF263044.toInt()
    const val ACCENT = 0xFF38BDF8.toInt()
    const val ACCENT2 = 0xFF818CF8.toInt()
    const val TEXT = 0xFFF1F5F9.toInt()
    const val MUTED = 0xFF94A3B8.toInt()
    const val FAINT = 0xFF64748B.toInt()
    const val OK = 0xFF34D399.toInt()
    const val WARN = 0xFFF87171.toInt()
    const val ON_ACCENT = 0xFF06121F.toInt()

    val MEDIUM: Typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    val BOLD: Typeface = Typeface.create("sans-serif", Typeface.BOLD)

    fun Context.dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    fun Context.dpf(v: Float) = v * resources.displayMetrics.density

    fun rounded(color: Int, radius: Float, stroke: Int = 0, strokeColor: Int = 0) = GradientDrawable().apply {
        setColor(color); cornerRadius = radius
        if (stroke > 0) setStroke(stroke, strokeColor)
    }

    fun gradient(radius: Float, a: Int = ACCENT, b: Int = ACCENT2) =
        GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(a, b)).apply { cornerRadius = radius }

    fun ripple(content: Drawable, radius: Float, light: Boolean = true) =
        RippleDrawable(ColorStateList.valueOf(if (light) 0x33FFFFFF else 0x22000000), content, rounded(0xFFFFFFFF.toInt(), radius))

    fun Context.vbox(pad: Int = 0) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(dp(pad), dp(pad), dp(pad), dp(pad))
    }

    fun Context.hbox() = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
    }

    fun Context.card(color: Int = SURFACE) = vbox(18).apply {
        background = rounded(color, dpf(22f), dp(1), STROKE)
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { bottomMargin = dp(14) }
    }

    fun Context.text(s: CharSequence, size: Float = 15f, color: Int = TEXT, bold: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color)
        if (bold) typeface = MEDIUM
        setLineSpacing(0f, 1.15f)
    }

    fun Context.title(s: CharSequence, size: Float = 30f) = text(s, size, TEXT).apply {
        typeface = BOLD; letterSpacing = -0.02f
    }

    /** Kleine Überschrift in Großbuchstaben */
    fun Context.label(s: String) = text(s.uppercase(), 11.5f, FAINT).apply {
        typeface = MEDIUM; letterSpacing = 0.12f; setPadding(dp(4), dp(10), 0, dp(10))
    }

    fun Context.iconView(kind: Icon.Kind, color: Int, sizeDp: Int, stroke: Float = 2f) = ImageView(this).apply {
        setImageDrawable(Icon(kind, color, stroke))
        layoutParams = LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp))
    }

    enum class Style { PRIMARY, SECONDARY, GHOST, DANGER }

    /** Knopf mit Symbol, abgerundet; PRIMARY mit Farbverlauf. */
    fun Context.pill(label: String, icon: Icon.Kind? = null, style: Style = Style.SECONDARY, onClick: () -> Unit): LinearLayout {
        val fg = when (style) { Style.PRIMARY -> ON_ACCENT; Style.DANGER -> WARN; else -> TEXT }
        val r = dpf(16f)
        val bg: Drawable = when (style) {
            Style.PRIMARY -> gradient(r)
            Style.SECONDARY -> rounded(SURFACE2, r, dp(1), STROKE)
            Style.GHOST -> rounded(0x00000000, r, dp(1), STROKE)
            Style.DANGER -> rounded(0x14F87171, r, dp(1), 0x33F87171)
        }
        return hbox().apply {
            gravity = Gravity.CENTER
            background = ripple(bg, r, style != Style.PRIMARY)
            setPadding(dp(14), 0, dp(14), 0)
            isClickable = true; isFocusable = true
            setOnClickListener { onClick() }
            if (icon != null) addView(iconView(icon, fg, 20).apply {
                layoutParams = LinearLayout.LayoutParams(dp(20), dp(20)).apply { marginEnd = dp(8) }
            })
            addView(text(label, 15f, fg).apply { typeface = MEDIUM; maxLines = 1 })
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)).apply { topMargin = dp(10) }
        }
    }

    /** Gleich breite Knöpfe nebeneinander */
    fun Context.pillRow(vararg pills: LinearLayout) = hbox().apply {
        pills.forEachIndexed { i, p ->
            addView(p, LinearLayout.LayoutParams(0, dp(52), 1f).apply { if (i > 0) marginStart = dp(10) })
        }
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)).apply { topMargin = dp(10) }
    }

    /** Runder Symbol-Knopf */
    fun Context.roundButton(kind: Icon.Kind, sizeDp: Int = 48, bg: Int = 0x40000000, fg: Int = TEXT, onClick: () -> Unit) =
        FrameLayout(this).apply {
            val r = dpf(sizeDp / 2f)
            background = ripple(rounded(bg, r, dp(1), 0x22FFFFFF), r)
            isClickable = true
            setOnClickListener { onClick() }
            addView(ImageView(context).apply { setImageDrawable(Icon(kind, fg)) },
                FrameLayout.LayoutParams(dp(sizeDp * 46 / 100), dp(sizeDp * 46 / 100), Gravity.CENTER))
            layoutParams = LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp))
        }

    /** Kleines Status-Schildchen */
    fun Context.badge(label: String, color: Int) = text(label, 12f, color).apply {
        typeface = MEDIUM
        background = rounded((color and 0x00FFFFFF) or 0x22000000, dpf(10f))
        setPadding(dp(9), dp(3), dp(9), dp(4))
    }

    fun Context.switchRow(icon: Icon.Kind, label: String, sub: String?, checked: Boolean, onChange: (Boolean) -> Unit): View {
        val row = hbox().apply { setPadding(0, dp(6), 0, dp(6)) }
        row.addView(FrameLayout(this).apply {
            background = rounded(0x1F38BDF8, dpf(12f))
            addView(iconView(icon, ACCENT, 20), FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER))
        }, LinearLayout.LayoutParams(dp(40), dp(40)).apply { marginEnd = dp(14) })
        val col = vbox()
        col.addView(text(label, 15.5f, TEXT, bold = true))
        if (sub != null) col.addView(text(sub, 13f, MUTED))
        row.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val sw = Switch(this).apply {
            isChecked = checked
            thumbTintList = ColorStateList(arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf()), intArrayOf(TEXT, MUTED))
            trackTintList = ColorStateList(arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf()), intArrayOf(ACCENT, STROKE))
            setOnCheckedChangeListener { _, v -> onChange(v) }
        }
        row.addView(sw)
        row.setOnClickListener { sw.toggle() }
        return row
    }

    fun Context.divider() = View(this).apply {
        setBackgroundColor(STROKE)
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)).apply { topMargin = dp(12); bottomMargin = dp(12) }
    }
}
