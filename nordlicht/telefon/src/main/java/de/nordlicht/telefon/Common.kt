package de.nordlicht.telefon

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentUris
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Size
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.ImageView
import de.nordlicht.os.*
import java.io.File
import java.util.Locale
import java.util.concurrent.Executors

/** Wer ist das? Name, Kontakt und Bild zu einer Nummer */
data class Caller(val number: String, val name: String?, val contactId: Long, val lookup: String?, val photoUri: String?) {
    val title get() = name ?: Who.pretty(number)
    /** Schlüssel für eigene Anrufer-Fotos: Kontakt, sonst Nummer */
    val key get() = if (contactId > 0) "k$contactId" else "n" + Who.digits(number).takeLast(9)
}

object Who {
    private val cache = HashMap<String, Caller>()

    fun digits(n: String) = n.filter { it.isDigit() || it == '+' }

    /** +49 170 1234567 lesbar gruppieren */
    fun pretty(n: String): String {
        val d = digits(n)
        if (d.isEmpty()) return "Unbekannt"
        return when {
            d.startsWith("+") && d.length > 6 -> d.substring(0, 3) + " " + d.substring(3, minOf(6, d.length)) + " " + d.substring(minOf(6, d.length)).chunked(4).joinToString(" ")
            d.length > 6 -> d.substring(0, 4) + " " + d.substring(4).chunked(4).joinToString(" ")
            else -> d
        }
    }

    fun lookup(ctx: Context, number: String?): Caller {
        val n = number ?: ""
        if (n.isBlank()) return Caller("", null, -1, null, null)
        cache[n]?.let { return it }
        var c = Caller(n, null, -1, null, null)
        try {
            ctx.contentResolver.query(Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(n)),
                arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME, ContactsContract.PhoneLookup._ID, ContactsContract.PhoneLookup.LOOKUP_KEY, ContactsContract.PhoneLookup.PHOTO_URI),
                null, null, null)?.use { cur -> if (cur.moveToFirst()) c = Caller(n, cur.getString(0), cur.getLong(1), cur.getString(2), cur.getString(3)) }
        } catch (_: Exception) {}
        cache[n] = c
        return c
    }

    fun clear() = cache.clear()

    /** Kontakt-Liste für Suche und Favoriten */
    data class Entry(val id: Long, val name: String, val number: String, val label: String, val starred: Boolean, val photo: String?)

    fun all(ctx: Context): List<Entry> {
        val out = ArrayList<Entry>()
        try {
            ctx.contentResolver.query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, arrayOf(
                ContactsContract.CommonDataKinds.Phone.CONTACT_ID, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.LABEL,
                ContactsContract.CommonDataKinds.Phone.STARRED, ContactsContract.CommonDataKinds.Phone.PHOTO_THUMBNAIL_URI),
                null, null, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " COLLATE LOCALIZED ASC")?.use { c ->
                while (c.moveToNext()) out += Entry(c.getLong(0), c.getString(1) ?: "?", c.getString(2) ?: "",
                    ContactsContract.CommonDataKinds.Phone.getTypeLabel(ctx.resources, c.getInt(3), c.getString(4)).toString(), c.getInt(5) == 1, c.getString(6))
            }
        } catch (_: Exception) {}
        return out.distinctBy { it.id.toString() + digits(it.number).takeLast(9) }
    }

    /** Wähltasten-Suche: Ziffern passen zu Nummer oder zu Buchstaben (2=ABC …) */
    private val t9 = mapOf('a' to '2', 'b' to '2', 'c' to '2', 'ä' to '2', 'd' to '3', 'e' to '3', 'f' to '3', 'g' to '4', 'h' to '4', 'i' to '4',
        'j' to '5', 'k' to '5', 'l' to '5', 'm' to '6', 'n' to '6', 'o' to '6', 'ö' to '6', 'p' to '7', 'q' to '7', 'r' to '7', 's' to '7', 'ß' to '7',
        't' to '8', 'u' to '8', 'v' to '8', 'ü' to '8', 'w' to '9', 'x' to '9', 'y' to '9', 'z' to '9')
    fun t9(name: String) = name.lowercase().map { t9[it] ?: if (it.isDigit()) it else ' ' }.joinToString("")
    fun matches(e: Entry, typed: String): Boolean {
        if (typed.isEmpty()) return false
        if (digits(e.number).contains(typed)) return true
        return t9(e.name).split(' ').any { it.startsWith(typed) } || t9(e.name).replace(" ", "").startsWith(typed)
    }

    fun contactPhoto(ctx: Context, contactId: Long, big: Boolean): Bitmap? = try {
        val base = ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, contactId)
        val u = if (big) Uri.withAppendedPath(base, ContactsContract.Contacts.Photo.DISPLAY_PHOTO) else Uri.withAppendedPath(base, ContactsContract.Contacts.Photo.CONTENT_DIRECTORY)
        ctx.contentResolver.openInputStream(u)?.use { BitmapFactory.decodeStream(it) }
    } catch (_: Exception) { null }
}

