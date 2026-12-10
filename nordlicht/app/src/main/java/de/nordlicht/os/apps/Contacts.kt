package de.nordlicht.os.apps

import android.Manifest
import android.content.ContentProviderOperation
import android.content.ContentUris
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.ListView
import android.widget.ScrollView
import de.nordlicht.os.*

data class Person(val id: Long, val key: String, val name: String, val photo: String?, val starred: Boolean)

/** Rundes Bild oder Anfangsbuchstaben auf Nordlicht-Farbe */
class Avatar(ctx: android.content.Context, private val accent: Int) : View(ctx) {
    var name = ""; var bmp: Bitmap? = null
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val r = width / 2f
        val b = bmp
        if (b != null) {
            p.shader = android.graphics.BitmapShader(b, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP).apply {
                setLocalMatrix(android.graphics.Matrix().apply { setScale(width.toFloat() / b.width, height.toFloat() / b.height) })
            }
            c.drawCircle(r, r, r, p); p.shader = null; return
        }
        val h = (name.hashCode() and 0xFFFF) / 65535f
        p.shader = android.graphics.LinearGradient(0f, 0f, width.toFloat(), height.toFloat(), Nord.mix(accent, 0xFF7A5CFF.toInt(), h), Nord.mix(0xFF1A2550.toInt(), accent, 0.3f), android.graphics.Shader.TileMode.CLAMP)
        c.drawCircle(r, r, r, p); p.shader = null
        p.color = Nord.TEXT; p.textSize = r * 0.8f; p.typeface = Nord.light; p.textAlign = Paint.Align.CENTER
        val ini = name.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.take(1).uppercase() }.ifEmpty { "?" }
        c.drawText(ini, r, r - (p.descent() + p.ascent()) / 2, p)
    }
}

class ContactsActivity : NordActivity() {
    override val appTitle = "Kontakte"
    private var all: List<Person> = emptyList()
    private var query = ""
    private val main = Handler(Looper.getMainLooper())
    private lateinit var listView: ListView

