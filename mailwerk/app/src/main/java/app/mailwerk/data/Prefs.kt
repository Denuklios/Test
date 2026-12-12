package app.mailwerk.data

import app.mailwerk.tr

import android.content.Context

enum class SwipeAction(private val de: String) { ARCHIVE("Archivieren"), DELETE("Löschen"), SNOOZE("Später"), READ("Gelesen/Ungelesen"), PIN("Anheften"), NONE("Nichts");
    val label: String get() = tr(de)
}
enum class ThemeMode(private val de: String) { SYSTEM("System"), LIGHT("Hell"), DARK("Dunkel");
    val label: String get() = tr(de)
}

class Prefs(ctx: Context) {
    private val p = ctx.getSharedPreferences("mailwerk", Context.MODE_PRIVATE)

    var swipeRight: SwipeAction
        get() = SwipeAction.valueOf(p.getString("swipe_right", SwipeAction.ARCHIVE.name)!!)
        set(v) = p.edit().putString("swipe_right", v.name).apply()
    var swipeLeft: SwipeAction
        get() = SwipeAction.valueOf(p.getString("swipe_left", SwipeAction.SNOOZE.name)!!)
        set(v) = p.edit().putString("swipe_left", v.name).apply()
    /** Sekunden, in denen „Senden rückgängig“ möglich ist. */
    var undoSeconds: Int
        get() = p.getInt("undo_seconds", 10)
        set(v) = p.edit().putInt("undo_seconds", v).apply()
    var blockRemoteImages: Boolean
        get() = p.getBoolean("block_images", true)
        set(v) = p.edit().putBoolean("block_images", v).apply()
    var smartInbox: Boolean
        get() = p.getBoolean("smart_inbox", true)
        set(v) = p.edit().putBoolean("smart_inbox", v).apply()
    var notifyOnlyImportant: Boolean
        get() = p.getBoolean("notify_important", true)
        set(v) = p.edit().putBoolean("notify_important", v).apply()
    var groupThreads: Boolean
        get() = p.getBoolean("group_threads", true)
        set(v) = p.edit().putBoolean("group_threads", v).apply()
    /** Minuten; 0 = nur manuell. */
    var syncMinutes: Int
        get() = p.getInt("sync_minutes", 15)
        set(v) = p.edit().putInt("sync_minutes", v).apply()
    var theme: ThemeMode
        get() = ThemeMode.valueOf(p.getString("theme", ThemeMode.SYSTEM.name)!!)
        set(v) = p.edit().putString("theme", v.name).apply()
    var dynamicColor: Boolean
        get() = p.getBoolean("dynamic_color", false)
        set(v) = p.edit().putBoolean("dynamic_color", v).apply()
    /** Sofort-Benachrichtigung per IMAP IDLE (Hintergrunddienst). */
    var pushEnabled: Boolean
        get() = p.getBoolean("push", true)
        set(v) = p.edit().putBoolean("push", v).apply()
    var askedBattery: Boolean
        get() = p.getBoolean("asked_battery", false)
        set(v) = p.edit().putBoolean("asked_battery", v).apply()
    var autoUpdateCheck: Boolean
        get() = p.getBoolean("auto_update", true)
        set(v) = p.edit().putBoolean("auto_update", v).apply()
    /** Updates im Hintergrund laden und ohne Rückfrage installieren (Direkt-Version) */
    var autoInstall: Boolean
        get() = p.getBoolean("auto_install", true)
        set(v) = p.edit().putBoolean("auto_install", v).apply()
    /** zuletzt gestartete Version – für die Meldung „aktualisiert auf …“ */
    var lastSeenVersion: Int
        get() = p.getInt("last_seen_version", 0)
        set(v) = p.edit().putInt("last_seen_version", v).apply()
    var lastUpdateCheck: Long
        get() = p.getLong("last_update_check", 0)
        set(v) = p.edit().putLong("last_update_check", v).apply()
    var notifiedUpdate: Int
        get() = p.getInt("notified_update", 0)
        set(v) = p.edit().putInt("notified_update", v).apply()
    /** Zwischenspeicher der vorbereiteten Konten, damit sie auch nach Updates ohne Vorbelegung erhalten bleiben. */
    var presetCache: String
        get() = p.getString("preset_cache", "")!!
        set(v) = p.edit().putString("preset_cache", v).apply()
    // ---- Abwesenheitsnotiz
    var vacationOn: Boolean
        get() = p.getBoolean("vac_on", false)
        set(v) = p.edit().putBoolean("vac_on", v).apply()
    /** 0 = sofort */
    var vacationFrom: Long
        get() = p.getLong("vac_from", 0)
        set(v) = p.edit().putLong("vac_from", v).apply()
    /** 0 = bis zum Ausschalten */
    var vacationUntil: Long
        get() = p.getLong("vac_until", 0)
        set(v) = p.edit().putLong("vac_until", v).apply()
    var vacationSubject: String
        get() = p.getString("vac_subject", tr("Abwesenheitsnotiz"))!!
        set(v) = p.edit().putString("vac_subject", v).apply()
    var vacationText: String
        get() = p.getString("vac_text", tr("Hallo,\n\nvielen Dank für Ihre Nachricht. Ich bin derzeit nicht erreichbar und melde mich nach meiner Rückkehr.\n\nViele Grüße"))!!
        set(v) = p.edit().putString("vac_text", v).apply()
    var vacationContactsOnly: Boolean
        get() = p.getBoolean("vac_contacts", false)
        set(v) = p.edit().putBoolean("vac_contacts", v).apply()
    /** leer = alle Konten, sonst durch Komma getrennte Konto-IDs */
    var vacationAccounts: String
        get() = p.getString("vac_accounts", "")!!
        set(v) = p.edit().putString("vac_accounts", v).apply()
    fun vacationActive(now: Long = System.currentTimeMillis()) =
        vacationOn && (vacationFrom == 0L || now >= vacationFrom) && (vacationUntil == 0L || now < vacationUntil)

