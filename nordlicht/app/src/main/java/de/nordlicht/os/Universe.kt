package de.nordlicht.os

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import android.provider.ContactsContract
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView

/**
 * „Universum“: alle Apps, Suche über Apps, Kontakte, Befehle und Rechner.
 * Nach oben wischen öffnet, nach unten wischen (ganz oben) schließt.
 */
@SuppressLint("ViewConstructor")
class Universe(private val act: HomeActivity) : FrameLayout(act) {
    private val ctx: Context = act
    private val search = EditText(ctx)
    private val tabs = ctx.hbox()
    private val list = ctx.vbox()
    val scroll = object : ScrollView(ctx) {
        // Am Anfang nach unten ziehen oder am Ende weiter wischen schließt die App-Liste.
        // Gilt nur, wenn die Liste beim Aufsetzen schon ganz oben bzw. ganz unten war.
        private var y0 = 0f
        private var atTop = false
        private var atEnd = false
        private var pulling = 0
        private var cancelled = false
        override fun dispatchTouchEvent(e: MotionEvent): Boolean {
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { y0 = e.rawY; atTop = !canScrollVertically(-1); atEnd = !canScrollVertically(1); pulling = 0; cancelled = false }
                MotionEvent.ACTION_MOVE -> {
                    val dy = e.rawY - y0
                    if (pulling == 0 && atTop && dy > dp(12f)) pulling = 1
                    if (pulling == 0 && atEnd && dy < -dp(12f)) pulling = -1
                    if (pulling != 0 && !cancelled) { cancelled = true; super.dispatchTouchEvent(MotionEvent.obtain(e).apply { action = MotionEvent.ACTION_CANCEL }) }
                    if (pulling != 0) {
                        val d = if (pulling == 1) dy.coerceAtLeast(0f) else dy.coerceAtMost(0f)
                        translationY = d * 0.45f; alpha = 1f - (kotlin.math.abs(d) / dp(400f)).coerceAtMost(0.5f)
                        if (kotlin.math.abs(d) > dp(110f)) {
                            pulling = 0; translationY = 0f; alpha = 1f; haptic(); act.closeUniverse()
                            return true
                        }
                        return true
                    }
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (pulling != 0) {
                    pulling = 0; animate().translationY(0f).alpha(1f).setDuration(180).start()
                    return true
                }
            }
            return super.dispatchTouchEvent(e)
        }
    }
    private val index = LetterIndex(ctx)
    private var mode = "alle"
    private val sectionTops = HashMap<Char, View>()
    var isOpen = false
        private set

