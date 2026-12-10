package de.stellenwerk

import android.app.Activity
import android.app.AlertDialog
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Switch
import android.widget.TextView
import java.time.LocalDate

/** Kleine Helfer, damit die Oberfläche ohne XML-Layouts auskommt. */
object Ui {
    const val BG = 0xFF08131D.toInt()
    const val CARD = 0xFF112230.toInt()
    const val CARD_HELL = 0xFF16304A.toInt()
    const val CARD2 = 0xFF1B3550.toInt()
    const val ACCENT = 0xFF3FD0D4.toInt()
    const val BLAU = 0xFF2F7BFF.toInt()
    const val TIEF = 0xFF0B2B4A.toInt()
    const val GOLD = 0xFFFFC857.toInt()
    const val TEXT = 0xFFF4F8FB.toInt()
    const val MUTED = 0xFF8FA6BA.toInt()
    const val WARN = 0xFFFF6B6B.toInt()
    const val OK = 0xFF4CE0A0.toInt()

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

    fun verlauf(farben: IntArray, radius: Float, richtung: GradientDrawable.Orientation = GradientDrawable.Orientation.TL_BR) =
        GradientDrawable(richtung, farben).apply { cornerRadius = radius }

    fun Context.card(color: Int = CARD) = vbox(16).apply {
        val hell = if (color == CARD) CARD_HELL else Color.rgb(
            minOf(255, Color.red(color) + 14), minOf(255, Color.green(color) + 14), minOf(255, Color.blue(color) + 18))
        background = verlauf(intArrayOf(hell, color), dp(22).toFloat()).apply { setStroke(dp(1), Color.argb(28, 255, 255, 255)) }
        elevation = dp(3).toFloat()
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { bottomMargin = dp(12) }
    }

    /** Kleines farbiges Abzeichen, z. B. „HEUTE“ */
    fun Context.badge(t: String, farbe: Int) = TextView(this).apply {
        text = t; textSize = 11.5f; setTextColor(farbe); letterSpacing = 0.04f
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        background = rounded(Color.argb(40, Color.red(farbe), Color.green(farbe), Color.blue(farbe)), dp(10).toFloat())
        setPadding(dp(9), dp(3), dp(9), dp(3))
    }

    /** Zahl-Kachel im Kopf */
    fun Context.kachel(zahl: Int, label: String, farbe: Int, onClick: (() -> Unit)? = null) = vbox().apply {
        gravity = Gravity.CENTER
        background = rounded(Color.argb(46, 255, 255, 255), dp(16).toFloat(), dp(1), Color.argb(50, 255, 255, 255))
        setPadding(dp(4), dp(10), dp(4), dp(10))
        addView(text(zahl.toString(), 24f, if (zahl > 0) farbe else Color.argb(200, 255, 255, 255)).apply {
            typeface = Typeface.create("sans-serif-black", Typeface.NORMAL); gravity = Gravity.CENTER
        })
        addView(text(label, 11f, Color.argb(220, 255, 255, 255)).apply { gravity = Gravity.CENTER })
        onClick?.let { f -> setOnClickListener { f() } }
    }

