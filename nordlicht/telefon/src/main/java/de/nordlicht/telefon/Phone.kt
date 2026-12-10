package de.nordlicht.telefon

import android.Manifest
import android.app.role.RoleManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.CallLog
import android.telecom.TelecomManager
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.ScrollView
import android.widget.TextView
import de.nordlicht.os.*
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Rundes Foto oder Anfangsbuchstaben */
class Face(ctx: Context, private val accent: Int) : View(ctx) {
    var name = ""; var bmp: Bitmap? = null
        set(v) { field = v; invalidate() }
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val r = minOf(width, height) / 2f; val cx = width / 2f; val cy = height / 2f
        val b = bmp
        if (b != null) {
            val s = maxOf(width.toFloat() / b.width, height.toFloat() / b.height)
            p.shader = android.graphics.BitmapShader(b, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP).apply {
                setLocalMatrix(android.graphics.Matrix().apply { setScale(s, s); postTranslate((width - b.width * s) / 2, (height - b.height * s) / 2) })
            }
            c.drawCircle(cx, cy, r, p); p.shader = null; return
        }
        val hh = (name.hashCode() and 0xFFFF) / 65535f
        p.shader = android.graphics.LinearGradient(0f, 0f, width.toFloat(), height.toFloat(), Nord.mix(accent, 0xFF7A5CFF.toInt(), hh), Nord.mix(0xFF1A2550.toInt(), accent, 0.3f), android.graphics.Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r, p); p.shader = null
        val ini = name.split(" ").filter { it.isNotBlank() && it[0].isLetter() }.take(2).joinToString("") { it.take(1).uppercase() }
        p.color = Nord.TEXT
        if (ini.isEmpty()) { drawGlyph(c, "person", cx, cy, r * 0.5f, p); return }
        p.textSize = r * 0.8f; p.typeface = Nord.light; p.textAlign = Paint.Align.CENTER
        c.drawText(ini, cx, cy - (p.descent() + p.ascent()) / 2, p)
    }
}

/** Gemeinsames für Telefon und Nachrichten */
abstract class TelActivity : NordActivity() {
    protected val main = Handler(Looper.getMainLooper())

    override fun onCreate(b: Bundle?) {
        Prefs(this).syncFromLauncher()
        Channels.create(this)
        super.onCreate(b)
        Updater.schedule(this)
    }

    override fun onResume() {
        super.onResume()
        // bei jedem Öffnen nach Updates sehen
        Updater.checkAndInstall(this) { r ->
            main.post {
                when (r.kind) {
                    Updater.Kind.ERLAUBNIS -> if (!overlay.isOpen) overlay.confirm("Update bereit", r.msg, "Installation erlauben", "Später") {
                        startSafe(Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                    }
                    else -> {}
                }
            }
        }
    }

    fun face(name: String, size: Int): Face = Face(this, nt.accent).apply { this.name = name; layoutParams = LinearLayout.LayoutParams(size, size) }

    fun loadFace(f: Face, c: Caller) = Thread {
        val b = CallerPhotos.list(this, c).firstOrNull()?.let { CallerPhotos.decode(it, 300) } ?: if (c.contactId > 0) Who.contactPhoto(this, c.contactId, false) else null
        main.post { f.bmp = b }
    }.start()

    fun call(number: String) {
        if (number.isBlank()) return
        needPermission(arrayOf(Manifest.permission.CALL_PHONE), "Nordlicht braucht die Erlaubnis zu telefonieren.") { ok ->
            if (!ok) return@needPermission
            try { getSystemService(TelecomManager::class.java).placeCall(Uri.fromParts("tel", number, null), Bundle()) }
            catch (e: SecurityException) { overlay.toast("Anrufen nicht erlaubt") }
        }
    }

    fun sms(number: String) = startActivity(Intent(this, MessagesActivity::class.java).setAction(Intent.ACTION_SENDTO).setData(Uri.parse("smsto:" + Uri.encode(number))))

    fun copy(s: String) {
        getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("Nummer", s)); overlay.toast("Kopiert")
    }

