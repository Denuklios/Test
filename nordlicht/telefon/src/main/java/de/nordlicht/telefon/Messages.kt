package de.nordlicht.telefon

import android.Manifest
import android.app.role.RoleManager
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.ScrollView
import de.nordlicht.os.*
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MessagesActivity : TelActivity() {
    companion object {
        const val OPEN_THREAD = "de.nordlicht.telefon.GESPRAECH"
        /** gerade geöffnetes Gespräch (dann keine Benachrichtigung) */
        @Volatile var openThread = -1L
    }
    override val appTitle = "Nachrichten"
    private var threads: List<Thread2> = emptyList()
    private lateinit var list: ListView
    private var chat: ChatView? = null
    private val onChange: () -> Unit = { reload(); chat?.reload() }

    override fun build() {
        action("zahnrad") { settingsPage() }
        action("plus") { compose() }
        val col = vbox()
        col.tag = "liste"
        list = ListView(this).apply { divider = null; selector = android.graphics.drawable.ColorDrawable(0); clipToPadding = false }
        col.addView(list, lp(MATCH, 0, 1f))
        body.addView(col)
        list.setOnItemClickListener { _, _, p, _ -> threads.getOrNull(p)?.let { open(it.id, it.addresses) } }
        list.setOnItemLongClickListener { _, _, p, _ ->
            threads.getOrNull(p)?.let { t ->
                overlay.menu(t.addresses.joinToString(", ") { Who.lookup(this, it).title }, listOf(
                    "Anrufen" to { call(t.addresses[0]) },
                    "Als gelesen markieren" to { SmsStore.markRead(this, t.id); reload() },
                    "Gespräch löschen" to { overlay.confirm("Gespräch löschen?", "Alle Nachrichten mit diesem Kontakt werden gelöscht.", "Löschen") { SmsStore.deleteThread(this, t.id) } },
                ))
            }; true
        }
        handle(intent)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); handle(i) }

    private fun handle(i: Intent?) {
        when (i?.action) {
            OPEN_THREAD -> { val t = i.getLongExtra("thread", -1); val a = i.getStringExtra("address"); if (t >= 0 && a != null) open(t, listOf(a)) }
            Intent.ACTION_SENDTO, Intent.ACTION_SEND, Intent.ACTION_VIEW -> {
                val to = i.data?.schemeSpecificPart?.substringBefore('?')?.split(',', ';')?.map { it.trim() }?.filter { it.isNotEmpty() }
                val body = i.getStringExtra("sms_body") ?: i.getStringExtra(Intent.EXTRA_TEXT)
                if (!to.isNullOrEmpty()) open(SmsStore.threadId(this, to[0]), to, body) else if (body != null) compose(body)
            }
        }
    }

    override fun onInsets(top: Int, bottom: Int) { list.setPadding(0, 0, 0, bottom + dpi(10)) }

    override fun onResume() {
        super.onResume()
        SmsStore.listeners += onChange
        val col = body.findViewWithTag<LinearLayout>("liste")
        col?.findViewWithTag<View>("rolle")?.let { col.removeView(it) }
        roleCard(RoleManager.ROLE_SMS, "Nordlicht für SMS festlegen", "Dann kommen alle SMS hier an – mit Antworten direkt aus der Mitteilung.")?.let {
            it.tag = "rolle"; col?.addView(it, 0, lp().apply { setMargins(dpi(14), 0, dpi(14), dpi(10)) })
        }
        needPermission(arrayOf(Manifest.permission.READ_SMS, Manifest.permission.READ_CONTACTS), "Damit Nordlicht deine Nachrichten anzeigen kann.") { if (it) reload() }
        chat?.reload()
    }

    override fun onPause() { SmsStore.listeners -= onChange; super.onPause() }

    private fun reload() = Thread {
        val t = SmsStore.threads(this)
        main.post { threads = t; render() }
    }.start()

    private fun render() {
        if (threads.isEmpty()) {
            if (body.findViewWithTag<View>("leer") == null) body.addView(empty("Noch keine Nachrichten.\nOben auf + tippen.", "nachricht").apply { tag = "leer" }, flp())
        } else body.findViewWithTag<View>("leer")?.let { body.removeView(it) }
        list.adapter = object : BaseAdapter() {
            override fun getCount() = threads.size
            override fun getItem(i: Int) = threads[i]
            override fun getItemId(i: Int) = threads[i].id
            override fun getView(i: Int, cv: View?, parent: ViewGroup?): View {
                val t = threads[i]
                val c = Who.lookup(this@MessagesActivity, t.addresses[0])
                val row = hbox().apply { setPadding(dpi(18), dpi(10), dpi(18), dpi(10)) }
                val fc = face(c.name ?: "", dpi(50)); loadFace(fc, c)
                row.addView(fc)
                val col = vbox()
                val top = hbox()
                val title = if (t.addresses.size > 1) t.addresses.joinToString(", ") { Who.lookup(this@MessagesActivity, it).title.substringBefore(' ') } else c.title
                top.addView(text(title, 17f, Nord.TEXT, if (t.unread) Nord.medium else Nord.regular).oneLine(), lp(0, WRAP, 1f))
                top.addView(text(Agenda0.when_(t.date).replace("heute ", ""), 12f, if (t.unread) nt.accent else Nord.TEXT_DIM, Nord.light), lp(WRAP, WRAP))
                col.addView(top)
                col.addView(text(t.snippet.ifEmpty { "📷 Bild" }, 14f, if (t.unread) Nord.TEXT else Nord.TEXT_DIM, Nord.light).apply { maxLines = 2; ellipsize = android.text.TextUtils.TruncateAt.END })
                row.addView(col, lp(0, WRAP, 1f).apply { marginStart = dpi(14) })
                if (t.unread) row.addView(View(this@MessagesActivity).apply { background = Nord.pill(this@MessagesActivity, nt.accent) }, lp(dpi(9), dpi(9)).apply { marginStart = dpi(8) })
                return row
            }
        }
    }

    /** Neue Nachricht: Empfänger suchen oder Nummer eingeben */
    private fun compose(text: String? = null) {
        val col = vbox().apply { setPadding(dpi(18), insetTop + dpi(20), dpi(18), 0) }
        val head = hbox()
        head.addView(text("Neue Nachricht", 26f, Nord.TEXT, Nord.thin), lp(0, WRAP, 1f))
        head.addView(GlyphView(this, "x", Nord.TEXT).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { this@MessagesActivity.overlay.back() } }, lp(dpi(44), dpi(44)))
        col.addView(head)
        val to = EditText(this).apply {
            hint = "An: Name oder Nummer"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 17f; typeface = Nord.light; isSingleLine = true
            background = Nord.glass(this@MessagesActivity, 100f, 1); setPadding(dpi(20), dpi(12), dpi(20), dpi(12)); imeOptions = EditorInfo.IME_ACTION_GO
        }
        col.addView(to, lp().apply { topMargin = dpi(12); bottomMargin = dpi(10) })
        val res = vbox()
        val sv = ScrollView(this).apply { addView(res) }
        col.addView(sv, lp(MATCH, 0, 1f))
        var all: List<Who.Entry> = emptyList()
        fun go(number: String) { overlay.back(); open(SmsStore.threadId(this, number), listOf(number), text) }
        fun fill() {
            res.removeAllViews()
            val q = to.text.toString()
            val n = Search.norm(q)
            val digits = q.filter { it.isDigit() || it == '+' }
            if (digits.length >= 3 && digits.length == q.trim().length) res.addView(text("An $q senden", 16f, nt.accent).apply { setPadding(dpi(6), dpi(12), 0, dpi(12)); setOnClickListener { go(q.trim()) } })
            for (e in all.filter { n.isEmpty() || Search.norm(it.name).contains(n) || (digits.isNotEmpty() && Who.digits(it.number).contains(digits)) }.take(60)) {
                val r = hbox().apply { setPadding(dpi(6), dpi(8), dpi(6), dpi(8)) }
                val fc = face(e.name, dpi(40)); if (e.photo != null) loadFace(fc, Who.lookup(this, e.number))
                r.addView(fc)
                val t = vbox(); t.addView(text(e.name, 16f, Nord.TEXT).oneLine()); t.addView(text(e.label + " · " + e.number, 12f, Nord.TEXT_DIM, Nord.light).oneLine())
                r.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
                r.setOnClickListener { go(e.number) }
                res.addView(r)
            }
        }
        to.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: Editable?) { fill() }
        })
        to.setOnEditorActionListener { _, _, _ -> val q = to.text.toString().trim(); if (q.any { it.isDigit() }) go(q); true }
        Thread { val a = Who.all(this); main.post { all = a; fill() } }.start()
        overlay.page(col)
        to.requestFocus()
    }

    /** Gespräch öffnen */
    private fun open(thread: Long, addresses: List<String>, draft: String? = null) {
        val cv = ChatView(this, thread, addresses, draft)
        chat = cv
        openThread = thread
        overlay.page(cv.root) { chat = null; openThread = -1; reload() }
        SmsStore.markRead(this, thread)
    }

    override fun onDestroy() { openThread = -1; super.onDestroy() }
}

