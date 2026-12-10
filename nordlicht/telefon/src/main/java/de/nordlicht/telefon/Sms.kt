package de.nordlicht.telefon

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.app.RemoteInput
import android.app.Service
import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.IBinder
import android.provider.Telephony
import android.telephony.SmsManager
import android.telephony.SubscriptionManager

/** Eine Nachricht im Gesprächsverlauf */
data class Msg(val id: Long, val mms: Boolean, val incoming: Boolean, val text: String, val date: Long, val status: Int, val image: Uri? = null)

/** Ein Gespräch in der Liste */
data class Thread2(val id: Long, val addresses: List<String>, val snippet: String, val date: Long, val unread: Boolean)

object SmsStore {
    val listeners = mutableSetOf<() -> Unit>()
    fun changed() = android.os.Handler(android.os.Looper.getMainLooper()).post { listeners.toList().forEach { it() } }

    fun isDefault(ctx: Context) = Telephony.Sms.getDefaultSmsPackage(ctx) == ctx.packageName

    private fun addresses(ctx: Context, ids: String): List<String> {
        val out = ArrayList<String>()
        for (id in ids.split(" ").filter { it.isNotBlank() }) try {
            ctx.contentResolver.query(Uri.parse("content://mms-sms/canonical-address/$id"), null, null, null, null)?.use { c -> if (c.moveToFirst()) out += c.getString(c.getColumnIndexOrThrow("address")) }
        } catch (_: Exception) {}
        return out
    }

    fun threads(ctx: Context): List<Thread2> {
        val out = ArrayList<Thread2>()
        try {
            ctx.contentResolver.query(Uri.parse("content://mms-sms/conversations?simple=true"), arrayOf("_id", "date", "recipient_ids", "snippet", "read"),
                null, null, "date DESC")?.use { c ->
                while (c.moveToNext()) {
                    val addr = addresses(ctx, c.getString(2) ?: "")
                    if (addr.isEmpty()) continue
                    out += Thread2(c.getLong(0), addr, c.getString(3) ?: "", c.getLong(1), c.getInt(4) == 0)
                }
            }
        } catch (_: Exception) {}
        return out
    }

    fun threadId(ctx: Context, address: String): Long = try { Telephony.Threads.getOrCreateThreadId(ctx, address) } catch (_: Exception) { -1 }

    fun messages(ctx: Context, thread: Long): List<Msg> {
        val out = ArrayList<Msg>()
        try {
            ctx.contentResolver.query(Telephony.Sms.CONTENT_URI, arrayOf("_id", "type", "body", "date", "status"), "thread_id=?", arrayOf(thread.toString()), "date ASC")?.use { c ->
                while (c.moveToNext()) {
                    val type = c.getInt(1)
                    out += Msg(c.getLong(0), false, type == Telephony.Sms.MESSAGE_TYPE_INBOX, c.getString(2) ?: "", c.getLong(3),
                        if (type == Telephony.Sms.MESSAGE_TYPE_FAILED) -1 else if (type == Telephony.Sms.MESSAGE_TYPE_OUTBOX || type == Telephony.Sms.MESSAGE_TYPE_QUEUED) 0 else 1)
                }
            }
        } catch (_: Exception) {}
        // Bild-Nachrichten (MMS)
        try {
            ctx.contentResolver.query(Telephony.Mms.CONTENT_URI, arrayOf("_id", "msg_box", "date"), "thread_id=?", arrayOf(thread.toString()), null)?.use { c ->
                while (c.moveToNext()) {
                    val id = c.getLong(0)
                    var text = ""; var img: Uri? = null
                    ctx.contentResolver.query(Uri.parse("content://mms/part"), arrayOf("_id", "ct", "text"), "mid=?", arrayOf(id.toString()), null)?.use { p ->
                        while (p.moveToNext()) {
                            val ct = p.getString(1) ?: ""
                            if (ct == "text/plain") text += (p.getString(2) ?: "")
                            else if (ct.startsWith("image/") && img == null) img = Uri.parse("content://mms/part/" + p.getLong(0))
                        }
                    }
                    out += Msg(id, true, c.getInt(1) == Telephony.Mms.MESSAGE_BOX_INBOX, text, c.getLong(2) * 1000, 1, img)
                }
            }
        } catch (_: Exception) {}
        return out.sortedBy { it.date }
    }