    override fun build() {
        action("plus") { editNew() }
        val col = vbox()
        val search = EditText(this).apply {
            hint = "Suchen"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f; typeface = Nord.light
            background = Nord.glass(this@ContactsActivity, 100f, 1); setPadding(dpi(20), dpi(12), dpi(20), dpi(12)); isSingleLine = true
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun afterTextChanged(s: Editable?) { query = s.toString(); render() }
            })
        }
        col.addView(search, lp().apply { setMargins(dpi(16), dpi(4), dpi(16), dpi(8)) })
        listView = ListView(this).apply { divider = null; selector = android.graphics.drawable.ColorDrawable(0); clipToPadding = false }
        col.addView(listView, lp(MATCH, 0, 1f))
        body.addView(col)
        listView.setOnItemClickListener { _, _, pos, _ -> (listView.adapter.getItem(pos) as? Person)?.let { detail(it) } }
    }

    override fun onInsets(top: Int, bottom: Int) { listView.setPadding(0, 0, 0, bottom + dpi(10)) }

    override fun onResume() {
        super.onResume()
        needPermission(arrayOf(Manifest.permission.READ_CONTACTS, Manifest.permission.WRITE_CONTACTS), "Nordlicht braucht deine Kontakte, um sie anzuzeigen und zu bearbeiten.") { ok -> if (ok) reload() }
    }

    private fun reload() = Thread {
        val out = ArrayList<Person>()
        try {
            contentResolver.query(ContactsContract.Contacts.CONTENT_URI, arrayOf(ContactsContract.Contacts._ID, ContactsContract.Contacts.LOOKUP_KEY,
                ContactsContract.Contacts.DISPLAY_NAME_PRIMARY, ContactsContract.Contacts.PHOTO_THUMBNAIL_URI, ContactsContract.Contacts.STARRED),
                null, null, ContactsContract.Contacts.DISPLAY_NAME_PRIMARY + " COLLATE LOCALIZED ASC")?.use { c ->
                while (c.moveToNext()) out += Person(c.getLong(0), c.getString(1) ?: "", c.getString(2) ?: "?", c.getString(3), c.getInt(4) == 1)
            }
        } catch (_: Exception) {}
        main.post { all = out; render() }
    }.start()

    private fun photo(uri: String?): Bitmap? = try { uri?.let { contentResolver.openInputStream(Uri.parse(it))?.use { s -> android.graphics.BitmapFactory.decodeStream(s) } } } catch (_: Exception) { null }

    private fun render() {
        val q = Search.norm(query)
        val list = if (q.isEmpty()) all else all.filter { Search.norm(it.name).contains(q) }
        // Einträge: Favoriten oben, dann nach Buchstaben
        val rows = ArrayList<Any>()
        if (q.isEmpty()) { val fav = list.filter { it.starred }; if (fav.isNotEmpty()) { rows += "★ Favoriten"; rows.addAll(fav) } }
        var last = ""
        for (p in list) { val l = p.name.take(1).uppercase(); if (l != last) { rows += l; last = l }; rows += p }
        listView.adapter = object : BaseAdapter() {
            override fun getCount() = rows.size
            override fun getItem(i: Int) = rows[i]
            override fun getItemId(i: Int) = i.toLong()
            override fun getViewTypeCount() = 2
            override fun getItemViewType(i: Int) = if (rows[i] is String) 0 else 1
            override fun isEnabled(i: Int) = rows[i] is Person
            override fun getView(i: Int, cv: View?, parent: ViewGroup?): View {
                val r = rows[i]
                if (r is String) return text(r, 13f, nt.accent, Nord.medium).apply { setPadding(dpi(24), dpi(14), dpi(24), dpi(4)) }
                val p = r as Person
                val row = hbox().apply { setPadding(dpi(20), dpi(8), dpi(20), dpi(8)) }
                val av = Avatar(this@ContactsActivity, nt.accent).apply { name = p.name }
                row.addView(av, lp(dpi(44), dpi(44)))
                row.addView(text(p.name, 17f, Nord.TEXT, Nord.light).oneLine(), lp(0, WRAP, 1f).apply { marginStart = dpi(16) })
                if (p.photo != null) Thread { val b = photo(p.photo); main.post { av.bmp = b; av.invalidate() } }.start()
                return row
            }
        }
        if (all.isEmpty()) listView.emptyView = null
    }

    private fun numbers(id: Long): List<Pair<String, String>> {
        val out = ArrayList<Pair<String, String>>()
        try {
            contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.LABEL),
                ContactsContract.CommonDataKinds.Phone.CONTACT_ID + "=?", arrayOf(id.toString()), null)?.use { c ->
                while (c.moveToNext()) {
                    val label = ContactsContract.CommonDataKinds.Phone.getTypeLabel(resources, c.getInt(1), c.getString(2)).toString()
                    out += c.getString(0) to label
                }
            }
        } catch (_: Exception) {}
        return out.distinctBy { it.first.filter { ch -> ch.isDigit() || ch == '+' } }
    }

    private fun mails(id: Long): List<String> {
        val out = ArrayList<String>()
        try {
            contentResolver.query(ContactsContract.CommonDataKinds.Email.CONTENT_URI, arrayOf(ContactsContract.CommonDataKinds.Email.ADDRESS),
                ContactsContract.CommonDataKinds.Email.CONTACT_ID + "=?", arrayOf(id.toString()), null)?.use { c -> while (c.moveToNext()) out += c.getString(0) }
        } catch (_: Exception) {}
        return out.distinct()
    }

    private fun detail(p: Person) {
        val sv = ScrollView(this)
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(dpi(20), insetTop + dpi(60), dpi(20), insetBottom + dpi(30)) }
        sv.addView(col)
        val av = Avatar(this, nt.accent).apply { name = p.name }
        col.addView(av, lp(dpi(120), dpi(120)))
        Thread {
            val b = try { contentResolver.openInputStream(Uri.withAppendedPath(ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, p.id), ContactsContract.Contacts.Photo.DISPLAY_PHOTO))?.use { android.graphics.BitmapFactory.decodeStream(it) } } catch (_: Exception) { null } ?: photo(p.photo)
            main.post { av.bmp = b; av.invalidate() }
        }.start()
        col.addView(text(p.name, 30f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(14) })
        val nums = numbers(p.id); val mails = mails(p.id)
        // Schnellknöpfe
        val quick = hbox().apply { gravity = Gravity.CENTER }
        fun q(glyph: String, label: String, go: () -> Unit) = vbox().apply {
            gravity = Gravity.CENTER; background = Nord.glass(this@ContactsActivity, 22f, 1); setPadding(0, dpi(12), 0, dpi(10))
            addView(GlyphView(this@ContactsActivity, glyph, nt.accent), lp(dpi(28), dpi(28)))
            addView(text(label, 12f, Nord.TEXT_DIM, Nord.regular), lp(WRAP, WRAP).apply { topMargin = dpi(4) })
            setOnClickListener { haptic(); go() }
        }
        val first = nums.firstOrNull()?.first
        if (first != null) {
            quick.addView(q("telefon", "Anrufen") { call(first) }, lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
            quick.addView(q("nachricht", "Nachricht") { sms(first) }, lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        }
        if (mails.isNotEmpty()) quick.addView(q("info", "Post") { startSafe(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + mails[0]))) }, lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        quick.addView(q("herz", if (p.starred) "Favorit" else "Merken") { star(p) }, lp(0, WRAP, 1f))
        col.addView(quick, lp().apply { topMargin = dpi(24) })
        // Nummern
        if (nums.isNotEmpty() || mails.isNotEmpty()) {
            val card = card()
            for ((n, label) in nums) {
                val r = hbox().apply { setPadding(0, dpi(8), 0, dpi(8)) }
                val t = vbox()
                t.addView(text(n, 18f, Nord.TEXT, Nord.light)); t.addView(text(label, 12f, Nord.TEXT_DIM, Nord.regular))
                r.addView(t, lp(0, WRAP, 1f))
                r.addView(GlyphView(this, "nachricht", Nord.TEXT_DIM).apply { setPadding(dpi(8), dpi(8), dpi(8), dpi(8)); setOnClickListener { sms(n) } }, lp(dpi(42), dpi(42)))
                r.addView(GlyphView(this, "telefon", nt.accent).apply { setPadding(dpi(8), dpi(8), dpi(8), dpi(8)); setOnClickListener { call(n) } }, lp(dpi(42), dpi(42)))
                r.setOnLongClickListener { copy(n); true }
                card.addView(r)
            }
            for (m in mails) card.addView(text(m, 16f, Nord.TEXT, Nord.light).apply { setPadding(0, dpi(10), 0, dpi(10)); setOnClickListener { startSafe(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:$m"))) } })
            col.addView(card, lp().apply { topMargin = dpi(20) })
        }
        col.addView(glassButton("Teilen") {
            startSafe(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, p.name + "\n" + nums.joinToString("\n") { it.first }), "Teilen"))
        }, lp().apply { topMargin = dpi(20) })
        col.addView(glassButton("Löschen") {
            overlay.confirm("Kontakt löschen?", "„${p.name}“ wird von diesem Handy und aus dem Konto gelöscht.", "Löschen") {
                try { contentResolver.delete(ContactsContract.Contacts.getLookupUri(p.id, p.key), null, null) } catch (_: Exception) {}
                overlay.closeAll(); reload()
            }
        }, lp().apply { topMargin = dpi(10) })
        overlay.page(sv)
    }

    private fun call(n: String) {
        // eigene Telefon-App (Nordlicht Telefon), sonst Wählfeld
        startSafe(Intent("de.nordlicht.telefon.ANRUFEN", Uri.parse("tel:" + Uri.encode(n))).setPackage("de.nordlicht.telefon"),
            Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n))))
    }
    private fun sms(n: String) = startSafe(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(n))).setPackage("de.nordlicht.telefon"), Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(n))))
    private fun copy(s: String) {
        getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("Nummer", s))
        overlay.toast("Kopiert")
    }

    private fun star(p: Person) {
        try {
            contentResolver.update(ContactsContract.Contacts.CONTENT_URI, android.content.ContentValues().apply { put(ContactsContract.Contacts.STARRED, if (p.starred) 0 else 1) },
                ContactsContract.Contacts._ID + "=?", arrayOf(p.id.toString()))
            overlay.toast(if (p.starred) "Kein Favorit mehr" else "Als Favorit gemerkt")
            overlay.closeAll(); reload()
        } catch (_: Exception) { overlay.toast("Ging nicht") }
    }

    private fun editNew() {
        overlay.input("Neuer Kontakt", "Name") { name ->
            if (name.isBlank()) return@input
            overlay.input("Nummer von $name", "Telefonnummer") { nr ->
                val ops = arrayListOf(
                    ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
                        .withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, null).withValue(ContactsContract.RawContacts.ACCOUNT_NAME, null).build(),
                    ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                        .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)
                        .withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, name.trim()).build(),
                )
                if (nr.isNotBlank()) ops += ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                    .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE)
                    .withValue(ContactsContract.CommonDataKinds.Phone.NUMBER, nr.trim())
                    .withValue(ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE).build()
                try { contentResolver.applyBatch(ContactsContract.AUTHORITY, ops); overlay.toast("$name gespeichert"); reload() }
                catch (e: Exception) { overlay.toast("Speichern ging nicht") }
            }
        }
    }
}