/** Chat-Ansicht mit Sprechblasen */
class ChatView(private val act: MessagesActivity, private val thread: Long, private val addresses: List<String>, draft: String?) {
    val root = FrameLayout(act).apply { setBackgroundColor(0xF005060F.toInt()) }
    private val list = ListView(act).apply { divider = null; selector = android.graphics.drawable.ColorDrawable(0); transcriptMode = ListView.TRANSCRIPT_MODE_ALWAYS_SCROLL; isStackFromBottom = true; clipToPadding = false }
    private var msgs: List<Msg> = emptyList()
    private val input: EditText
    private val imgCache = HashMap<Uri, Bitmap?>()
    private val nt = act.nt
    private fun dpi(v: Int) = act.dpi(v)

    init {
        val caller = Who.lookup(act, addresses[0])
        val col = act.vbox()
        val head = act.hbox().apply { setPadding(dpi(8), act.insetTop + dpi(14), dpi(10), dpi(10)); background = Nord.darkGlass(act, 0f) }
        head.addView(GlyphView(act, "pfeil", Nord.TEXT).apply { rotation = 180f; setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { act.overlay.back() } }, lp(dpi(44), dpi(44)))
        val fc = act.face(caller.name ?: "", dpi(40)); act.loadFace(fc, caller)
        head.addView(fc)
        val names = act.vbox()
        names.addView(act.text(if (addresses.size > 1) addresses.joinToString(", ") { Who.lookup(act, it).title.substringBefore(' ') } else caller.title, 18f, Nord.TEXT).oneLine())
        if (caller.name != null && addresses.size == 1) names.addView(act.text(Who.pretty(caller.number), 12f, Nord.TEXT_DIM, Nord.light))
        head.addView(names, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
        head.addView(GlyphView(act, "telefon", nt.accent).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { act.call(addresses[0]) } }, lp(dpi(44), dpi(44)))
        head.addView(GlyphView(act, "punkte", Nord.TEXT).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { act.numberMenu(addresses[0]) } }, lp(dpi(44), dpi(44)))
        col.addView(head)
        col.addView(list, lp(MATCH, 0, 1f))
        val bar = act.hbox().apply { setPadding(dpi(10), dpi(8), dpi(10), dpi(8) + act.insetBottom) }
        input = EditText(act).apply {
            hint = "Nachricht"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f; typeface = Nord.light
            maxLines = 5; background = Nord.glass(act, 24f, 1); setPadding(dpi(18), dpi(11), dpi(18), dpi(11))
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE
            if (draft != null) setText(draft)
        }
        bar.addView(input, lp(0, WRAP, 1f))
        val counter = act.text("", 11f, Nord.TEXT_DIM, Nord.light)
        input.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: Editable?) { val n = s?.length ?: 0; counter.text = if (n > 120) "$n/${if (n > 160) "${(n + 152) / 153} SMS" else "160"}" else "" }
        })
        bar.addView(counter, lp(WRAP, WRAP).apply { marginStart = dpi(4) })
        bar.addView(GlyphView(act, "pfeil", 0xFF05060F.toInt()).apply {
            background = Nord.pill(act, nt.accent); setPadding(dpi(14), dpi(14), dpi(14), dpi(14)); rotation = -90f
            setOnClickListener { send() }
        }, lp(dpi(48), dpi(48)).apply { marginStart = dpi(8) })
        col.addView(bar)
        root.addView(col, flp())
        root.setOnApplyWindowInsetsListener { _, ins ->
            val ime = ins.getInsets(android.view.WindowInsets.Type.ime()).bottom
            bar.setPadding(dpi(10), dpi(8), dpi(10), dpi(8) + maxOf(ime, act.insetBottom)); ins
        }
        reload()
    }

    private fun send() {
        val t = input.text.toString().trim()
        if (t.isEmpty()) return
        root.haptic()
        if (!SmsStore.isDefault(act)) {
            act.needPermission(arrayOf(Manifest.permission.SEND_SMS), "Zum Senden von SMS.") { ok -> if (ok) { for (a in addresses) SmsStore.send(act, a, t); input.setText(""); reload() } }
            return
        }
        for (a in addresses) SmsStore.send(act, a, t)
        input.setText("")
        reload()
    }

    fun reload() = Thread {
        val m = SmsStore.messages(act, thread)
        act.runOnUiThread { msgs = m; render(); SmsStore.markRead(act, thread) }
    }.start()

    private fun render() {
        val day = SimpleDateFormat("EEEE, d. MMMM", Locale.GERMAN); val hm = SimpleDateFormat("HH:mm", Locale.GERMAN)
        list.adapter = object : BaseAdapter() {
            override fun getCount() = msgs.size
            override fun getItem(i: Int) = msgs[i]
            override fun getItemId(i: Int) = i.toLong()
            override fun getView(i: Int, cv: View?, parent: ViewGroup?): View {
                val m = msgs[i]
                val wrap = act.vbox().apply { setPadding(dpi(12), dpi(3), dpi(12), dpi(3)) }
                if (i == 0 || !Agenda0.sameDay(msgs[i - 1].date, m.date))
                    wrap.addView(act.text(day.format(Date(m.date)), 12f, Nord.TEXT_DIM, Nord.medium).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(12); bottomMargin = dpi(8) })
                val bubble = act.vbox().apply {
                    setPadding(dpi(14), dpi(9), dpi(14), dpi(7))
                    background = if (m.incoming) Nord.glass(act, 20f, 2) else Nord.pill(act, Nord.alpha(nt.accent, 0xE6), 20f)
                }
                val fg = if (m.incoming) Nord.TEXT else 0xFF05060F.toInt()
                m.image?.let { u ->
                    val iv = ImageView(act).apply { adjustViewBounds = true; maxHeight = dpi(280); scaleType = ImageView.ScaleType.FIT_CENTER; clipToOutline = true; background = Nord.glass(act, 14f, 0) }
                    bubble.addView(iv, lp(dpi(220), WRAP).apply { bottomMargin = dpi(6) })
                    if (imgCache.containsKey(u)) iv.setImageBitmap(imgCache[u]) else Thread {
                        val b = try { act.contentResolver.openInputStream(u)?.use { android.graphics.BitmapFactory.decodeStream(it, null, android.graphics.BitmapFactory.Options().apply { inSampleSize = 2 }) } } catch (_: Exception) { null }
                        imgCache[u] = b; act.runOnUiThread { iv.setImageBitmap(b) }
                    }.start()
                    iv.setOnClickListener { act.startSafe(Intent(Intent.ACTION_VIEW).setDataAndType(u, "image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)) }
                }
                if (m.text.isNotEmpty()) bubble.addView(act.text(m.text, 16f, fg, Nord.regular).apply { setTextIsSelectable(false); setLineSpacing(0f, 1.15f); autoLinkMask = android.text.util.Linkify.WEB_URLS or android.text.util.Linkify.PHONE_NUMBERS; setLinkTextColor(fg) })
                val st = when (m.status) { -1 -> " · nicht gesendet – antippen"; 0 -> " · wird gesendet"; else -> "" }
                bubble.addView(act.text(hm.format(Date(m.date)) + st, 10f, if (m.status == -1) 0xFFFF4D6A.toInt() else Nord.alpha(fg, 0x99), Nord.light).apply { gravity = Gravity.END }, lp())
                bubble.setOnClickListener { if (m.status == -1) act.overlay.menu("Nicht gesendet", listOf("Nochmal senden" to { SmsStore.deleteMessage(act, m); for (a in addresses) SmsStore.send(act, a, m.text); reload() })) }
                bubble.setOnLongClickListener {
                    act.overlay.menu(null, listOf(
                        "Text kopieren" to { act.copy(m.text) },
                        "Weiterleiten" to { act.startSafe(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, m.text)) },
                        "Vorlesen" to { Announcer.speak(act, m.text, ring = false) },
                        "Löschen" to { SmsStore.deleteMessage(act, m); reload() },
                    )); true
                }
                val row = LinearLayout(act).apply { gravity = if (m.incoming) Gravity.START else Gravity.END }
                row.addView(bubble, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                    if (m.incoming) marginEnd = dpi(60) else marginStart = dpi(60)
                })
                wrap.addView(row, lp())
                return wrap
            }
        }
        list.setSelection(msgs.size - 1)
    }
}