    /** Kopfbereich mit Farbverlauf und Welle */
    fun Context.kopf(titel: String, unter: String?, links: View? = null, rechts: View? = null, extra: View? = null, gross: Float = 26f): View {
        val box = vbox().apply {
            background = verlauf(intArrayOf(BLAU, 0xFF1A9FC9.toInt(), ACCENT), dp(28).toFloat())
            elevation = dp(6).toFloat()
            clipToOutline = true
            clipToPadding = false
            setPadding(dp(20), dp(18), dp(20), 0)
        }
        val zeile = hbox()
        links?.let { zeile.addView(it) }
        val col = vbox()
        col.addView(text(titel, gross, Color.WHITE).apply { typeface = Typeface.create("sans-serif-black", Typeface.NORMAL) })
        if (unter != null) col.addView(text(unter, 14f, Color.argb(225, 255, 255, 255)))
        zeile.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        rechts?.let { zeile.addView(it) }
        box.addView(zeile)
        extra?.let { box.addView(it, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(16) }) }
        box.addView(Welle(this), LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(26)).apply {
            leftMargin = -dp(20); rightMargin = -dp(20); topMargin = dp(6)
        })
        box.layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(8) }
        return box
    }

    fun Context.rundKnopf(symbol: String, onClick: () -> Unit) = text(symbol, 20f, Color.WHITE).apply {
        gravity = Gravity.CENTER
        background = rounded(Color.argb(50, 255, 255, 255), dp(22).toFloat())
        layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
        setOnClickListener { onClick() }
    }

    /** Sanftes Einblenden beim Aufbau */
    fun View.einblenden(nr: Int) {
        alpha = 0f; translationY = 24f * resources.displayMetrics.density
        animate().alpha(1f).translationY(0f).setStartDelay(30L * minOf(nr, 10)).setDuration(260).start()
    }

    /** Wellenlinien (Nordsee) */
    class Welle(ctx: Context) : View(ctx) {
        private val p1 = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(70, 255, 255, 255) }
        private val p2 = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(45, 255, 255, 255) }
        override fun onDraw(c: android.graphics.Canvas) {
            welle(c, p2, 0.45f, 0f); welle(c, p1, 0.65f, 1.7f)
        }
        private fun welle(c: android.graphics.Canvas, p: android.graphics.Paint, hoehe: Float, phase: Float) {
            val w = width.toFloat(); val h = height.toFloat()
            val path = android.graphics.Path().apply {
                moveTo(0f, h)
                var x = 0f
                while (x <= w) { lineTo(x, h * (1 - hoehe) + Math.sin((x / w * 4 * Math.PI) + phase).toFloat() * h * 0.18f); x += 6f }
                lineTo(w, h); close()
            }
            c.drawPath(path, p)
        }
    }

    /** Fortschrittsring mit Prozent */
    class Ring(ctx: Context, private val anteil: Float, private val farbe: Int) : View(ctx) {
        private val d = ctx.resources.displayMetrics.density
        private val bg = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            style = android.graphics.Paint.Style.STROKE; strokeWidth = 5 * d; color = Color.argb(40, 255, 255, 255)
        }
        private val fg = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            style = android.graphics.Paint.Style.STROKE; strokeWidth = 5 * d; color = farbe; strokeCap = android.graphics.Paint.Cap.ROUND
        }
        private val tp = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = TEXT; textSize = 13 * d; textAlign = android.graphics.Paint.Align.CENTER
            typeface = Typeface.create("sans-serif-black", Typeface.NORMAL)
        }
        override fun onDraw(c: android.graphics.Canvas) {
            val r = android.graphics.RectF(4 * d, 4 * d, width - 4 * d, height - 4 * d)
            c.drawArc(r, 0f, 360f, false, bg)
            c.drawArc(r, -90f, 360f * anteil, false, fg)
            c.drawText("${(anteil * 100).toInt()}%", width / 2f, height / 2f - (tp.descent() + tp.ascent()) / 2, tp)
        }
    }

    fun Context.text(s: CharSequence, size: Float = 15f, color: Int = TEXT, bold: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color)
        if (bold) typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }

    fun Context.button(label: String, primary: Boolean = false, onClick: () -> Unit) = Button(this).apply {
        text = label; isAllCaps = false; textSize = 15f
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        setTextColor(if (primary) Color.WHITE else TEXT)
        background = if (primary) verlauf(intArrayOf(BLAU, ACCENT), dp(16).toFloat(), GradientDrawable.Orientation.LEFT_RIGHT)
            else rounded(CARD2, dp(16).toFloat(), dp(1), Color.argb(30, 255, 255, 255))
        setPadding(dp(16), dp(10), dp(16), dp(10))
        stateListAnimator = null
        setOnClickListener { onClick() }
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50)).apply { topMargin = dp(8) }
    }

    fun Context.switchRow(label: String, sub: String?, checked: Boolean, onChange: (Boolean) -> Unit): View {
        val row = hbox().apply { setPadding(0, dp(10), 0, dp(10)) }
        val col = vbox()
        col.addView(text(label, 16f))
        if (sub != null) col.addView(text(sub, 13f, MUTED))
        row.addView(col, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val sw = Switch(this).apply { isChecked = checked; setOnCheckedChangeListener { _, v -> onChange(v) } }
        row.addView(sw)
        row.setOnClickListener { sw.toggle() }
        return row
    }

    /** Zeile mit Titel + aktuellem Wert, Klick öffnet Editor */
    fun Context.valueRow(label: String, value: String, valueColor: Int = ACCENT, onClick: () -> Unit): View {
        val row = hbox().apply { setPadding(0, dp(12), 0, dp(12)) }
        row.addView(text(label, 16f), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(text(value, 15f, valueColor).apply { gravity = Gravity.END; maxWidth = dp(200) })
        row.setOnClickListener { onClick() }
        return row
    }

    fun Context.section(title: String) = text(title, 18f, TEXT).apply {
        typeface = Typeface.create("sans-serif-black", Typeface.NORMAL)
        setPadding(dp(6), dp(20), 0, dp(10))
    }

    fun Context.divider() = View(this).apply {
        setBackgroundColor(Color.argb(30, 255, 255, 255))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1)
    }

    /** Runder Abhak-Knopf */
    fun Context.haken(erledigt: Boolean, farbe: Int, onClick: () -> Unit) = TextView(this).apply {
        text = if (erledigt) "✓" else ""
        gravity = Gravity.CENTER; textSize = 16f
        setTextColor(BG); typeface = Typeface.DEFAULT_BOLD
        background = if (erledigt) verlauf(intArrayOf(OK, ACCENT), dp(15).toFloat()) else rounded(Color.argb(25, Color.red(farbe), Color.green(farbe), Color.blue(farbe)), dp(15).toFloat(), dp(2), farbe)
        layoutParams = LinearLayout.LayoutParams(dp(30), dp(30)).apply { marginEnd = dp(14) }
        setOnClickListener {
            performHapticFeedback(android.view.HapticFeedbackConstants.CONFIRM)
            animate().scaleX(1.35f).scaleY(1.35f).setDuration(110).withEndAction {
                animate().scaleX(1f).scaleY(1f).setDuration(110).withEndAction { onClick() }.start()
            }.start()
        }
    }

    // ---------- Dialoge ----------

    fun Activity.eingabe(titel: String, wert: String, mehrzeilig: Boolean = false, hint: String = "", ok: (String) -> Unit) {
        val et = EditText(this).apply {
            setText(wert); setSelection(wert.length); this.hint = hint
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or
                (if (mehrzeilig) InputType.TYPE_TEXT_FLAG_MULTI_LINE else 0)
            if (mehrzeilig) minLines = 3
        }
        val box = vbox(20).apply { addView(et) }
        AlertDialog.Builder(this).setTitle(titel).setView(box)
            .setPositiveButton("OK") { _, _ -> ok(et.text.toString().trim()) }
            .setNegativeButton("Abbrechen", null).show()
        et.requestFocus()
    }

    fun Activity.zahl(titel: String, wert: Int, ok: (Int) -> Unit) {
        val et = EditText(this).apply {
            setText(wert.toString()); setSelection(text.length)
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_SIGNED
        }
        AlertDialog.Builder(this).setTitle(titel).setView(vbox(20).apply { addView(et) })
            .setPositiveButton("OK") { _, _ -> et.text.toString().toIntOrNull()?.let(ok) }
            .setNegativeButton("Abbrechen", null).show()
    }

    fun Activity.datum(start: Long?, ok: (Long) -> Unit) {
        val d = LocalDate.ofEpochDay(start ?: Plan.heute())
        DatePickerDialog(this, { _, y, m, day -> ok(LocalDate.of(y, m + 1, day).toEpochDay()) }, d.year, d.monthValue - 1, d.dayOfMonth).show()
    }

    fun Activity.uhrzeit(minuten: Int, ok: (Int) -> Unit) {
        TimePickerDialog(this, { _, h, m -> ok(h * 60 + m) }, minuten / 60, minuten % 60, true).show()
    }

    fun Activity.auswahl(titel: String, optionen: List<String>, ok: (Int) -> Unit) {
        AlertDialog.Builder(this).setTitle(titel).setItems(optionen.toTypedArray()) { _, i -> ok(i) }.show()
    }

    fun Activity.frage(titel: String, text: String, ja: String, ok: () -> Unit) {
        AlertDialog.Builder(this).setTitle(titel).setMessage(text)
            .setPositiveButton(ja) { _, _ -> ok() }.setNegativeButton("Abbrechen", null).show()
    }

    fun hm(minuten: Int) = "%02d:%02d".format(minuten / 60, minuten % 60)
}
