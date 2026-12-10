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
    const val BG = 0xFF0E1A24.toInt()
    const val CARD = 0xFF172836.toInt()
    const val CARD2 = 0xFF203547.toInt()
    const val ACCENT = 0xFF3FC1C9.toInt()
    const val GOLD = 0xFFFFC857.toInt()
    const val TEXT = 0xFFF1F5F8.toInt()
    const val MUTED = 0xFF93A7B8.toInt()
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

    fun Context.section(title: String) = text(title.uppercase(), 12f, MUTED, bold = true).apply {
        letterSpacing = 0.08f; setPadding(dp(4), dp(18), 0, dp(8))
    }

    fun Context.divider() = View(this).apply {
        setBackgroundColor(Color.argb(30, 255, 255, 255))
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1)
    }

    /** Runder Abhak-Knopf */
    fun Context.haken(erledigt: Boolean, farbe: Int, onClick: () -> Unit) = TextView(this).apply {
        text = if (erledigt) "✓" else ""
        gravity = Gravity.CENTER; textSize = 16f
        setTextColor(BG)
        background = if (erledigt) rounded(OK, dp(14).toFloat()) else rounded(0, dp(14).toFloat(), dp(2), farbe)
        layoutParams = LinearLayout.LayoutParams(dp(28), dp(28)).apply { marginEnd = dp(12) }
        setOnClickListener { onClick() }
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
