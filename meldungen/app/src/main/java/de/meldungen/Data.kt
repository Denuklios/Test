package de.meldungen

import android.app.Notification
import android.content.Context
import android.content.Intent
import android.service.notification.StatusBarNotification

data class Item(val key: String, val pkg: String, val title: String, val text: String, val time: Long)

object Data {
    /** Beim ersten Start schon angehakt: übliche SMS-, Chat-, Mail- und Telefon-Apps */
    private val USUAL = setOf(
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms",
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.thoughtcrime.securesms",
        "com.facebook.orca", "com.instagram.android", "com.snapchat.android", "com.discord",
        "com.google.android.gm", "com.microsoft.office.outlook", "com.samsung.android.email.provider",
        "de.gmx.mobile.android.mail", "de.web.mobile.android.mail", "com.yahoo.mobile.client.android.mail",
        "com.google.android.dialer", "com.samsung.android.dialer"
    )

    private fun sp(c: Context) = c.getSharedPreferences("meldungen", Context.MODE_PRIVATE)

    /** Alle Apps mit Symbol im Startmenü: Paket -> Name */
    fun apps(c: Context): List<Pair<String, String>> {
        val pm = c.packageManager
        return pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
            .distinctBy { it.first }.filter { it.first != c.packageName }.sortedBy { it.second.lowercase() }
    }

    fun selected(c: Context): Set<String> =
        sp(c).getStringSet("apps", null) ?: apps(c).map { it.first }.filter { it in USUAL }.toSet()

    fun select(c: Context, s: Set<String>) = sp(c).edit().putStringSet("apps", s).apply()

    fun items(c: Context): List<Item> {
        val all: Array<StatusBarNotification> = try { Listener.instance?.activeNotifications } catch (_: Exception) { null } ?: return emptyList()
        val sel = selected(c)
        val mine = all.filter { it.packageName in sel && !it.isOngoing }
        // Sammel-Meldungen weglassen, wenn die einzelnen Meldungen da sind
        val children = mine.filter { !summary(it) }.map { it.groupKey }.toSet()
        return mine.filter { !summary(it) || it.groupKey !in children }.mapNotNull { n ->
            val e = n.notification.extras
            val title = e.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
            val text = (e.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: e.getCharSequence(Notification.EXTRA_TEXT))?.toString() ?: ""
            if (title.isBlank() && text.isBlank()) null else Item(n.key, n.packageName, title, text, n.postTime)
        }.sortedByDescending { it.time }
    }

    private fun summary(n: StatusBarNotification) = n.notification.flags and Notification.FLAG_GROUP_SUMMARY != 0
}