    fun numberMenu(number: String, extra: List<Pair<String, () -> Unit>> = emptyList()) {
        val c = Who.lookup(this, number)
        overlay.menu(c.title, listOf(
            "Anrufen" to { call(number) },
            "Nachricht schreiben" to { sms(number) },
            "Fotos für den Anrufer" to { callerPhotosPage(c) },
        ) + (if (c.contactId > 0) listOf("Kontakt öffnen" to { openContacts() }) else listOf("Als Kontakt speichern" to { saveContact(number) })) +
            listOf("Nummer kopieren" to { copy(number) }) + extra)
    }

    fun openContacts() = startSafe(Intent().setComponent(ComponentName("de.nordlicht.os", "de.nordlicht.os.apps.ContactsActivity")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        Intent(Intent.ACTION_VIEW, android.provider.ContactsContract.Contacts.CONTENT_URI))

    fun saveContact(number: String) {
        overlay.input("Neuer Kontakt", "Name für $number") { name ->
            if (name.isBlank()) return@input
            val ops = arrayListOf(
                android.content.ContentProviderOperation.newInsert(android.provider.ContactsContract.RawContacts.CONTENT_URI)
                    .withValue(android.provider.ContactsContract.RawContacts.ACCOUNT_TYPE, null).withValue(android.provider.ContactsContract.RawContacts.ACCOUNT_NAME, null).build(),
                android.content.ContentProviderOperation.newInsert(android.provider.ContactsContract.Data.CONTENT_URI).withValueBackReference(android.provider.ContactsContract.Data.RAW_CONTACT_ID, 0)
                    .withValue(android.provider.ContactsContract.Data.MIMETYPE, android.provider.ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)
                    .withValue(android.provider.ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, name.trim()).build(),
                android.content.ContentProviderOperation.newInsert(android.provider.ContactsContract.Data.CONTENT_URI).withValueBackReference(android.provider.ContactsContract.Data.RAW_CONTACT_ID, 0)
                    .withValue(android.provider.ContactsContract.Data.MIMETYPE, android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE)
                    .withValue(android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER, number)
                    .withValue(android.provider.ContactsContract.CommonDataKinds.Phone.TYPE, android.provider.ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE).build(),
            )
            try { contentResolver.applyBatch(android.provider.ContactsContract.AUTHORITY, ops); Who.clear(); overlay.toast("$name gespeichert") }
            catch (_: Exception) { overlay.toast("Speichern ging nicht") }
        }
    }

    /** Hinweis-Karte, wenn Nordlicht noch nicht Standard ist */
    fun roleCard(role: String, title: String, why: String): View? {
        val rm = getSystemService(RoleManager::class.java)
        if (!rm.isRoleAvailable(role) || rm.isRoleHeld(role)) return null
        return card().apply {
            addView(text(title, 17f, Nord.TEXT, Nord.medium))
            addView(text(why, 13f, Nord.TEXT_DIM, Nord.light).apply { setLineSpacing(0f, 1.2f) }, lp().apply { topMargin = dpi(4) })
            addView(glassButton("Jetzt festlegen", nt.accent) { requestRole(role) }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })
        }
    }

