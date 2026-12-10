package de.nordlicht.telefon

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.Telephony
import android.telephony.SmsManager
import android.telephony.SubscriptionManager
import java.io.File

/**
 * Bild-Nachrichten (MMS) empfangen: Android meldet nur „da liegt eine MMS“,
 * Nordlicht lädt sie dann über das Mobilnetz und legt sie im Verlauf ab.
 * Zerlegt werden die MMS-Daten (WAP/MMS-Kodierung) hier von Hand.
 */
object Mms {
    private class Reader(val b: ByteArray, var p: Int = 0) {
        fun more() = p < b.size
        fun u8() = b[p++].toInt() and 0xFF
        fun uintvar(): Int { var v = 0; while (true) { val x = u8(); v = (v shl 7) or (x and 0x7F); if (x and 0x80 == 0) return v } }
        /** allgemeiner Wert nach WSP-Regel: Länge, Text oder ein Byte */
        fun value(): ByteArray {
            val x = b[p].toInt() and 0xFF
            return when {
                x <= 30 -> { p++; slice(x) }
                x == 31 -> { p++; val n = uintvar(); slice(n) }
                x in 32..127 -> { val s = p; while (p < b.size && b[p].toInt() != 0) p++; val r = b.copyOfRange(s, p); p++; r }
                else -> { p++; byteArrayOf(x.toByte()) }
            }
        }
        fun slice(n: Int): ByteArray { val r = b.copyOfRange(p, minOf(b.size, p + n)); p += n; return r }
    }

    private fun text(v: ByteArray): String {
        var s = v; if (s.isNotEmpty() && (s[0].toInt() and 0xFF) == 0x7F) s = s.copyOfRange(1, s.size)
        return String(s, Charsets.UTF_8).trimEnd('\u0000')
    }

    /** Text mit möglicher Zeichensatz-Angabe */
    private fun encoded(v: ByteArray): String {
        if (v.isEmpty()) return ""
        val first = v[0].toInt() and 0xFF
        if (first >= 32) return text(v)
        // value-length bereits entfernt → Zeichensatz (1 Byte oder lang), dann Text
        val r = Reader(v)
        val cs = r.u8()
        if (cs <= 30) r.p += cs
        return text(v.copyOfRange(r.p, v.size))
    }

    private fun address(v: ByteArray): String {
        // From: 0x80 + Adresse  oder  0x81 (Adresse einsetzen)
        if (v.isEmpty() || (v[0].toInt() and 0xFF) != 0x80) return ""
        val rest = v.copyOfRange(1, v.size)
        val r = Reader(rest)
        val s = if (rest.isNotEmpty() && (rest[0].toInt() and 0xFF) < 32) encoded(r.value()) else text(rest)
        return s.substringBefore("/TYPE")
    }

    data class Headers(val values: Map<Int, ByteArray>, val bodyStart: Int, val contentType: ByteArray?)

    private fun headers(b: ByteArray): Headers {
        val r = Reader(b); val m = HashMap<Int, ByteArray>(); var ct: ByteArray? = null
        while (r.more()) {
            val f = r.u8()
            if (f < 0x80) { // unbekannter Text-Header: Name und Wert überspringen
                r.p--; r.value(); r.value(); continue
            }
            val v = r.value()
            m.putIfAbsent(f and 0x7F, v)
            if (f and 0x7F == 0x04) { ct = v; break }
        }
        return Headers(m, r.p, ct)
    }

