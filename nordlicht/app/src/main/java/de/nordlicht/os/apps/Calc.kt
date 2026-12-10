package de.nordlicht.os.apps

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.view.Gravity
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import de.nordlicht.os.*

/** Rechner mit großen Glas-Tasten und Verlauf */
class CalcActivity : NordActivity() {
    override val appTitle = "Rechner"
    private var expr = ""
    private lateinit var exprView: android.widget.TextView
    private lateinit var resView: android.widget.TextView
    private val history get() = Prefs(this).sp.getString("calcHist", "")!!.split("\n").filter { it.isNotBlank() }

    override fun build() {
        action("update") { showHistory() }
        val col = vbox().apply { setPadding(dpi(18), 0, dpi(18), 0) }
        col.addView(android.view.View(this), lp(MATCH, 0, 1f))
        exprView = text("", 34f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.END; maxLines = 3 }
        resView = text("0", 64f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.END; maxLines = 1; setShadowLayer(dpF(18f), 0f, 0f, Nord.alpha(nt.accent, 0x80)) }
        resView.setOnLongClickListener { copy(resView.text.toString()); true }
        col.addView(exprView, lp())
        col.addView(resView, lp().apply { topMargin = dpi(6); bottomMargin = dpi(18) })
        val keys = listOf(
            listOf("C", "( )", "%", "÷"),
            listOf("7", "8", "9", "×"),
            listOf("4", "5", "6", "−"),
            listOf("1", "2", "3", "+"),
            listOf("±", "0", ",", "="),
        )
        for (row in keys) {
            val r = hbox()
            for (k in row) {
                val op = k in listOf("÷", "×", "−", "+", "=")
                val fn = k in listOf("C", "( )", "%", "±")
                val b = text(k, 28f, if (k == "=") 0xFF05060F.toInt() else if (op) nt.accent else Nord.TEXT, if (op) Nord.regular else Nord.light).apply {
                    gravity = Gravity.CENTER
                    background = when { k == "=" -> Nord.pill(this@CalcActivity, nt.accent); fn -> Nord.glass(this@CalcActivity, 100f, 2); else -> Nord.glass(this@CalcActivity, 100f, 1) }
                    setOnClickListener { haptic(); press(k) }
                    if (k == "C") setOnLongClickListener { expr = ""; update(); true }
                    pressable()
                }
                r.addView(b, LinearLayout.LayoutParams(0, dpi(78), 1f).apply { setMargins(dpi(5), dpi(5), dpi(5), dpi(5)) })
            }
            col.addView(r, lp())
        }
        col.addView(android.view.View(this), lp(MATCH, dpi(24)))
        body.addView(col, flp())
        update()
    }

    override fun onInsets(top: Int, bottom: Int) { body.setPadding(0, 0, 0, bottom) }

    private fun press(k: String) {
        when (k) {
            "C" -> expr = expr.dropLast(1).ifEmpty { "" }
            "( )" -> expr += if (expr.count { it == '(' } > expr.count { it == ')' } && expr.lastOrNull()?.let { it.isDigit() || it == ')' } == true) ")" else "("
            "±" -> expr = if (expr.startsWith("-(") && expr.endsWith(")")) expr.drop(2).dropLast(1) else "-($expr)"
            "=" -> {
                val v = Search.calc(norm()) ?: norm().replace(",", ".").toDoubleOrNull()
                if (v != null) {
                    val r = Search.formatNumber(v)
                    Prefs(this).sp.edit().putString("calcHist", (listOf("$expr = $r") + history).take(40).joinToString("\n")).apply()
                    expr = r.replace(".", "")
                    exprView.text = ""
                    resView.text = r
                    return
                }
            }
            "÷" -> op("/"); "×" -> op("*"); "−" -> op("-"); "+" -> op("+")
            "%" -> expr += "%"
            "," -> expr += ","
            else -> expr += k
        }
        update()
    }

    private fun op(o: String) {
        if (expr.isEmpty() && o != "-") return
        if (expr.lastOrNull()?.toString() in listOf("+", "-", "*", "/")) expr = expr.dropLast(1)
        expr += o
    }

    private fun norm() = expr

    private fun update() {
        exprView.text = expr.replace("*", "×").replace("/", "÷").replace("-", "−")
        val v = Search.calc(expr)
        resView.text = if (v != null) Search.formatNumber(v) else if (expr.isEmpty()) "0" else resView.text
    }