    fun requestRole(role: String) {
        try { @Suppress("DEPRECATION") startActivityForResult(getSystemService(RoleManager::class.java).createRequestRoleIntent(role), 7) }
        catch (_: Exception) { startSafe(Intent(android.provider.Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)) }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(req: Int, res: Int, data: Intent?) {
        @Suppress("DEPRECATION") super.onActivityResult(req, res, data)
        if (req == 7) { Who.clear(); recreate() }
    }

    /** Einstellungen für Telefon und Nachrichten */
    fun settingsPage() {
        val sv = ScrollView(this)
        val col = vbox().apply { setPadding(dpi(18), insetTop + dpi(20), dpi(18), insetBottom + dpi(30)) }
        sv.addView(col)
        val head = hbox()
        head.addView(text("Einstellungen", 28f, Nord.TEXT, Nord.thin), lp(0, WRAP, 1f))
        head.addView(GlyphView(this, "x", Nord.TEXT).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { this@TelActivity.overlay.back() } }, lp(dpi(44), dpi(44)))
        col.addView(head)
        val p = Prefs(this)
        fun sw(t: String, sub: String, v: Boolean, on: (Boolean) -> Unit) {
            val r = hbox().apply { setPadding(0, dpi(12), 0, dpi(12)) }
            val tv = vbox(); tv.addView(text(t, 16f, Nord.TEXT)); tv.addView(text(sub, 12f, Nord.TEXT_DIM, Nord.light))
            r.addView(tv, lp(0, WRAP, 1f))
            var cur = v
            val dot = text(if (v) "An" else "Aus", 14f, if (v) 0xFF05060F.toInt() else Nord.TEXT, Nord.medium).apply {
                gravity = Gravity.CENTER; setPadding(dpi(16), dpi(7), dpi(16), dpi(7)); background = if (v) Nord.pill(this@TelActivity, nt.accent) else Nord.glass(this@TelActivity, 100f, 1)
            }
            r.addView(dot, lp(WRAP, WRAP))
            r.setOnClickListener { cur = !cur; on(cur); r.haptic(); dot.text = if (cur) "An" else "Aus"; dot.setTextColor(if (cur) 0xFF05060F.toInt() else Nord.TEXT)
                dot.background = if (cur) Nord.pill(this, nt.accent) else Nord.glass(this, 100f, 1) }
            col.addView(r)
        }
        col.addView(text("Anrufe", 13f, nt.accent, Nord.medium), lp().apply { topMargin = dpi(16) })
        sw("Anrufer ansagen", "Name wird beim Klingeln vorgelesen", p.announce) { p.announce = it }
        sw("Großes Anrufer-Foto", "Foto füllt beim Anruf das ganze Display", p.bigPhoto) { p.bigPhoto = it }
        col.addView(glassButton("Ansage testen") { Announcer.speak(this, "Anruf von Robert", ring = true) }, lp(WRAP, WRAP).apply { topMargin = dpi(6) })
        col.addView(text("Nachrichten", 13f, nt.accent, Nord.medium), lp().apply { topMargin = dpi(22) })
        sw("Nachrichten vorlesen", "Neue SMS laut vorlesen (nicht bei lautlos)", p.readSms) { p.readSms = it }
        col.addView(text("Standard-Apps", 13f, nt.accent, Nord.medium), lp().apply { topMargin = dpi(22) })
        val rm = getSystemService(RoleManager::class.java)
        col.addView(glassButton(if (rm.isRoleHeld(RoleManager.ROLE_DIALER)) "Telefon ist Standard ✓" else "Als Standard-Telefon festlegen") { requestRole(RoleManager.ROLE_DIALER) }, lp(WRAP, WRAP).apply { topMargin = dpi(8) })
        col.addView(glassButton(if (rm.isRoleHeld(RoleManager.ROLE_SMS)) "Nachrichten ist Standard ✓" else "Als Standard-SMS-App festlegen") { requestRole(RoleManager.ROLE_SMS) }, lp(WRAP, WRAP).apply { topMargin = dpi(8) })
        col.addView(text("Zurück zu den alten Apps: Systemeinstellungen → Apps → Standard-Apps.", 12f, Nord.TEXT_FAINT, Nord.light), lp().apply { topMargin = dpi(8) })
        col.addView(text("Über", 13f, nt.accent, Nord.medium), lp().apply { topMargin = dpi(22) })
        val ver = text("${Updater.NAME} ${Updater.currentName(this)} – antippen: nach Update suchen", 15f, Nord.TEXT).apply { setPadding(0, dpi(10), 0, dpi(10)) }
        ver.setOnClickListener {
            overlay.toast("Suche nach Updates …")
            Updater.checkAndInstall(this) { r -> main.post {
                when (r.kind) {
                    Updater.Kind.FEHLER -> overlay.confirm("Update nicht möglich", r.msg, "Über Browser installieren", "OK") { startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE))) }
                    Updater.Kind.ERLAUBNIS -> overlay.confirm("Update bereit", r.msg, "Installation erlauben") { startSafe(Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) }
                    else -> overlay.toast(r.msg, 4000)
                }
            } }
        }
        col.addView(ver)
        Updater.status(this)?.let { st ->
            col.addView(text(st, 13f, 0xFFFF8A8A.toInt()), lp())
            col.addView(glassButton("Über Browser installieren") { startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE))) }, lp(WRAP, WRAP).apply { topMargin = dpi(8) })
        }
        overlay.page(sv)
    }
}