/** Eigene Anrufer-Fotos: beliebig viele pro Kontakt, groß über das ganze Display */
object CallerPhotos {
    private fun dir(ctx: Context, key: String) = File(ctx.filesDir, "anrufer/$key")

    fun list(ctx: Context, c: Caller): List<File> = dir(ctx, c.key).listFiles()?.filter { it.name.endsWith(".jpg") }?.sortedBy { it.name } ?: emptyList()

    /** Alle Bilder zum Anzeigen: eigene Fotos, sonst das große Kontaktbild */
    fun bitmaps(ctx: Context, c: Caller, maxSide: Int = 1600): List<Bitmap> {
        val own = list(ctx, c).mapNotNull { decode(it, maxSide) }
        if (own.isNotEmpty()) return own
        if (c.contactId > 0) Who.contactPhoto(ctx, c.contactId, true)?.let { return listOf(it) }
        return emptyList()
    }

    fun add(ctx: Context, c: Caller, src: Uri): Boolean = try {
        val d = dir(ctx, c.key).apply { mkdirs() }
        val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        ctx.contentResolver.openInputStream(src)?.use { BitmapFactory.decodeStream(it, null, opts) }
        var s = 1; while (maxOf(opts.outWidth, opts.outHeight) / (s * 2) >= 1600) s *= 2
        var b = ctx.contentResolver.openInputStream(src)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = s }) }!!
        // Ausrichtung aus dem Foto übernehmen
        val rot = try { ctx.contentResolver.openInputStream(src)?.use { when (android.media.ExifInterface(it).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1)) { 6 -> 90; 3 -> 180; 8 -> 270; else -> 0 } } ?: 0 } catch (_: Exception) { 0 }
        if (rot != 0) b = Bitmap.createBitmap(b, 0, 0, b.width, b.height, android.graphics.Matrix().apply { postRotate(rot.toFloat()) }, true)
        File(d, "${System.currentTimeMillis()}.jpg").outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 90, it) }
        true
    } catch (_: Exception) { false }

    fun remove(f: File) = f.delete()

    fun decode(f: File, maxSide: Int): Bitmap? = try {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.absolutePath, o)
        var s = 1; while (maxOf(o.outWidth, o.outHeight) / (s * 2) >= maxSide) s *= 2
        BitmapFactory.decodeFile(f.absolutePath, BitmapFactory.Options().apply { inSampleSize = s })
    } catch (_: Exception) { null }
}

/** Liest Anrufer und Nachrichten laut vor (deutsche Stimme des Handys) */
object Announcer {
    private var tts: TextToSpeech? = null
    private var ready = false
    private var pending: Pair<String, (() -> Unit)?>? = null
    private val main = Handler(Looper.getMainLooper())
    private var onDone: (() -> Unit)? = null

    fun init(ctx: Context) {
        if (tts != null) return
        tts = TextToSpeech(ctx.applicationContext) { st ->
            ready = st == TextToSpeech.SUCCESS
            if (ready) {
                tts?.language = Locale.GERMAN
                tts?.setSpeechRate(0.95f)
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String?) {}
                    override fun onDone(id: String?) { main.post { onDone?.invoke(); onDone = null } }
                    @Deprecated("Deprecated in Java") override fun onError(id: String?) { main.post { onDone?.invoke(); onDone = null } }
                })
                pending?.let { (t, d) -> speak(ctx, t, ring = true, done = d) }; pending = null
            }
        }
    }

    /** ring = über den Klingelton-Kanal (folgt Klingellautstärke und Lautlos-Schalter) */
    fun speak(ctx: Context, text: String, ring: Boolean, done: (() -> Unit)? = null) {
        init(ctx)
        val t = tts
        if (t == null || !ready) { pending = text to done; return }
        t.setAudioAttributes(AudioAttributes.Builder()
            .setUsage(if (ring) AudioAttributes.USAGE_NOTIFICATION_RINGTONE else AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
        onDone = done
        t.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), "nordlicht")
    }

    fun stop() { pending = null; onDone = null; try { tts?.stop() } catch (_: Exception) {} }

    /** Darf überhaupt Ton kommen? (nicht bei lautlos oder vibrieren) */
    fun audible(ctx: Context) = ctx.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_NORMAL

    /** Nummer zum Vorlesen: Ziffern einzeln */
    fun spokenNumber(n: String) = Who.digits(n).replace("+49", "0").toCharArray().joinToString(" ")
}