    private fun copy(s: String) {
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Ergebnis", s))
        overlay.toast("$s kopiert")
    }

    private fun showHistory() {
        val h = history
        if (h.isEmpty()) { overlay.toast("Noch nichts gerechnet"); return }
        overlay.menu("Verlauf", h.map { line -> line to { expr = line.substringAfter("= ").replace(".", ""); update() } } +
            listOf("Verlauf löschen" to { Prefs(this).sp.edit().remove("calcHist").apply() }))
    }
}

/** Notizen – dieselben wie auf der Heute-Seite */
class NotesActivity : NordActivity() {
    override val appTitle = "Notizen"
    override fun build() {
        action("plus") { edit(-1) }
        if (intent?.action == Intent.ACTION_SEND) intent.getStringExtra(Intent.EXTRA_TEXT)?.let { add(it) }
        render()
    }

    private fun add(s: String) { val n = Prefs(this).notes; n.add(0, s.trim()); Prefs(this).notes = n }

    private fun render() {
        body.removeAllViews()
        val notes = Prefs(this).notes
        if (notes.isEmpty()) { body.addView(empty("Keine Notizen.\nOben auf + tippen.", "notiz"), flp()); return }
        val list = vbox().apply { setPadding(dpi(16), 0, dpi(16), dpi(40)) }
        // zwei Spalten wie Zettel an der Wand
        val cols = hbox().apply { gravity = Gravity.TOP }
        val left = vbox(); val right = vbox()
        cols.addView(left, lp(0, WRAP, 1f).apply { marginEnd = dpi(5) }); cols.addView(right, lp(0, WRAP, 1f).apply { marginStart = dpi(5) })
        notes.forEachIndexed { i, n ->
            val c = card(20f).apply {
                addView(text(n, 15f, Nord.TEXT).apply { maxLines = 10; setLineSpacing(0f, 1.2f) }, lp())
                setOnClickListener { haptic(); edit(i) }
                setOnLongClickListener { haptic(); menu(i, n); true }
                pressable()
            }
            (if (left.childCount <= right.childCount) left else right).addView(c, lp().apply { bottomMargin = dpi(10) })
        }
        list.addView(cols, lp())
        body.addView(ScrollView(this).apply { addView(list); isVerticalScrollBarEnabled = false }, flp())
    }

    private fun menu(i: Int, n: String) = overlay.menu(null, listOf(
        "Bearbeiten" to { edit(i) },
        "Teilen" to { startSafe(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, n), "Teilen")) },
        "Löschen" to { val l = Prefs(this).notes; if (i < l.size) l.removeAt(i); Prefs(this).notes = l; render() },
    ))

    private fun edit(i: Int) {
        val l = Prefs(this).notes
        val init = if (i >= 0 && i < l.size) l[i] else ""
        val box = vbox().apply { setPadding(dpi(18), insetTop + dpi(40), dpi(18), dpi(18)) }
        val et = EditText(this).apply {
            setText(init); setSelection(init.length); textSize = 18f; setTextColor(Nord.TEXT); background = null
            hint = "Was willst du dir merken?"; setHintTextColor(Nord.TEXT_FAINT); gravity = Gravity.TOP; typeface = Nord.light
            setLineSpacing(0f, 1.25f)
        }
        val row = hbox().apply { gravity = Gravity.END }
        row.addView(glassButton("Abbrechen") { overlay.back() }, lp(WRAP, WRAP).apply { marginEnd = dpi(10) })
        row.addView(glassButton("Fertig", nt.accent) {
            val s = et.text.toString().trim(); val n = Prefs(this).notes
            if (i >= 0 && i < n.size) { if (s.isEmpty()) n.removeAt(i) else n[i] = s } else if (s.isNotEmpty()) n.add(0, s)
            Prefs(this).notes = n; overlay.back(); render()
        }, lp(WRAP, WRAP))
        box.addView(row, lp())
        box.addView(et, lp(MATCH, 0, 1f).apply { topMargin = dpi(12) })
        overlay.page(box)
        et.requestFocus()
        et.postDelayed({ getSystemService(android.view.inputmethod.InputMethodManager::class.java).showSoftInput(et, 0) }, 250)
    }
}