    fun markRead(ctx: Context, thread: Long) {
        if (!isDefault(ctx)) return
        val v = ContentValues().apply { put("read", 1); put("seen", 1) }
        try { ctx.contentResolver.update(Telephony.Sms.CONTENT_URI, v, "thread_id=? AND read=0", arrayOf(thread.toString())) } catch (_: Exception) {}
        try { ctx.contentResolver.update(Telephony.Mms.CONTENT_URI, v, "thread_id=? AND read=0", arrayOf(thread.toString())) } catch (_: Exception) {}
        ctx.getSystemService(NotificationManager::class.java).cancel(noteId(thread))
    }

    fun deleteThread(ctx: Context, thread: Long) {
        try { ctx.contentResolver.delete(Uri.parse("content://mms-sms/conversations/$thread"), null, null) } catch (_: Exception) {}
        changed()
    }

    fun deleteMessage(ctx: Context, m: Msg) {
        try { ctx.contentResolver.delete(Uri.parse((if (m.mms) "content://mms/" else "content://sms/") + m.id), null, null) } catch (_: Exception) {}
        changed()
    }

    fun noteId(thread: Long) = 5000 + (thread % 100000).toInt()

    private fun smsManager(ctx: Context, sub: Int = -1): SmsManager {
        val id = if (sub >= 0) sub else SubscriptionManager.getDefaultSmsSubscriptionId()
        return if (android.os.Build.VERSION.SDK_INT >= 31) ctx.getSystemService(SmsManager::class.java).createForSubscriptionId(id)
        else @Suppress("DEPRECATION") SmsManager.getSmsManagerForSubscriptionId(id)
    }