    init {
        setBackgroundColor(0x80020410.toInt())
        val col = ctx.vbox()
        val top = ctx.hbox().apply { background = Nord.glass(ctx, 100f, 1); setPadding(dpi(18), dpi(4), dpi(10), dpi(4)) }
        top.addView(GlyphView(ctx, "suche", Nord.TEXT_DIM), lp(dpi(20), dpi(20)))
        search.apply {
            hint = "Apps, Kontakte, Rechnen, Befehle …"
            setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f; typeface = Nord.light
            background = null; setPadding(dpi(12), dpi(12), dpi(6), dpi(12))
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            imeOptions = EditorInfo.IME_ACTION_GO
            setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_GO) { firstResult(); true } else false }
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun afterTextChanged(s: Editable?) { render() }
            })
        }
        top.addView(search, lp(0, WRAP, 1f))
        val clear = GlyphView(ctx, "x", Nord.TEXT_DIM).apply { setOnClickListener { search.setText("") } }
        top.addView(clear, lp(dpi(36), dpi(36)))
        col.addView(top, lp().apply { setMargins(dpi(16), 0, dpi(16), 0) })

        for ((id, label) in listOf("alle" to "Alle", "gruppen" to "Gruppen", "oft" to "Oft benutzt")) {
            val t = ctx.text(label, 14f, Nord.TEXT_DIM, Nord.medium).apply {
                tag = id; gravity = Gravity.CENTER
                setPadding(dpi(16), dpi(8), dpi(16), dpi(8))
                setOnClickListener { haptic(); mode = id; render() }
            }
            tabs.addView(t, lp(WRAP, WRAP).apply { marginEnd = dpi(6) })
        }
        col.addView(tabs, lp().apply { setMargins(dpi(16), dpi(12), dpi(16), dpi(4)) })
        scroll.isVerticalScrollBarEnabled = false
        scroll.addView(list, LayoutParams(MATCH, WRAP))
        scroll.clipToPadding = false
        col.addView(scroll, lp(MATCH, 0, 1f))
        addView(col, flp())
        index.onLetter = { ch -> sectionTops[ch]?.let { scroll.smoothScrollTo(0, it.top) } }
        addView(index, flp(dpi(28), MATCH, Gravity.END).apply { topMargin = dpi(140); bottomMargin = dpi(80) })
        visibility = GONE
    }

    fun applyInsets(top: Int, bottom: Int) {
        setPadding(0, top + dpi(40), 0, 0)
        scroll.setPadding(0, 0, 0, bottom + dpi(20))
    }

    fun open(withKeyboard: Boolean) {
        isOpen = true
        visibility = VISIBLE
        search.setText("")
        mode = "alle"
        render()
        scroll.scrollTo(0, 0)
        translationY = height.toFloat().coerceAtLeast(dp(400f)); alpha = 0f
        animate().translationY(0f).alpha(1f).setDuration(320).setInterpolator(android.view.animation.DecelerateInterpolator(2.2f)).start()
        if (withKeyboard) {
            search.requestFocus()
            search.postDelayed({ ctx.getSystemService(InputMethodManager::class.java).showSoftInput(search, 0) }, 250)
        }
    }

    fun close() {
        if (!isOpen) return
        isOpen = false
        ctx.getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(windowToken, 0)
        search.clearFocus()
        animate().translationY(height.toFloat()).alpha(0f).setDuration(240).withEndAction { visibility = GONE }.start()
    }

    fun render() {
        val t = NordTheme.current(ctx)
        for (i in 0 until tabs.childCount) {
            val v = tabs.getChildAt(i) as android.widget.TextView
            val on = v.tag == mode
            v.setTextColor(if (on) 0xFF05060F.toInt() else Nord.TEXT_DIM)
            v.background = if (on) Nord.pill(ctx, t.accent) else Nord.glass(ctx, 100f, 0)
        }
        list.removeAllViews(); sectionTops.clear()
        val q = search.text.toString()
        tabs.visibility = if (q.isBlank()) VISIBLE else GONE
        index.visibility = if (q.isBlank() && mode == "alle") VISIBLE else GONE
        if (q.isNotBlank()) { renderSearch(q, t); return }
        val apps = act.apps.visible()
        when (mode) {
            "gruppen" -> for (cat in listOf("Nordlicht") + Apps.CATEGORIES) {
                val inCat = if (cat == "Nordlicht") apps.filter { it.builtin != null } else apps.filter { it.category == cat && it.builtin == null }
                if (inCat.isEmpty()) continue
                list.addView(header(cat, inCat.size), lp())
                grid(inCat, t)
            }
            "oft" -> {
                val f = act.apps.frequent(24)
                if (f.isEmpty()) list.addView(hint("Noch nichts – Apps, die du oft öffnest, sammeln sich hier."), lp())
                else grid(f, t)
            }
            else -> {
                val groups = apps.groupBy { letterOf(it.label) }.toSortedMap()
                index.letters = groups.keys.toList()
                for ((ch, g) in groups) {
                    val h = header(ch.toString(), null)
                    sectionTops[ch] = h
                    list.addView(h, lp())
                    grid(g, t)
                }
            }
        }
    }

    private fun letterOf(s: String): Char {
        val c = Search.norm(s).firstOrNull()?.uppercaseChar() ?: '#'
        return if (c in 'A'..'Z') c else '#'
    }

    private fun header(s: String, n: Int?) = ctx.hbox().apply {
        setPadding(dpi(26), dpi(18), dpi(26), dpi(4))
        addView(ctx.text(s, 13f, NordTheme.current(ctx).accent, Nord.medium).apply { letterSpacing = 0.12f }, lp(WRAP, WRAP))
        if (n != null) addView(ctx.text("  $n", 12f, Nord.TEXT_FAINT), lp(WRAP, WRAP))
    }

    private fun hint(s: String) = ctx.text(s, 14f, Nord.TEXT_FAINT).apply { setPadding(dpi(26), dpi(20), dpi(26), dpi(20)) }

    private fun grid(apps: List<AppEntry>, t: NordTheme) {
        val cols = Prefs(ctx).columns + 1
        var row: LinearLayout? = null
        apps.forEachIndexed { i, a ->
            if (i % cols == 0) { row = ctx.hbox().apply { setPadding(dpi(10), 0, dpi(30), 0) }; list.addView(row, lp().apply { topMargin = dpi(14) }) }
            val cell = AppCell(ctx, a, act.apps, t, 50, true)
            cell.setOnClickListener { it.haptic(); act.launch(a, cell.bounds()) }
            cell.setOnLongClickListener { it.haptic(); act.appMenu(a); true }
            row!!.addView(cell, lp(0, WRAP, 1f))
        }
        val rest = apps.size % cols
        if (rest != 0) repeat(cols - rest) { row?.addView(View(ctx), lp(0, 1, 1f)) }
    }

    // ---------- Suche ----------

    private var firstAction: (() -> Unit)? = null

    private fun firstResult() { firstAction?.invoke() }

    private fun renderSearch(q: String, t: NordTheme) {
        firstAction = null
        // Rechner
        Search.calc(q)?.let { v ->
            val r = Search.formatNumber(v)
            list.addView(resultRow("plus", "= $r", "Ergebnis – antippen zum Kopieren", t) { copy(r) }, rlp())
            firstAction = firstAction ?: { copy(r) }
        }
        // Timer
        Search.timerMinutes(q)?.let { m ->
            val go = { act.startTimer(m) }
            list.addView(resultRow("update", "Timer: $m Minuten", "Startet den Timer der Uhr-App", t, go), rlp())
            firstAction = firstAction ?: go
        }
        // Befehle
        for (c in Search.commands(q)) {
            val (title, sub) = act.commandLabel(c)
            val go = { act.runCommand(c) }
            list.addView(resultRow(act.commandGlyph(c), title, sub, t, go), rlp())
            firstAction = firstAction ?: go
        }
        // Apps
        val apps = act.apps.visible().map { it to maxOf(Search.score(it.label, q), Search.score(it.originalLabel, q) - 50) }
            .filter { it.second > 0 }
            .sortedWith(compareByDescending<Pair<AppEntry, Int>> { it.second }.thenByDescending { Prefs(ctx).usage().optInt(it.first.key) })
            .map { it.first }.take(12)
        if (apps.isNotEmpty()) {
            list.addView(header("Apps", apps.size), lp())
            grid(apps, t)
            firstAction = firstAction ?: { act.launch(apps[0], null) }
        }
        // versteckte Apps finden sich trotzdem
        val hiddenHits = act.apps.all.filter { act.apps.isHidden(it) && Search.score(it.label, q) > 0 }.take(4)
        if (hiddenHits.isNotEmpty()) { list.addView(header("Ausgeblendet", hiddenHits.size), lp()); grid(hiddenHits, t) }
        // Kontakte
        val contacts = contacts(q)
        if (contacts.isNotEmpty()) {
            list.addView(header("Kontakte", contacts.size), lp())
            for ((name, uri, number) in contacts) {
                list.addView(resultRow("info", name, number ?: "Kontakt öffnen", t) {
                    act.startSafe(Intent(Intent.ACTION_VIEW, uri))
                }.apply {
                    if (number != null) addView(GlyphView(ctx, "ton", t.accent).apply {
                        setOnClickListener { haptic(); act.startSafe(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + number))) }
                    }, lp(dpi(40), dpi(40)))
                }, rlp())
            }
        } else if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED && q.length >= 2) {
            list.addView(resultRow("info", "Kontakte mitsuchen", "Einmal erlauben", t) { act.askPermission(Manifest.permission.READ_CONTACTS) }, rlp())
        }
        // Netz
        val web = { act.startSafe(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(q)))) }
        list.addView(header("Im Netz", null), lp())
        list.addView(resultRow("suche", "„$q“ im Netz suchen", null, t, web), rlp())
        if (q.contains('.') && !q.contains(' ')) {
            val url = if (q.startsWith("http")) q else "https://$q"
            list.addView(resultRow("pfeil", url, "Seite öffnen", t) { act.startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }, 0, rlp())
        }
        list.addView(resultRow("notiz", "Als Notiz merken", q, t) {
            val n = Prefs(ctx).notes; n.add(0, q); Prefs(ctx).notes = n
            act.overlay.toast("Notiz gespeichert"); search.setText("")
        }, rlp())
        firstAction = firstAction ?: web
    }

    private fun copy(s: String) {
        val cm = ctx.getSystemService(android.content.ClipboardManager::class.java)
        cm.setPrimaryClip(android.content.ClipData.newPlainText("Ergebnis", s))
        act.overlay.toast("$s kopiert")
    }

    private fun contacts(q: String): List<Triple<String, Uri, String?>> {
        if (q.length < 2 || ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return emptyList()
        val out = ArrayList<Triple<String, Uri, String?>>()
        try {
            val uri = Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_FILTER_URI, Uri.encode(q))
            ctx.contentResolver.query(uri, arrayOf(ContactsContract.Contacts._ID, ContactsContract.Contacts.DISPLAY_NAME, ContactsContract.Contacts.LOOKUP_KEY, ContactsContract.Contacts.HAS_PHONE_NUMBER), null, null, null)?.use { c ->
                while (c.moveToNext() && out.size < 5) {
                    val id = c.getLong(0)
                    var num: String? = null
                    if (c.getInt(3) > 0) ctx.contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                        arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER), ContactsContract.CommonDataKinds.Phone.CONTACT_ID + "=?", arrayOf(id.toString()), null)?.use { p ->
                        if (p.moveToFirst()) num = p.getString(0)
                    }
                    out += Triple(c.getString(1) ?: "?", ContactsContract.Contacts.getLookupUri(id, c.getString(2)), num)
                }
            }
        } catch (_: Exception) {}
        return out
    }

    private fun resultRow(glyph: String, title: String, sub: String?, t: NordTheme, go: () -> Unit): LinearLayout = ctx.hbox().apply {
        background = Nord.glass(ctx, 22f, 0)
        setPadding(dpi(16), dpi(12), dpi(12), dpi(12))
        addView(GlyphView(ctx, glyph, t.accent), lp(dpi(26), dpi(26)))
        val col = ctx.vbox()
        col.addView(ctx.text(title, 16f, Nord.TEXT, Nord.regular).oneLine(), lp())
        if (sub != null) col.addView(ctx.text(sub, 12f, Nord.TEXT_FAINT).oneLine(), lp().apply { topMargin = dpi(3) })
        addView(col, lp(0, WRAP, 1f).apply { marginStart = dpi(14) })
        setOnClickListener { haptic(); go() }
        pressable()
    }

    private fun rlp() = lp().apply { setMargins(dpi(16), dpi(8), dpi(16), 0) }
}

/** Buchstabenleiste am rechten Rand zum schnellen Springen */
class LetterIndex(ctx: Context) : View(ctx) {
    var letters: List<Char> = emptyList()
        set(v) { field = v; invalidate() }
    var onLetter: ((Char) -> Unit)? = null
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = Nord.medium }
    private var active: Char? = null

    override fun onDraw(c: Canvas) {
        if (letters.isEmpty()) return
        val step = height / letters.size.toFloat()
        p.textSize = minOf(step * 0.8f, dp(12f))
        letters.forEachIndexed { i, ch ->
            p.color = if (ch == active) NordTheme.current(context).accent else Nord.TEXT_FAINT
            c.drawText(ch.toString(), width / 2f, step * i + step / 2f + p.textSize / 3f, p)
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (letters.isEmpty()) return false
        parent?.requestDisallowInterceptTouchEvent(true)
        val i = (e.y / (height / letters.size.toFloat())).toInt().coerceIn(0, letters.size - 1)
        val ch = letters[i]
        if (ch != active) { active = ch; haptic(); onLetter?.invoke(ch); invalidate() }
        if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) { active = null; invalidate() }
        return true
    }
}
