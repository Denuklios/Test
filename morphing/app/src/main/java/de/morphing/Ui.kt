package de.morphing

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView

/** Kleine Helfer, damit die Oberfläche ohne XML-Layouts auskommt. */
object Ui {
    const val BG = 0xFF12101C.toInt()
    const val CARD = 0xFF1E1A2E.toInt()
    const val CARD2 = 0xFF2A2440.toInt()
    const val ACCENT = 0xFFB98CFF.toInt()
    const val TEXT = 0xFFF2F0F8.toInt()
    const val MUTED = 0xFFA49DB8.toInt()
    const val WARN = 0xFFFF7A6B.toInt()
    const val OK = 0xFF6BD49A.toInt()

    fun Context.dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    fun rounded(color: Int, radius: Float, stroke: Int = 0, strokeColor: Int = 0) = GradientDrawable().apply {
        setColor(color); cornerRadius = radius
        if (stroke > 0) setStroke(stroke, strokeColor)
    }

    fun Context.vbox(pad: Int = 0) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(dp(pad), dp(pad), dp(pad), dp(pad))
    }

    fun Context.hbox() = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
    }

    fun Context.card(color: Int = CARD) = vbox(16).apply {
        background = rounded(color, dp(18).toFloat())
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { bottomMargin = dp(12) }
    }

    fun Context.text(s: CharSequence, size: Float = 15f, color: Int = TEXT, bold: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color)
        if (bold) typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }

    fun Context.button(label: String, primary: Boolean = false, onClick: () -> Unit) = Button(this).apply {
        text = label; isAllCaps = false; textSize = 15f
        setTextColor(if (primary) BG else TEXT)
        background = rounded(if (primary) ACCENT else CARD2, dp(14).toFloat())
        setPadding(dp(16), dp(10), dp(16), dp(10))
        stateListAnimator = null
        setOnClickListener { onClick() }
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50)).apply { topMargin = dp(8) }
    }

    /** Schieberegler mit Beschriftung, Wert in Zehntelsekunden */
    fun Context.slider(label: String, valueMs: Int, minMs: Int, maxMs: Int, onChange: (Int) -> Unit): View {
        val col = vbox().apply { setPadding(0, dp(8), 0, dp(4)) }
        val t = text("", 15f)
        fun show(ms: Int) { t.text = "$label: ${"%.1f".format(ms / 1000f).replace('.', ',')} s" }
        show(valueMs)
        col.addView(t)
        col.addView(SeekBar(this).apply {
            max = (maxMs - minMs) / 100; progress = (valueMs - minMs) / 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar, p: Int, user: Boolean) { show(minMs + p * 100) }
                override fun onStartTrackingTouch(s: SeekBar) {}
                override fun onStopTrackingTouch(s: SeekBar) { onChange(minMs + s.progress * 100) }
            })
        })
        return col
    }
}
