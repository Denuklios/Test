package de.stellenwerk

import android.app.Activity
import android.app.AlertDialog
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ListView
import de.stellenwerk.Ui.dp
import de.stellenwerk.Ui.eingabe
import de.stellenwerk.Ui.text
import de.stellenwerk.Ui.vbox

/**
 * „Neue Stelle“: eine durchsuchbare Auswahlliste aus früheren Ausschreibungen
 * (mit allen eigenen Angaben und angepasstem Ablauf) und typischen LKN-Stellen.
 */
object NeueStelle {
    private sealed class Zeile {
        class Kopf(val text: String) : Zeile()
        object Frei : Zeile()
        class Frueher(val s: Stelle) : Zeile()
        class Kat(val k: KatalogEintrag) : Zeile()
    }

    fun zeigen(a: Activity, fertig: (Stelle) -> Unit) {
        val store = Store.get(a)
        val fruehere = store.fruehere()
        var dialog: AlertDialog? = null

        fun zeilen(q: String): List<Zeile> {
            val such = q.trim().lowercase()
            fun passt(vararg t: String) = such.isEmpty() || t.any { it.lowercase().contains(such) }
            val f = fruehere.filter { passt(it.titel, it.ort, it.kennziffer) }
            val k = Katalog.lkn.filter { passt(it.titel, it.ort) }
            return buildList {
                add(Zeile.Frei)
                if (f.isNotEmpty()) { add(Zeile.Kopf("Schon mal ausgeschrieben")); f.forEach { add(Zeile.Frueher(it)) } }
                if (k.isNotEmpty()) { add(Zeile.Kopf("Typische Stellen beim LKN.SH")); k.forEach { add(Zeile.Kat(it)) } }
            }
        }

        val adapter = object : BaseAdapter() {
            var daten = zeilen("")
            override fun getCount() = daten.size
            override fun getItem(p: Int) = daten[p]
            override fun getItemId(p: Int) = p.toLong()
            override fun isEnabled(p: Int) = daten[p] !is Zeile.Kopf
            override fun areAllItemsEnabled() = false
            override fun getView(p: Int, convertView: View?, parent: ViewGroup): View = when (val z = daten[p]) {
                is Zeile.Kopf -> a.text(z.text.uppercase(), 12f, Ui.MUTED, bold = true).apply { setPadding(a.dp(20), a.dp(16), a.dp(20), a.dp(4)) }
                is Zeile.Frei -> a.text("✎  Neue Stelle frei eingeben", 16f, Ui.ACCENT, bold = true).apply { setPadding(a.dp(20), a.dp(14), a.dp(20), a.dp(14)) }
                is Zeile.Frueher -> zweizeilig(a, z.s.titel, listOf(z.s.ort, z.s.entgelt, z.s.start?.let { "zuletzt " + Plan.datum(it, true) } ?: "").filter { it.isNotBlank() }.joinToString(" · "))
                is Zeile.Kat -> zweizeilig(a, z.k.titel, listOf(z.k.ort, z.k.entgelt).filter { it.isNotBlank() }.joinToString(" · "))
            }
        }

        val suche = EditText(a).apply { hint = "Suchen, z. B. Wasserbauer"; setSingleLine() }
        val liste = ListView(a).apply { this.adapter = adapter; divider = null }
        suche.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, af: Int) {}
            override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: Editable?) { adapter.daten = zeilen(s.toString()); adapter.notifyDataSetChanged() }
        })
        liste.setOnItemClickListener { _, _, p, _ ->
            dialog?.dismiss()
            when (val z = adapter.daten[p]) {
                is Zeile.Frei -> a.eingabe("Neue Stelle", suche.text.toString(), hint = "z. B. Sachbearbeitung Deichbau (m/w/d)") { t ->
                    if (t.isBlank()) return@eingabe
                    val opts = store.ablaeufe.map { it.name }
                    AlertDialog.Builder(a).setTitle("Welcher Ablauf?").setItems(opts.toTypedArray()) { _, i ->
                        fertig(store.neueStelle(t, KatalogEintrag(t, ablauf = store.ablaeufe[i].id)))
                    }.show()
                }
                is Zeile.Frueher -> fertig(store.neueStelle(z.s.titel, vorbild = z.s))
                is Zeile.Kat -> fertig(store.neueStelle(z.k.titel, z.k))
                is Zeile.Kopf -> {}
            }
        }
        val box = a.vbox(8).apply {
            addView(suche, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                leftMargin = a.dp(12); rightMargin = a.dp(12)
            })
            addView(liste, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, a.dp(440)))
        }
        dialog = AlertDialog.Builder(a).setTitle("Welche Stelle?").setView(box).setNegativeButton("Abbrechen", null).show()
    }

    private fun zweizeilig(a: Activity, t1: String, t2: String) = a.vbox().apply {
        setPadding(a.dp(20), a.dp(10), a.dp(20), a.dp(10))
        addView(a.text(t1, 16f))
        if (t2.isNotBlank()) addView(a.text(t2, 13f, Ui.MUTED))
    }
}
