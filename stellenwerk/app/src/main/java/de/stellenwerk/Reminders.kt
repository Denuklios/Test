package de.stellenwerk

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Build
import java.text.SimpleDateFormat
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.Date
import java.util.Locale

/** Einstellungen */
class Prefs(ctx: Context) {
    val sp: SharedPreferences = ctx.getSharedPreferences("stellenwerk", Context.MODE_PRIVATE)

    /** Uhrzeit der täglichen Erinnerung in Minuten ab Mitternacht */
    var zeit: Int
        get() = sp.getInt("zeit", 7 * 60 + 30)
        set(v) = sp.edit().putInt("zeit", v).apply()

    /** So viele Tage vorher Bescheid geben */
    var vorwarnTage: Int
        get() = sp.getInt("vorwarn", 2)
        set(v) = sp.edit().putInt("vorwarn", v).apply()

    /** Minuten vor einem Gespräch erinnern */
    var terminVorher: Int
        get() = sp.getInt("terminVorher", 60)
        set(v) = sp.edit().putInt("terminVorher", v).apply()

    var wochenende: Boolean
        get() = sp.getBoolean("wochenende", false)
        set(v) = sp.edit().putBoolean("wochenende", v).apply()

    var geplanteTermine: Set<String>
        get() = sp.getStringSet("geplant", emptySet()) ?: emptySet()
        set(v) = sp.edit().putStringSet("geplant", v).apply()
}

object Notif {
    const val CH_FRIST = "fristen"
    const val CH_INFO = "info"
    const val ID_VORSCHAU = 2
    const val ID_UPDATE = 7