object Channels {
    const val RING = "nl_anruf"
    const val CALL = "nl_gespraech"
    const val MISSED = "nl_verpasst"
    const val SMS = "nl_sms"
    fun create(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(RING, "Eingehende Anrufe", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false) })
        nm.createNotificationChannel(NotificationChannel(CALL, "Laufendes Gespräch", NotificationManager.IMPORTANCE_LOW))
        nm.createNotificationChannel(NotificationChannel(MISSED, "Verpasste Anrufe", NotificationManager.IMPORTANCE_DEFAULT))
        nm.createNotificationChannel(NotificationChannel(SMS, "Nachrichten", NotificationManager.IMPORTANCE_HIGH))
    }
}

/** Eigene Fotoauswahl im Nordlicht-Stil (statt der Android-Auswahl) */
object PhotoPicker {
    fun show(act: NordActivity, title: String, onPick: (Uri) -> Unit) {
        val perm = if (android.os.Build.VERSION.SDK_INT >= 33) android.Manifest.permission.READ_MEDIA_IMAGES else android.Manifest.permission.READ_EXTERNAL_STORAGE
        act.needPermission(arrayOf(perm), "Damit du Fotos für den Anrufer aussuchen kannst.") { ok -> if (ok) open(act, title, onPick) }
    }

    private fun open(act: NordActivity, title: String, onPick: (Uri) -> Unit) {
        val uris = ArrayList<Uri>()
        try {
            act.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf(MediaStore.Images.Media._ID), null, null,
                MediaStore.Images.Media.DATE_ADDED + " DESC")?.use { c -> while (c.moveToNext()) uris += ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c.getLong(0)) }
        } catch (_: Exception) {}
        val col = act.vbox().apply { setPadding(0, act.insetTop + act.dpi(20), 0, 0); setBackgroundColor(0xF205060F.toInt()) }
        val head = act.hbox().apply { setPadding(act.dpi(20), 0, act.dpi(12), act.dpi(10)) }
        head.addView(act.text(title, 24f, Nord.TEXT, Nord.thin).oneLine(), lp(0, WRAP, 1f))
        head.addView(GlyphView(act, "x", Nord.TEXT).apply { setPadding(act.dpi(10), act.dpi(10), act.dpi(10), act.dpi(10)); setOnClickListener { act.overlay.back() } }, lp(act.dpi(44), act.dpi(44)))
        col.addView(head)
        if (uris.isEmpty()) { col.addView(act.empty("Keine Fotos auf dem Handy gefunden.", "bild"), lp(MATCH, 0, 1f)); act.overlay.page(col); return }
        val pool = Executors.newFixedThreadPool(3)
        val main = Handler(Looper.getMainLooper())
        val size = act.resources.displayMetrics.widthPixels / 3
        val g = GridView(act).apply {
            numColumns = 3; horizontalSpacing = act.dpi(3); verticalSpacing = act.dpi(3); selector = android.graphics.drawable.ColorDrawable(0)
            setPadding(act.dpi(3), 0, act.dpi(3), act.insetBottom + act.dpi(10)); clipToPadding = false
        }
        g.adapter = object : BaseAdapter() {
            override fun getCount() = uris.size
            override fun getItem(p: Int) = uris[p]
            override fun getItemId(p: Int) = p.toLong()
            override fun getView(p: Int, cv: View?, parent: ViewGroup?): View {
                val iv = (cv as? ImageView) ?: ImageView(act).apply { scaleType = ImageView.ScaleType.CENTER_CROP; layoutParams = android.widget.AbsListView.LayoutParams(MATCH, (size * 1.6f).toInt()) }
                val u = uris[p]; iv.tag = u; iv.setImageDrawable(null)
                pool.execute {
                    val b = try { act.contentResolver.loadThumbnail(u, Size(size, size), null) } catch (_: Exception) { null }
                    main.post { if (iv.tag == u) iv.setImageBitmap(b) }
                }
                return iv
            }
        }
        g.setOnItemClickListener { _, _, p, _ -> preview(act, uris[p]) { act.overlay.back(); act.overlay.back(); onPick(uris[p]) } }
        col.addView(g, lp(MATCH, 0, 1f))
        act.overlay.page(col) { pool.shutdownNow() }
    }

    /** So sieht es beim Anruf aus */
    private fun preview(act: NordActivity, u: Uri, ok: () -> Unit) {
        val f = FrameLayout(act).apply { setBackgroundColor(0xFF000000.toInt()) }
        val iv = ImageView(act).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
        f.addView(iv, flp())
        Thread { val b = try { act.contentResolver.loadThumbnail(u, Size(1600, 1600), null) } catch (_: Exception) { null }; iv.post { iv.setImageBitmap(b) } }.start()
        f.addView(View(act).apply { background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.BOTTOM_TOP, intArrayOf(0xCC000000.toInt(), 0)) }, flp(MATCH, act.dpi(260), Gravity.BOTTOM))
        val bar = act.hbox().apply { setPadding(act.dpi(20), 0, act.dpi(20), act.insetBottom + act.dpi(24)) }
        bar.addView(act.glassButton("Zurück") { act.overlay.back() }, lp(0, WRAP, 1f).apply { marginEnd = act.dpi(12) })
        bar.addView(act.glassButton("Dieses Foto nehmen", NordTheme.current(act).accent) { ok() }, lp(0, WRAP, 1f))
        f.addView(bar, flp(MATCH, WRAP, Gravity.BOTTOM))
        f.addView(act.text("So erscheint es beim Anruf", 14f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER }, flp(MATCH, WRAP, Gravity.TOP).apply { topMargin = act.insetTop + act.dpi(24) })
        act.overlay.page(f)
    }
}