/** Telefon: Verlauf, Tasten, Favoriten */
class PhoneActivity : TelActivity() {
    companion object { const val CALL_NOW = "de.nordlicht.telefon.ANRUFEN"; const val KEYPAD = "de.nordlicht.telefon.TASTEN"; const val FAVORITES = "de.nordlicht.telefon.FAVORITEN" }
    override val appTitle = "Telefon"
    private var tab = "verlauf"
    private var typed = ""
    private var contacts: List<Who.Entry> = emptyList()

    data class LogItem(val number: String, val type: Int, val date: Long, val duration: Long, var count: Int, val ids: MutableList<Long>)

    override fun build() {
        action("zahnrad") { settingsPage() }
        handle(intent)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); handle(i) }

    private fun handle(i: Intent?) {
        val num = i?.data?.schemeSpecificPart
        when (i?.action) {
            CALL_NOW -> { if (num != null) call(num); tab = "verlauf" }
            Intent.ACTION_DIAL, Intent.ACTION_VIEW, KEYPAD -> { tab = "tasten"; typed = num?.let { Who.digits(it) } ?: typed }
            FAVORITES -> tab = "favoriten"
        }
    }

    override fun onResume() {
        super.onResume()
        render()
        needPermission(arrayOf(Manifest.permission.READ_CALL_LOG, Manifest.permission.READ_CONTACTS), "Für Anrufliste und Namen deiner Kontakte.") { ok ->
            if (ok) Thread { val c = Who.all(this); main.post { contacts = c; render() } }.start()
        }
    }

    private fun render() {
        body.removeAllViews()
        val col = vbox()
        roleCard(RoleManager.ROLE_DIALER, "Nordlicht als Telefon festlegen", "Dann laufen alle Anrufe über Nordlicht – mit großem Anrufer-Foto und Ansage.")?.let {
            col.addView(it, lp().apply { setMargins(dpi(14), 0, dpi(14), dpi(10)) })
        }
        col.addView(tabs(listOf("verlauf" to "Verlauf", "tasten" to "Tastenfeld", "favoriten" to "Kontakte"), tab) { tab = it; render() },
            lp().apply { setMargins(dpi(16), dpi(2), dpi(16), dpi(10)) })
        val content = FrameLayout(this)
        col.addView(content, lp(MATCH, 0, 1f))
        body.addView(col)
        when (tab) {
            "tasten" -> keypad(content)
            "favoriten" -> favorites(content)
            else -> history(content)
        }
    }

    // ---------- Verlauf ----------
    private fun loadLog(): List<LogItem> {
        val out = ArrayList<LogItem>()
        if (checkSelfPermission(Manifest.permission.READ_CALL_LOG) != android.content.pm.PackageManager.PERMISSION_GRANTED) return out
        try {
            contentResolver.query(CallLog.Calls.CONTENT_URI, arrayOf(CallLog.Calls._ID, CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION),
                null, null, CallLog.Calls.DATE + " DESC")?.use { c ->
                var n = 0
                while (c.moveToNext() && n < 400) {
                    n++
                    val num = c.getString(1) ?: ""; val type = c.getInt(2); val date = c.getLong(3)
                    val last = out.lastOrNull()
                    if (last != null && Who.digits(last.number) == Who.digits(num) && (last.type == CallLog.Calls.MISSED_TYPE) == (type == CallLog.Calls.MISSED_TYPE) &&
                        Agenda0.sameDay(last.date, date)) { last.count++; last.ids += c.getLong(0) }
                    else out += LogItem(num, type, date, c.getLong(4), 1, mutableListOf(c.getLong(0)))
                }
            }
        } catch (_: Exception) {}
        return out
    }

    private fun history(f: FrameLayout) {
        val lv = ListView(this).apply { divider = null; selector = android.graphics.drawable.ColorDrawable(0); clipToPadding = false; setPadding(0, 0, 0, insetBottom + dpi(100)) }
        f.addView(lv, flp())
        f.addView(fab("rechner") { tab = "tasten"; render() }, flp(dpi(64), dpi(64), Gravity.BOTTOM or Gravity.END).apply { setMargins(0, 0, dpi(22), insetBottom + dpi(22)) })
        Thread {
            val items = loadLog()
            main.post {
                if (items.isEmpty()) { f.addView(empty("Noch keine Anrufe.", "telefon"), 0, flp()); return@post }
                lv.adapter = object : BaseAdapter() {
                    override fun getCount() = items.size
                    override fun getItem(i: Int) = items[i]
                    override fun getItemId(i: Int) = i.toLong()
                    override fun getView(i: Int, cv: View?, parent: ViewGroup?): View {
                        val it = items[i]
                        val c = Who.lookup(this@PhoneActivity, it.number)
                        val row = hbox().apply { setPadding(dpi(18), dpi(9), dpi(14), dpi(9)) }
                        val fc = face(c.name ?: "", dpi(46)); loadFace(fc, c)
                        fc.setOnClickListener { _ -> numberMenu(it.number, listOf("Aus dem Verlauf löschen" to { deleteLog(it.ids) })) }
                        row.addView(fc)
                        val t = vbox()
                        val missed = it.type == CallLog.Calls.MISSED_TYPE || it.type == CallLog.Calls.REJECTED_TYPE
                        t.addView(text(c.title + if (it.count > 1) "  (${it.count})" else "", 17f, if (missed) 0xFFFF7A8A.toInt() else Nord.TEXT, Nord.regular).oneLine())
                        val kind = when (it.type) { CallLog.Calls.OUTGOING_TYPE -> "↗ ausgehend"; CallLog.Calls.MISSED_TYPE -> "✕ verpasst"; CallLog.Calls.REJECTED_TYPE -> "✕ abgelehnt"; CallLog.Calls.BLOCKED_TYPE -> "gesperrt"; else -> "↙ eingehend" }
                        t.addView(text(kind + " · " + Agenda0.when_(it.date), 13f, Nord.TEXT_DIM, Nord.light).oneLine())
                        row.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(14) })
                        row.addView(GlyphView(this@PhoneActivity, "nachricht", Nord.TEXT_DIM).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { _ -> sms(it.number) } }, lp(dpi(44), dpi(44)))
                        row.addView(GlyphView(this@PhoneActivity, "telefon", nt.accent).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { _ -> call(it.number) } }, lp(dpi(44), dpi(44)))
                        row.setOnClickListener { _ -> call(it.number) }
                        row.setOnLongClickListener { _ -> numberMenu(it.number, listOf("Aus dem Verlauf löschen" to { deleteLog(it.ids) })); true }
                        return row
                    }
                }
            }
        }.start()
    }

    private fun deleteLog(ids: List<Long>) {
        try { contentResolver.delete(CallLog.Calls.CONTENT_URI, CallLog.Calls._ID + " IN (" + ids.joinToString(",") + ")", null) } catch (_: Exception) { overlay.toast("Löschen ging nicht") }
        render()
    }

    private fun fab(glyph: String, go: () -> Unit) = GlyphView(this, glyph, 0xFF05060F.toInt()).apply {
        background = Nord.pill(this@PhoneActivity, nt.accent); setPadding(dpi(18), dpi(18), dpi(18), dpi(18)); elevation = dpF(6f)
        setOnClickListener { haptic(); go() }
    }

    // ---------- Tastenfeld ----------
    private fun keypad(f: FrameLayout) {
        val col = vbox().apply { setPadding(dpi(24), 0, dpi(24), insetBottom + dpi(16)) }
        val sugg = vbox()
        col.addView(sugg, lp(MATCH, 0, 1f))
        val shown = text("", 36f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER; maxLines = 1; setAutoSizeTextTypeUniformWithConfiguration(18, 36, 1, android.util.TypedValue.COMPLEX_UNIT_SP) }
        val name = text("", 14f, nt.accent, Nord.regular).apply { gravity = Gravity.CENTER }
        col.addView(shown, lp().apply { bottomMargin = dpi(2) })
        col.addView(name, lp().apply { bottomMargin = dpi(14) })
        fun refresh() {
            shown.text = typed
            val matches = if (typed.isEmpty()) emptyList() else contacts.filter { Who.matches(it, typed) }.take(3)
            val exact = contacts.firstOrNull { Who.digits(it.number).endsWith(typed.takeLast(9)) && typed.length >= 6 }
            name.text = exact?.name ?: if (typed.length >= 3 && matches.isEmpty()) "Neue Nummer" else ""
            sugg.removeAllViews()
            sugg.addView(View(this), lp(MATCH, 0, 1f))
            for (m in matches) {
                val r = hbox().apply { setPadding(dpi(6), dpi(6), dpi(6), dpi(6)) }
                val fc = face(m.name, dpi(40)); loadFace(fc, Who.lookup(this@PhoneActivity, m.number))
                r.addView(fc)
                val t = vbox(); t.addView(text(m.name, 16f, Nord.TEXT).oneLine()); t.addView(text(m.number + " · " + m.label, 12f, Nord.TEXT_DIM, Nord.light).oneLine())
                r.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
                r.setOnClickListener { r.haptic(); call(m.number) }
                sugg.addView(r)
            }
        }
        val letters = mapOf('2' to "ABC", '3' to "DEF", '4' to "GHI", '5' to "JKL", '6' to "MNO", '7' to "PQRS", '8' to "TUV", '9' to "WXYZ", '0' to "+", '1' to " ")
        for (row in listOf("123", "456", "789", "*0#")) {
            val r = hbox()
            for (k in row) {
                val key = vbox().apply {
                    gravity = Gravity.CENTER; background = Nord.glass(this@PhoneActivity, 100f, 1)
                    addView(text(k.toString(), 30f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER; includeFontPadding = false })
                    letters[k]?.let { addView(text(it, 10f, Nord.TEXT_DIM, Nord.medium).apply { gravity = Gravity.CENTER; letterSpacing = 0.15f }) }
                    setOnClickListener { haptic(); typed += k; refresh() }
                    if (k == '0') setOnLongClickListener { haptic(); typed += "+"; refresh(); true }
                    pressable()
                }
                r.addView(key, lp(0, dpi(70), 1f).apply { setMargins(dpi(9), dpi(5), dpi(9), dpi(5)) })
            }
            col.addView(r)
        }
        val bottom = hbox().apply { gravity = Gravity.CENTER }
        bottom.addView(GlyphView(this, "nachricht", Nord.TEXT_DIM).apply { setPadding(dpi(16), dpi(16), dpi(16), dpi(16)); setOnClickListener { if (typed.isNotEmpty()) sms(typed) } }, lp(0, dpi(60), 1f))
        bottom.addView(GlyphView(this, "telefon", 0xFF05060F.toInt()).apply {
            background = Nord.pill(this@PhoneActivity, nt.accent); setPadding(dpi(20), dpi(20), dpi(20), dpi(20))
            setOnClickListener {
                haptic()
                if (typed.isEmpty()) { typed = loadLog().firstOrNull { it.type == CallLog.Calls.OUTGOING_TYPE }?.let { Who.digits(it.number) } ?: ""; refresh() } // Wahlwiederholung
                else call(typed)
            }
        }, lp(dpi(76), dpi(76)).apply { setMargins(dpi(20), 0, dpi(20), 0) })
        bottom.addView(text("⌫", 26f, Nord.TEXT_DIM, Nord.light).apply {
            gravity = Gravity.CENTER
            setOnClickListener { haptic(); typed = typed.dropLast(1); refresh() }
            setOnLongClickListener { typed = ""; refresh(); true }
        }, lp(0, dpi(60), 1f))
        col.addView(bottom, lp(MATCH, dpi(96)))
        f.addView(col, flp())
        refresh()
    }

    // ---------- Favoriten und Kontakte ----------
    private fun favorites(f: FrameLayout) {
        val sv = ScrollView(this).apply { clipToPadding = false; setPadding(0, 0, 0, insetBottom + dpi(20)); isVerticalScrollBarEnabled = false }
        val col = vbox().apply { setPadding(dpi(14), 0, dpi(14), 0) }
        sv.addView(col)
        val search = EditText(this).apply {
            hint = "Kontakt suchen"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f; typeface = Nord.light; isSingleLine = true
            background = Nord.glass(this@PhoneActivity, 100f, 1); setPadding(dpi(20), dpi(12), dpi(20), dpi(12))
        }
        col.addView(search, lp().apply { bottomMargin = dpi(12) })
        val favs = contacts.filter { it.starred }.distinctBy { it.id }
        if (favs.isNotEmpty()) {
            col.addView(text("Favoriten", 13f, nt.accent, Nord.medium), lp().apply { bottomMargin = dpi(8); marginStart = dpi(6) })
            var row: LinearLayout? = null
            favs.forEachIndexed { i, e ->
                if (i % 3 == 0) { row = hbox(); col.addView(row, lp().apply { bottomMargin = dpi(12) }) }
                val c = Who.lookup(this, e.number)
                val cell = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
                val fc = face(e.name, dpi(88)); loadFace(fc, c)
                cell.addView(fc)
                cell.addView(text(e.name.substringBefore(' '), 14f, Nord.TEXT).oneLine().apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(6) })
                cell.setOnClickListener { cell.haptic(); call(e.number) }
                cell.setOnLongClickListener { numberMenu(e.number); true }
                row!!.addView(cell, lp(0, WRAP, 1f))
            }
            if (favs.size % 3 != 0) repeat(3 - favs.size % 3) { row!!.addView(View(this), lp(0, 1, 1f)) }
        }
        val listHead = text("Alle Kontakte", 13f, nt.accent, Nord.medium)
        col.addView(listHead, lp().apply { topMargin = dpi(8); bottomMargin = dpi(4); marginStart = dpi(6) })
        val list = vbox()
        col.addView(list)
        fun fill(q: String) {
            list.removeAllViews()
            val n = Search.norm(q)
            val l = if (n.isEmpty()) contacts else contacts.filter { Search.norm(it.name).contains(n) || Who.digits(it.number).contains(q.filter { ch -> ch.isDigit() }.ifEmpty { "§" }) }
            for (e in l.take(300)) {
                val r = hbox().apply { setPadding(dpi(6), dpi(8), dpi(6), dpi(8)) }
                val fc = face(e.name, dpi(42)); if (e.photo != null) loadFace(fc, Who.lookup(this, e.number))
                r.addView(fc)
                val t = vbox(); t.addView(text(e.name, 16f, Nord.TEXT).oneLine()); t.addView(text(e.label + " · " + e.number, 12f, Nord.TEXT_DIM, Nord.light).oneLine())
                r.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
                r.addView(GlyphView(this, "telefon", nt.accent).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { call(e.number) } }, lp(dpi(44), dpi(44)))
                r.setOnClickListener { numberMenu(e.number) }
                list.addView(r)
            }
            if (l.isEmpty()) list.addView(text(if (contacts.isEmpty()) "Keine Kontakte." else "Nichts gefunden.", 14f, Nord.TEXT_DIM).apply { setPadding(dpi(6), dpi(10), 0, 0) })
        }
        search.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: android.text.Editable?) { fill(s.toString()) }
        })
        fill("")
        f.addView(sv, flp())
    }
}

/** Kleine Zeit-Helfer */
object Agenda0 {
    fun sameDay(a: Long, b: Long): Boolean {
        val f = SimpleDateFormat("yyyyMMdd", Locale.GERMAN); return f.format(Date(a)) == f.format(Date(b))
    }
    fun when_(t: Long): String {
        val now = System.currentTimeMillis()
        val hm = SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(t))
        return when {
            sameDay(t, now) -> "heute $hm"
            sameDay(t, now - 86_400_000L) -> "gestern $hm"
            now - t < 6 * 86_400_000L -> SimpleDateFormat("EEEE", Locale.GERMAN).format(Date(t)) + " $hm"
            else -> SimpleDateFormat("d. MMM", Locale.GERMAN).format(Date(t))
        }
    }
}