    /** Hinweis „MMS liegt bereit“ → herunterladen lassen */
    fun received(ctx: Context, pdu: ByteArray, sub: Int) {
        val h = headers(pdu)
        if ((h.values[0x0C]?.getOrNull(0)?.toInt()?.and(0xFF)) != 0x82) return // nur m-notification-ind
        val loc = h.values[0x03]?.let { text(it) } ?: return
        val from = h.values[0x09]?.let { address(it) } ?: ""
        val dir = File(ctx.cacheDir, "mms").apply { mkdirs() }
        val name = "mms-${System.currentTimeMillis()}.pdu"
        File(dir, name).createNewFile()
        val uri = Uri.parse("content://de.nordlicht.telefon.mms/$name")
        try { ctx.grantUriPermission("com.android.phone", uri, Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Exception) {}
        val done = PendingIntent.getBroadcast(ctx, name.hashCode(), Intent(ctx, MmsDownloadedReceiver::class.java).putExtra("file", name).putExtra("from", from).putExtra("sub", sub),
            PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val id = if (sub >= 0) sub else SubscriptionManager.getDefaultSmsSubscriptionId()
        val sm = if (android.os.Build.VERSION.SDK_INT >= 31) ctx.getSystemService(SmsManager::class.java).createForSubscriptionId(id) else @Suppress("DEPRECATION") SmsManager.getSmsManagerForSubscriptionId(id)
        sm.downloadMultimediaMessage(ctx, loc, uri, null, done)
    }

    private val WELL_KNOWN = mapOf(0x01 to "text/*", 0x02 to "text/html", 0x03 to "text/plain", 0x1C to "image/*", 0x1D to "image/gif",
        0x1E to "image/jpeg", 0x1F to "image/tiff", 0x20 to "image/png", 0x21 to "image/vnd.wap.wbmp", 0x33 to "application/vnd.wap.multipart.related",
        0x23 to "application/vnd.wap.multipart.mixed", 0x26 to "application/vnd.wap.multipart.alternative")

    private fun mediaType(v: ByteArray): String {
        if (v.size == 1 && (v[0].toInt() and 0xFF) >= 0x80) return WELL_KNOWN[v[0].toInt() and 0x7F] ?: "application/octet-stream"
        if (v.isNotEmpty() && (v[0].toInt() and 0xFF) >= 32) return text(v)
        // value-length-Form: Medientyp am Anfang
        val r = Reader(v); if (!r.more()) return "application/octet-stream"
        val x = v[0].toInt() and 0xFF
        return if (x >= 0x80) WELL_KNOWN[x and 0x7F] ?: "application/octet-stream" else text(r.value())
    }

    data class Part(val type: String, val data: ByteArray)

    /** Heruntergeladene MMS zerlegen und speichern */
    fun store(ctx: Context, pdu: ByteArray, fromHint: String, sub: Int): Pair<String, String>? {
        val h = headers(pdu)
        val from = h.values[0x09]?.let { address(it) }?.ifEmpty { null } ?: fromHint
        val subject = h.values[0x16]?.let { encoded(it) } ?: ""
        val parts = ArrayList<Part>()
        if (h.contentType != null && mediaType(h.contentType).contains("multipart")) {
            val r = Reader(pdu, h.bodyStart)
            val n = r.uintvar()
            repeat(n) {
                if (!r.more()) return@repeat
                val hl = r.uintvar(); val dl = r.uintvar()
                val hdr = r.slice(hl); val data = r.slice(dl)
                parts += Part(mediaType(Reader(hdr).value()), data)
            }
        } else if (h.contentType != null) parts += Part(mediaType(h.contentType), pdu.copyOfRange(h.bodyStart, pdu.size))

        val thread = try { Telephony.Threads.getOrCreateThreadId(ctx, setOf(from)) } catch (_: Exception) { return null }
        val now = System.currentTimeMillis() / 1000
        val mu = ctx.contentResolver.insert(Telephony.Mms.Inbox.CONTENT_URI, ContentValues().apply {
            put("thread_id", thread); put("date", now); put("date_sent", now); put("msg_box", Telephony.Mms.MESSAGE_BOX_INBOX)
            put("read", 0); put("seen", 0); put("m_type", 132); put("ct_t", "application/vnd.wap.multipart.related"); put("v", 18)
            if (subject.isNotEmpty()) put("sub", subject)
            if (sub >= 0) put("sub_id", sub)
        }) ?: return null
        val id = mu.lastPathSegment
        ctx.contentResolver.insert(Uri.parse("content://mms/$id/addr"), ContentValues().apply { put("address", from); put("type", 137); put("charset", 106) })
        var text = subject
        parts.forEachIndexed { i, p ->
            if (p.type == "application/smil") return@forEachIndexed
            val v = ContentValues().apply { put("mid", id); put("ct", p.type); put("cl", "teil$i"); put("seq", 0) }
            if (p.type.startsWith("text/")) {
                val s = String(p.data, Charsets.UTF_8); v.put("text", s); v.put("chset", 106)
                text = if (text.isEmpty()) s else "$text\n$s"
                ctx.contentResolver.insert(Uri.parse("content://mms/$id/part"), v)
            } else {
                val pu = ctx.contentResolver.insert(Uri.parse("content://mms/$id/part"), v) ?: return@forEachIndexed
                ctx.contentResolver.openOutputStream(pu)?.use { it.write(p.data) }
            }
        }
        val label = when {
            parts.any { it.type.startsWith("image/") } && text.isNotBlank() -> "📷 $text"
            parts.any { it.type.startsWith("image/") } -> "📷 Bild"
            parts.any { it.type.startsWith("video/") } -> "🎬 Video"
            else -> text.ifBlank { "Bild-Nachricht" }
        }
        return from to label
    }
}

class MmsDownloadedReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val name = i.getStringExtra("file") ?: return
        val f = File(File(ctx.cacheDir, "mms"), name)
        val ok = resultCode == android.app.Activity.RESULT_OK && f.length() > 0
        val pr = goAsync()
        Thread {
            try {
                if (ok) Mms.store(ctx, f.readBytes(), i.getStringExtra("from") ?: "", i.getIntExtra("sub", -1))?.let { (from, label) ->
                    val thread = SmsStore.threadId(ctx, from)
                    SmsStore.changed()
                    if (MessagesActivity.openThread != thread) SmsStore.notifyIncoming(ctx, from, label, thread)
                } else {
                    val from = i.getStringExtra("from") ?: ""
                    if (from.isNotEmpty()) SmsStore.notifyIncoming(ctx, from, "📷 Bild-Nachricht – konnte nicht geladen werden (mobile Daten an?)", SmsStore.threadId(ctx, from))
                }
            } catch (_: Exception) {}
            f.delete(); pr.finish()
        }.start()
    }
}

/** Ablage, in die Android die heruntergeladene MMS schreibt */
class MmsFileProvider : ContentProvider() {
    override fun onCreate() = true
    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        val f = File(File(context!!.cacheDir, "mms"), uri.lastPathSegment!!.replace("/", ""))
        val m = if (mode.contains('w')) ParcelFileDescriptor.MODE_WRITE_ONLY or ParcelFileDescriptor.MODE_CREATE or ParcelFileDescriptor.MODE_TRUNCATE else ParcelFileDescriptor.MODE_READ_ONLY
        return ParcelFileDescriptor.open(f, m)
    }
    override fun query(u: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?): Cursor? = null
    override fun getType(u: Uri): String? = null
    override fun insert(u: Uri, v: ContentValues?): Uri? = null
    override fun delete(u: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(u: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
