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

    /** Zweite Erinnerung am Tag (Minuten), -1 = aus */
    var zeit2: Int
        get() = sp.getInt("zeit2", 13 * 60 + 30)
        set(v) = sp.edit().putInt("zeit2", v).apply()

    var anheften: Boolean
        get() = sp.getBoolean("anheften", true)
        set(v) = sp.edit().putBoolean("anheften", v).apply()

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
    const val DAILY2 = "de.stellenwerk.DAILY2"
    const val TERMIN = "de.stellenwerk.TERMIN"
    const val ERLEDIGT = "de.stellenwerk.ERLEDIGT"
    const val SPAETER = "de.stellenwerk.SPAETER"
    const val EINZELN = "de.stellenwerk.EINZELN"
    const val ID_LUECKEN = 3

    private fun am(ctx: Context) = ctx.getSystemService(AlarmManager::class.java)

    private fun stellen(ctx: Context, at: Long, pi: PendingIntent) {
        val am = am(ctx)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
    }

    private fun broadcast(ctx: Context, code: Int, i: Intent) =
        PendingIntent.getBroadcast(ctx, code, i.setClass(ctx, ReminderReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    fun alles(ctx: Context) {
        Notif.channels(ctx)
        taeglich(ctx)
        termine(ctx)
    }

    private fun naechstes(minuten: Int): Long {
        var t = LocalDate.now().atStartOfDay().plusMinutes(minuten.toLong())
        if (!t.isAfter(LocalDateTime.now())) t = t.plusDays(1)
        return t.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    }

    /** Nächste tägliche Erinnerungen (morgens + optional nachmittags) */
    fun taeglich(ctx: Context) {
        val p = Prefs(ctx)
        stellen(ctx, naechstes(p.zeit), broadcast(ctx, 1, Intent(DAILY)))
        val zweite = broadcast(ctx, 4, Intent(DAILY2))
        if (p.zeit2 >= 0) stellen(ctx, naechstes(p.zeit2), zweite) else am(ctx).cancel(zweite)
    }

    fun naechsteTaeglich(ctx: Context): String {
        val p = Prefs(ctx)
        val heuteNoch = LocalDate.now().atStartOfDay().plusMinutes(p.zeit.toLong()).isAfter(LocalDateTime.now())
        return (if (heuteNoch) "heute" else "morgen") + " um " + Ui.hm(p.zeit) + (if (p.zeit2 >= 0) " und " + Ui.hm(p.zeit2) else "")
    }

    private fun terminIntent(ctx: Context, s: Stelle?, t: Termin?, code: Int): PendingIntent {
        val i = Intent(TERMIN)
        if (s != null && t != null) i.putExtra("stelle", s.id).putExtra("termin", t.id)
        return broadcast(ctx, code, i)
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

    /** Eine einzelne Benachrichtigung für einen fälligen oder überfälligen Schritt */
    fun zeigeSchritt(ctx: Context, s: Stelle, x: Schritt, tag: Long, heute: Long = Plan.heute()) {
        val p = Prefs(ctx)
        val id = Notif.idFuer(s.id, x.id)
        val ueber = tag < heute
        val titel = (if (ueber) "⚠ Überfällig: " else "Heute: ") + x.name
        val text = s.titel + (if (s.untertitel().isNotBlank()) " (${s.untertitel()})" else "") + (if (ueber) " – ${Plan.abstand(tag, heute)}" else "")
        val extra = Intent().putExtra("stelle", s.id).putExtra("schritt", x.id)
        val done = broadcast(ctx, id, Intent(extra).setAction(ERLEDIGT))
        val spaeter = broadcast(ctx, id + 1, Intent(extra).setAction(SPAETER))
        Notif.zeigen(ctx, id, Notification.Builder(ctx, Notif.CH_FRIST)
            .setSmallIcon(R.drawable.ic_notif).setColor(if (ueber) Ui.WARN else Ui.ACCENT)
            .setContentTitle(titel).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text + if (x.hinweis.isNotBlank()) "\n\n" + x.hinweis else ""))
            .setContentIntent(Notif.oeffnen(ctx, s.id, id))
            .addAction(Notification.Action.Builder(null, "✓ Erledigt", done).build())
            .addAction(Notification.Action.Builder(null, "⏰ In 1 Std.", spaeter).build())
            .setOngoing(ueber && p.anheften)
            .setAutoCancel(!(ueber && p.anheften)).build())
    }

    /**
     * Tägliche Erinnerung: überfällige und heutige Schritte einzeln (mit „Erledigt“ und „In 1 Std.“),
     * kommende als Übersicht, montags eine Wochenvorschau. nurDringend = zweite Runde am Nachmittag.
     */
    fun tagesErinnerung(ctx: Context, nurDringend: Boolean = false, auchAmWochenende: Boolean = false) {
        val p = Prefs(ctx)
        Notif.channels(ctx)
        val heute = Plan.heute()
        if (!auchAmWochenende && !p.wochenende && Plan.istWochenende(heute)) return
        val store = Store.get(ctx)
        val offen = Plan.offen(store.stellen)

        offen.filter { it.tag <= heute }.take(15).forEach { zeigeSchritt(ctx, it.stelle, it.schritt, it.tag, heute) }
        if (nurDringend) return

        // Fehlende Angaben
        val luecken = store.stellen.filter { !it.archiviert && it.fehlt().isNotEmpty() }
        if (luecken.isNotEmpty()) {
            val txt = luecken.joinToString("\n") { "${it.titel}: ${it.fehlt().joinToString(", ")}" }
            Notif.zeigen(ctx, ID_LUECKEN, Notification.Builder(ctx, Notif.CH_FRIST)
                .setSmallIcon(R.drawable.ic_notif).setColor(Ui.GOLD)
                .setContentTitle("✎ Bitte Angaben ergänzen").setContentText(txt.lineSequence().first())
                .setStyle(Notification.BigTextStyle().bigText(txt + "\n\nOhne diese Daten kann die App die Fristen nicht berechnen."))
                .setContentIntent(Notif.oeffnen(ctx, luecken.singleOrNull()?.id, ID_LUECKEN)).setAutoCancel(true).build())
        } else Notif.weg(ctx, ID_LUECKEN)

        // Vorschau: normal x Tage, freitags übers Wochenende, montags die ganze Woche
        val horizont = when {
            Plan.istMontag(heute) -> maxOf(p.vorwarnTage, 6)
            Plan.istWochenende(heute + 1) -> maxOf(p.vorwarnTage, 3)
            else -> p.vorwarnTage
        }
        val bald = offen.filter { it.tag > heute && it.tag <= heute + horizont }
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
            val titel = if (Plan.istMontag(heute)) "Diese Woche: ${zeilen.size} ${if (zeilen.size == 1) "Punkt" else "Punkte"}"
                else "Demnächst: ${zeilen.size} ${if (zeilen.size == 1) "Punkt" else "Punkte"}"
            Notif.zeigen(ctx, Notif.ID_VORSCHAU, Notification.Builder(ctx, Notif.CH_FRIST)
                .setSmallIcon(R.drawable.ic_notif).setColor(Ui.ACCENT)
                .setContentTitle(titel).setContentText(zeilen.first()).setStyle(style)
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

    /** „In 1 Std.“: Benachrichtigung weg, in einer Stunde kommt sie wieder */
    fun spaeter(ctx: Context, stelleId: String, schrittId: String) {
        val id = Notif.idFuer(stelleId, schrittId)
        Notif.weg(ctx, id)
        stellen(ctx, System.currentTimeMillis() + 3600_000L,
            broadcast(ctx, id + 2, Intent(EINZELN).putExtra("stelle", stelleId).putExtra("schritt", schrittId)))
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
                        Widget.aktualisieren(ctx)
                        // Einmal am Tag nach Updates schauen und, wenn erlaubt, gleich installieren
                        val u = Updater.check(ctx)
                        if (u != null && Updater.canInstall(ctx)) Updater.downloadAndInstall(ctx, u)
                        else if (u != null) Notif.info(ctx, Notif.ID_UPDATE, "HireWave ${u.name} ist da", "App öffnen, um das Update zu installieren.")
                    } finally { pending.finish() }
                }.start()
            }
            Reminders.DAILY2 -> {
                Reminders.tagesErinnerung(ctx, nurDringend = true)
                Reminders.taeglich(ctx)
                Widget.aktualisieren(ctx)
            }
            Reminders.TERMIN -> {
                Reminders.terminErinnerung(ctx, i.getStringExtra("stelle") ?: return, i.getStringExtra("termin") ?: return)
            }
            Reminders.SPAETER -> Reminders.spaeter(ctx, i.getStringExtra("stelle") ?: return, i.getStringExtra("schritt") ?: return)
            Reminders.EINZELN -> {
                val s = Store.get(ctx).stelle(i.getStringExtra("stelle")) ?: return
                val x = s.schritt(i.getStringExtra("schritt") ?: return) ?: return
                if (s.archiviert || x.fertig) return
                Reminders.zeigeSchritt(ctx, s, x, Plan.faellig(s, x) ?: Plan.heute())
            }
            Reminders.ERLEDIGT -> {
                val st = Store.get(ctx)
                val s = st.stelle(i.getStringExtra("stelle")) ?: return
                val x = s.schritt(i.getStringExtra("schritt") ?: return) ?: return
                if (x.erledigt == null) { x.erledigt = Plan.heute(); st.save() }
                Notif.weg(ctx, Notif.idFuer(s.id, x.id))
                Widget.aktualisieren(ctx)
            }
        }
    }
}

class SystemReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        Reminders.alles(ctx)
        Widget.aktualisieren(ctx)
    }
}