/** Seite „Fotos für <Name>“: anzeigen, hinzufügen, entfernen */
fun NordActivity.callerPhotosPage(c: Caller) {
    val sv = android.widget.ScrollView(this)
    val col = vbox().apply { setPadding(dpi(18), insetTop + dpi(20), dpi(18), insetBottom + dpi(30)) }
    sv.addView(col)
    fun render() {
        col.removeAllViews()
        val head = hbox()
        head.addView(text("Fotos für ${c.title}", 24f, Nord.TEXT, Nord.thin).oneLine(), lp(0, WRAP, 1f))
        head.addView(GlyphView(this, "x", Nord.TEXT).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { this@callerPhotosPage.overlay.back() } }, lp(dpi(44), dpi(44)))
        col.addView(head)
        col.addView(text("Erscheinen beim Anruf groß über das ganze Display. Bei mehreren wechseln sie sich ab.", 13f, Nord.TEXT_DIM, Nord.light).apply { setLineSpacing(0f, 1.2f) }, lp().apply { bottomMargin = dpi(10) })
        col.addView(glassButton("Anruf-Vorschau mit Ansage", nt.accent) {
            startActivity(android.content.Intent(this, CallActivity::class.java).putExtra("vorschau", c.number).putExtra("ansage", true))
        }, lp(WRAP, WRAP).apply { bottomMargin = dpi(14) })
        val files = CallerPhotos.list(this, c)
        var row: android.widget.LinearLayout? = null
        val w = (resources.displayMetrics.widthPixels - dpi(36 + 16)) / 3
        (files.map<File, File?> { it } + listOf(null)).forEachIndexed { i, f ->
            if (i % 3 == 0) { row = hbox(); col.addView(row, lp().apply { bottomMargin = dpi(8) }) }
            val cell: View = if (f == null) vbox().apply {
                gravity = Gravity.CENTER; background = Nord.glass(this@callerPhotosPage, 18f, 1)
                addView(GlyphView(this@callerPhotosPage, "plus", nt.accent), lp(dpi(34), dpi(34)))
                addView(text("Foto\nhinzufügen", 12f, Nord.TEXT_DIM).apply { gravity = Gravity.CENTER }, lp(WRAP, WRAP))
                setOnClickListener { haptic(); PhotoPicker.show(this@callerPhotosPage, "Foto für ${c.title}") { u ->
                    Thread { val ok = CallerPhotos.add(this@callerPhotosPage, c, u); post { if (ok) { this@callerPhotosPage.overlay.toast("Foto gespeichert"); render() } else this@callerPhotosPage.overlay.toast("Foto ging nicht") } }.start()
                } }
            } else ImageView(this).apply {
                scaleType = ImageView.ScaleType.CENTER_CROP; clipToOutline = true; background = Nord.glass(this@callerPhotosPage, 18f, 1)
                Thread { val b = CallerPhotos.decode(f, 400); post { setImageBitmap(b) } }.start()
                setOnClickListener { this@callerPhotosPage.overlay.confirm("Foto entfernen?", "Das Foto wird nicht mehr beim Anruf gezeigt.", "Entfernen") { CallerPhotos.remove(f); render() } }
            }
            row!!.addView(cell, lp(w, (w * 1.6f).toInt()).apply { if (i % 3 != 2) marginEnd = dpi(8) })
        }
    }
    render()
    overlay.page(sv)
}