    // ---- Abruf-Status pro Konto (für Fehleranzeige im Posteingang)
    fun setSyncStatus(accountId: Long, ok: Boolean, error: String?) {
        p.edit().putLong("sync_time_$accountId", System.currentTimeMillis()).putBoolean("sync_ok_$accountId", ok)
            .putString("sync_err_$accountId", error).apply()
    }
    fun syncError(accountId: Long): String? = if (p.getBoolean("sync_ok_$accountId", true)) null else p.getString("sync_err_$accountId", null)
    fun lastSync(accountId: Long): Long = p.getLong("sync_time_$accountId", 0)

    /** Im Menü aufgeklappte Postfächer (Konto-IDs); null = noch nie eingestellt */
    var drawerExpanded: Set<Long>?
        get() = p.getStringSet("drawer_expanded", null)?.mapNotNull { it.toLongOrNull() }?.toSet()
        set(v) = p.edit().putStringSet("drawer_expanded", v?.map { "$it" }?.toSet()).apply()

    /** weggeklickte Hinweise im Posteingang (bleiben weg, auch nach Neustart) */
    var hiddenBanners: Set<String>
        get() = p.getStringSet("hidden_banners", emptySet())!!.toSet()
        set(v) = p.edit().putStringSet("hidden_banners", v).apply()

    /** zuletzt gewähltes Postfach: unified, pinned, flagged, snoozed oder folder:<id> – beim Start wiederherstellen */
    var lastMailbox: String
        get() = p.getString("last_mailbox", "unified")!!
        set(v) = p.edit().putString("last_mailbox", v).apply()

    /** Postfächer, deren neue Mails groß mit Logo eingeblendet werden; null = Standard (Postfächer mit Logo) */
    var highlightAccounts: Set<Long>?
        get() = p.getStringSet("highlight_accounts", null)?.mapNotNull { it.toLongOrNull() }?.toSet()
        set(v) = p.edit().putStringSet("highlight_accounts", v?.map { "$it" }?.toSet()).apply()
    /** bis zu welcher Mail-ID schon eingeblendet wurde (-1 = noch nie) */
    var highlightShownUpTo: Long
        get() = p.getLong("highlight_upto", -1)
        set(v) = p.edit().putLong("highlight_upto", v).apply()

    fun isHighlighted(a: Account): Boolean =
        highlightAccounts?.contains(a.id) ?: (a.logoPath != null && java.io.File(a.logoPath).exists())

    var initialSyncDays: Int
        get() = p.getInt("sync_days", 60)
        set(v) = p.edit().putInt("sync_days", v).apply()
    var blockedSenders: Set<String>
        get() = p.getStringSet("blocked", emptySet())!!
        set(v) = p.edit().putStringSet("blocked", v).apply()
}