    /** SMS senden (lange Texte werden automatisch geteilt) und im Verlauf ablegen */
    fun send(ctx: Context, address: String, text: String) {
        val t = text.trim(); if (t.isEmpty() || address.isBlank()) return
        var uri: Uri? = null
        if (isDefault(ctx)) try {
            uri = ctx.contentResolver.insert(Telephony.Sms.CONTENT_URI, ContentValues().apply {
                put("address", address); put("body", t); put("date", System.currentTimeMillis()); put("read", 1); put("seen", 1)
                put("type", Telephony.Sms.MESSAGE_TYPE_OUTBOX); put("thread_id", threadId(ctx, address))
            })
        } catch (_: Exception) {}
        try {
            val sm = smsManager(ctx)
            val parts = sm.divideMessage(t)
            val sent = ArrayList<PendingIntent>()
            for (i in parts.indices) sent += PendingIntent.getBroadcast(ctx, (System.currentTimeMillis() % 100000).toInt() + i,
                Intent(ctx, SmsSentReceiver::class.java).setData(uri).putExtra("last", i == parts.size - 1), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            sm.sendMultipartTextMessage(address, null, parts, sent, null)
        } catch (e: Exception) {
            uri?.let { u -> try { ctx.contentResolver.update(u, ContentValues().apply { put("type", Telephony.Sms.MESSAGE_TYPE_FAILED) }, null, null) } catch (_: Exception) {} }
        }
        changed()
    }

    /** Benachrichtigung mit Antwortfeld, Bild des Absenders, ggf. vorlesen */
    fun notifyIncoming(ctx: Context, address: String, body: String, thread: Long) {
        Channels.create(ctx)
        val c = Who.lookup(ctx, address)
        val me = Person.Builder().setName("Ich").build()
        val pb = Person.Builder().setName(c.title).setKey(c.key)
        CallerPhotos.bitmaps(ctx, c, 300).firstOrNull()?.let { pb.setIcon(Icon.createWithBitmap(it)) }
        val sender = pb.build()
        // bisherige ungelesene dieses Gesprächs mit anzeigen
        val unread = messages(ctx, thread).filter { it.incoming }.takeLast(5)
        val style = Notification.MessagingStyle(me)
        if (unread.none { it.text == body }) style.addMessage(body, System.currentTimeMillis(), sender)
        for (m in unread) style.addMessage(m.text.ifEmpty { "📷 Bild" }, m.date, sender)
        val open = PendingIntent.getActivity(ctx, noteId(thread), Intent(ctx, MessagesActivity::class.java).setAction(MessagesActivity.OPEN_THREAD).putExtra("thread", thread).putExtra("address", address),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val reply = PendingIntent.getBroadcast(ctx, noteId(thread), Intent(ctx, SmsReplyReceiver::class.java).putExtra("address", address).putExtra("thread", thread),
            PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val read = PendingIntent.getBroadcast(ctx, noteId(thread) + 1, Intent(ctx, SmsReplyReceiver::class.java).setAction("gelesen").putExtra("thread", thread),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = Notification.Builder(ctx, Channels.SMS)
            .setSmallIcon(de.nordlicht.os.R.drawable.ic_launcher)
            .setStyle(style).setContentIntent(open).setAutoCancel(true).setCategory(Notification.CATEGORY_MESSAGE)
            .addAction(Notification.Action.Builder(null, "Antworten", reply).addRemoteInput(RemoteInput.Builder("text").setLabel("Antwort").build())
                .setSemanticAction(Notification.Action.SEMANTIC_ACTION_REPLY).build())
            .addAction(Notification.Action.Builder(null, "Gelesen", read).setSemanticAction(Notification.Action.SEMANTIC_ACTION_MARK_AS_READ).build())
            .build()
        try { ctx.getSystemService(NotificationManager::class.java).notify(noteId(thread), n) } catch (_: SecurityException) {}
        if (de.nordlicht.os.Prefs(ctx).readSms && Announcer.audible(ctx) && Calls.list.isEmpty())
            Announcer.speak(ctx, "Nachricht von ${c.name ?: "unbekannt"}: $body", ring = false)
    }
}

/** Neue SMS (nur als Standard-SMS-App) */
class SmsDeliverReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val parts = Telephony.Sms.Intents.getMessagesFromIntent(i) ?: return
        if (parts.isEmpty()) return
        val address = parts[0].displayOriginatingAddress ?: parts[0].originatingAddress ?: return
        val body = parts.joinToString("") { it.displayMessageBody ?: "" }
        val sub = i.getIntExtra("subscription", -1)
        val pr = goAsync()
        Thread {
            try {
                val thread = SmsStore.threadId(ctx, address)
                ctx.contentResolver.insert(Telephony.Sms.Inbox.CONTENT_URI, ContentValues().apply {
                    put("address", address); put("body", body); put("date", System.currentTimeMillis()); put("date_sent", parts[0].timestampMillis)
                    put("read", 0); put("seen", 0); put("type", Telephony.Sms.MESSAGE_TYPE_INBOX); put("thread_id", thread)
                    if (sub >= 0) put("sub_id", sub)
                })
                SmsStore.changed()
                if (MessagesActivity.openThread != thread) SmsStore.notifyIncoming(ctx, address, body, thread)
                else SmsStore.markRead(ctx, thread)
            } catch (_: Exception) {}
            pr.finish()
        }.start()
    }
}

class SmsSentReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val u = i.data ?: return
        if (!i.getBooleanExtra("last", true) && resultCode == android.app.Activity.RESULT_OK) return
        val type = if (resultCode == android.app.Activity.RESULT_OK) Telephony.Sms.MESSAGE_TYPE_SENT else Telephony.Sms.MESSAGE_TYPE_FAILED
        try { ctx.contentResolver.update(u, ContentValues().apply { put("type", type) }, null, null) } catch (_: Exception) {}
        SmsStore.changed()
    }
}

/** Antworten / Gelesen direkt aus der Benachrichtigung */
class SmsReplyReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val thread = i.getLongExtra("thread", -1)
        if (i.action == "gelesen") { SmsStore.markRead(ctx, thread); return }
        val text = RemoteInput.getResultsFromIntent(i)?.getCharSequence("text")?.toString() ?: return
        val address = i.getStringExtra("address") ?: return
        SmsStore.send(ctx, address, text)
        SmsStore.markRead(ctx, thread)
    }
}

/** Bild-Nachrichten (MMS): Hinweis anzeigen und vom Netz holen lassen */
class MmsPushReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val data = i.getByteArrayExtra("data") ?: return
        val pr = goAsync()
        Thread { try { Mms.received(ctx, data, i.getIntExtra("subscription", -1)) } catch (_: Exception) {}; pr.finish() }.start()
    }
}

/** „Mit Nachricht ablehnen“ beim Anruf */
class RespondService : Service() {
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        val to = i?.data?.schemeSpecificPart?.substringBefore('?')
        val text = i?.getStringExtra(Intent.EXTRA_TEXT)
        if (to != null && text != null) SmsStore.send(this, to, text)
        stopSelf(id)
        return START_NOT_STICKY
    }
}