    fun channels(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_FRIST, "Fristen & Termine", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Erinnerungen an fällige Schritte und Vorstellungsgespräche"
        })
        nm.createNotificationChannel(NotificationChannel(CH_INFO, "Hinweise", NotificationManager.IMPORTANCE_DEFAULT))
    }

    fun idFuer(stelle: String, schritt: String) = 1000 + ((stelle + "/" + schritt).hashCode() and 0x3FFFFFFF)

    fun oeffnen(ctx: Context, stelleId: String?, req: Int): PendingIntent {
        val i = if (stelleId != null) Intent(ctx, StelleActivity::class.java).putExtra("id", stelleId)
        else Intent(ctx, MainActivity::class.java)
        i.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        return PendingIntent.getActivity(ctx, req, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun zeigen(ctx: Context, id: Int, n: Notification) {
        try { ctx.getSystemService(NotificationManager::class.java).notify(id, n) } catch (_: SecurityException) {}
    }

    fun weg(ctx: Context, id: Int) = ctx.getSystemService(NotificationManager::class.java).cancel(id)

    fun info(ctx: Context, id: Int, titel: String, text: String) {
        channels(ctx)
        zeigen(ctx, id, Notification.Builder(ctx, CH_INFO).setSmallIcon(R.drawable.ic_notif)
            .setContentTitle(titel).setContentText(text).setStyle(Notification.BigTextStyle().bigText(text))
            .setContentIntent(oeffnen(ctx, null, id)).setAutoCancel(true).build())
    }
}

object Reminders {
    const val DAILY = "de.stellenwerk.DAILY"
    const val TERMIN = "de.stellenwerk.TERMIN"
    const val ERLEDIGT = "de.stellenwerk.ERLEDIGT"

    private fun am(ctx: Context) = ctx.getSystemService(AlarmManager::class.java)

    private fun stellen(ctx: Context, at: Long, pi: PendingIntent) {
        val am = am(ctx)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
    }

    fun alles(ctx: Context) {
        Notif.channels(ctx)
        taeglich(ctx)
        termine(ctx)
    }

    /** Nächste tägliche Erinnerung */
    fun taeglich(ctx: Context) {
        val p = Prefs(ctx)
        var t = LocalDate.now().atStartOfDay().plusMinutes(p.zeit.toLong())
        if (!t.isAfter(LocalDateTime.now())) t = t.plusDays(1)
        val at = t.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val pi = PendingIntent.getBroadcast(ctx, 1, Intent(ctx, ReminderReceiver::class.java).setAction(DAILY),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        stellen(ctx, at, pi)
    }

    fun naechsteTaeglich(ctx: Context): String {
        val p = Prefs(ctx)
        val heuteNoch = LocalDate.now().atStartOfDay().plusMinutes(p.zeit.toLong()).isAfter(LocalDateTime.now())
        return (if (heuteNoch) "heute" else "morgen") + " um " + Ui.hm(p.zeit)
    }

    private fun terminIntent(ctx: Context, s: Stelle?, t: Termin?, code: Int): PendingIntent {
        val i = Intent(ctx, ReminderReceiver::class.java).setAction(TERMIN)
        if (s != null && t != null) i.putExtra("stelle", s.id).putExtra("termin", t.id)
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    /** Erinnerung vor jedem kommenden Gespräch */
    fun termine(ctx: Context) {
        val p = Prefs(ctx)
        val now = System.currentTimeMillis()
        val neu = mutableSetOf<String>()
        for (s in Store.get(ctx).stellen.filter { !it.archiviert }) for (t in s.termine) {
            val at = t.zeit - p.terminVorher * 60_000L
            if (at <= now) continue
            val code = 100_000 + ((s.id + t.id).hashCode() and 0xFFFFFF)
            stellen(ctx, at, terminIntent(ctx, s, t, code))
            neu += code.toString()
        }
        for (alt in p.geplanteTermine - neu) am(ctx).cancel(terminIntent(ctx, null, null, alt.toInt()))
        p.geplanteTermine = neu
    }

    /** Tägliche Erinnerung: überfällige und heutige Schritte einzeln, kommende als Übersicht. */
    fun tagesErinnerung(ctx: Context, auchAmWochenende: Boolean = false) {
        val p = Prefs(ctx)
        Notif.channels(ctx)
        val heute = Plan.heute()
        if (!auchAmWochenende && !p.wochenende && Plan.istWochenende(heute)) return
        val store = Store.get(ctx)
        val offen = Plan.offen(store.stellen)

        val jetzt = offen.filter { it.tag <= heute }
        for (e in jetzt.take(12)) {
            val id = Notif.idFuer(e.stelle.id, e.schritt.id)
            val titel = (if (e.tag < heute) "⚠ Überfällig: " else "Heute: ") + e.schritt.name
            val text = e.stelle.titel + (if (e.stelle.untertitel().isNotBlank()) " (${e.stelle.untertitel()})" else "") +
                (if (e.tag < heute) " – ${Plan.abstand(e.tag, heute)}" else "")
            val done = PendingIntent.getBroadcast(ctx, id,
                Intent(ctx, ReminderReceiver::class.java).setAction(ERLEDIGT).putExtra("stelle", e.stelle.id).putExtra("schritt", e.schritt.id),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            Notif.zeigen(ctx, id, Notification.Builder(ctx, Notif.CH_FRIST)
                .setSmallIcon(R.drawable.ic_notif).setColor(Ui.ACCENT)
                .setContentTitle(titel).setContentText(text)
                .setStyle(Notification.BigTextStyle().bigText(text + if (e.schritt.hinweis.isNotBlank()) "\n\n" + e.schritt.hinweis else ""))
                .setContentIntent(Notif.oeffnen(ctx, e.stelle.id, id))
                .addAction(Notification.Action.Builder(null, "✓ Erledigt", done).build())
                .setAutoCancel(true).build())
        }

        val bald = offen.filter { it.tag > heute && it.tag <= heute + maxOf(p.vorwarnTage, if (Plan.istWochenende(heute + 1)) 3 else 0) }
        val f = SimpleDateFormat("HH:mm", Locale.GERMANY)
        val morgenStart = LocalDate.ofEpochDay(heute + 1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val gespraeche = store.stellen.filter { !it.archiviert }.flatMap { s -> s.termine.map { s to it } }
            .filter { it.second.zeit in System.currentTimeMillis()..(morgenStart + 86_400_000L) }.sortedBy { it.second.zeit }
        val zeilen = gespraeche.map { (s, t) ->
            (if (t.zeit < morgenStart) "Heute " else "Morgen ") + f.format(Date(t.zeit)) + " · " + t.titel + " – " + s.titel
        } + bald.map { "${Plan.datum(it.tag)} · ${it.schritt.name} – ${it.stelle.titel}" }
        if (zeilen.isNotEmpty()) {
            val style = Notification.InboxStyle()
            zeilen.take(7).forEach { style.addLine(it) }
            if (zeilen.size > 7) style.setSummaryText("+ ${zeilen.size - 7} weitere")
            Notif.zeigen(ctx, Notif.ID_VORSCHAU, Notification.Builder(ctx, Notif.CH_FRIST)
                .setSmallIcon(R.drawable.ic_notif).setColor(Ui.ACCENT)
                .setContentTitle("Demnächst: ${zeilen.size} ${if (zeilen.size == 1) "Punkt" else "Punkte"}")
                .setContentText(zeilen.first()).setStyle(style)
                .setContentIntent(Notif.oeffnen(ctx, null, Notif.ID_VORSCHAU)).setAutoCancel(true).build())
        }
    }

    fun terminErinnerung(ctx: Context, stelleId: String, terminId: String) {
        val s = Store.get(ctx).stelle(stelleId) ?: return
        val t = s.termine.firstOrNull { it.id == terminId } ?: return
        Notif.channels(ctx)
        val f = SimpleDateFormat("HH:mm", Locale.GERMANY)
        val text = s.titel + (if (t.ort.isNotBlank()) " · ${t.ort}" else "") + (if (t.notiz.isNotBlank()) "\n${t.notiz}" else "")
        val id = 50_000 + (t.id.hashCode() and 0xFFFF)
        Notif.zeigen(ctx, id, Notification.Builder(ctx, Notif.CH_FRIST)
            .setSmallIcon(R.drawable.ic_notif).setColor(Ui.GOLD)
            .setContentTitle("${f.format(Date(t.zeit))} Uhr: ${t.titel}")
            .setContentText(text).setStyle(Notification.BigTextStyle().bigText(text))
            .setContentIntent(Notif.oeffnen(ctx, s.id, id)).setAutoCancel(true).build())
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        when (i.action) {
            Reminders.DAILY -> {
                val pending = goAsync()
                Thread {
                    try {
                        Reminders.tagesErinnerung(ctx)
                        Reminders.alles(ctx)
                        // Einmal am Tag nach Updates schauen und, wenn erlaubt, gleich installieren
                        val u = Updater.check(ctx)
                        if (u != null && Updater.canInstall(ctx)) Updater.downloadAndInstall(ctx, u)
                        else if (u != null) Notif.info(ctx, Notif.ID_UPDATE, "Stellenwerk ${u.name} ist da", "App öffnen, um das Update zu installieren.")
                    } finally { pending.finish() }
                }.start()
            }
            Reminders.TERMIN -> {
                Reminders.terminErinnerung(ctx, i.getStringExtra("stelle") ?: return, i.getStringExtra("termin") ?: return)
            }
            Reminders.ERLEDIGT -> {
                val st = Store.get(ctx)
                val s = st.stelle(i.getStringExtra("stelle")) ?: return
                val x = s.schritt(i.getStringExtra("schritt") ?: return) ?: return
                if (x.erledigt == null) { x.erledigt = Plan.heute(); st.save() }
                Notif.weg(ctx, Notif.idFuer(s.id, x.id))
            }
        }
    }
}

class SystemReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        Reminders.alles(ctx)
    }
}
