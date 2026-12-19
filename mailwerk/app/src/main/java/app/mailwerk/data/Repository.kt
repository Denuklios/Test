package app.mailwerk.data

import app.mailwerk.tr

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import app.mailwerk.mail.HtmlSanitizer
import app.mailwerk.mail.MailClient
import app.mailwerk.mail.OutgoingAttachment
import app.mailwerk.mail.Classifier
import app.mailwerk.mail.Threads
import app.mailwerk.mail.Unsubscribe
import app.mailwerk.mail.friendly
import app.mailwerk.sync.Notifier
import jakarta.mail.Flags
import jakarta.mail.internet.InternetAddress
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class Repository private constructor(private val ctx: Context) {
    val db = Db.get(ctx)
    val prefs = Prefs(ctx)
    val family = FamilyCalendar(ctx)
    private val syncLock = Mutex()
    /** Für Tests austauschbar (Robolectric hat keinen Android-Keystore). */
    internal var passwordOf: (Account) -> String = { a -> if (a.isOAuth) OAuth.freshToken(ctx, a) else Crypto.decrypt(a.passwordEnc) }

    /** Passwort bzw. aktuelles Zugangs-Token (für den Push-Dienst). */
    fun secretFor(a: Account): String = passwordOf(a)

    init {
        // frühere Sperrliste (Einstellungen) in die Datenbank übernehmen
        if (prefs.blockedSenders.isNotEmpty()) { prefs.blockedSenders.forEach { db.block(it, false) }; prefs.blockedSenders = emptySet() }
    }

    private fun client(a: Account): MailClient {
        val pw = try { passwordOf(a) } catch (e: Exception) {
            if (a.isOAuth) throw IllegalStateException(e.message ?: tr("Anmeldung abgelaufen – bitte Konto erneut anmelden."))
            throw IllegalStateException(tr("Gespeichertes Passwort nicht lesbar – bitte unter Einstellungen → Konto das Passwort neu eingeben."))
        }
        return MailClient(a, pw)
    }

    // ================================================================= Konten
    suspend fun testAccount(a: Account, plainPassword: String) = withContext(Dispatchers.IO) {
        MailClient(a, plainPassword).test()
    }

    suspend fun addAccount(a: Account, plainPassword: String): Long = withContext(Dispatchers.IO) {
        val color = palette[db.accounts().size % palette.size]
        db.saveAccount(a.copy(passwordEnc = Crypto.encrypt(plainPassword), color = if (a.color == 0) color else a.color))
    }

    /** Alle lokal gespeicherten Mails eines Kontos verwerfen und neu vom Server laden. */
    suspend fun reloadAccount(accountId: Long): List<String> = withContext(Dispatchers.IO) {
        db.writableDatabase.execSQL("DELETE FROM messages WHERE account_id=?", arrayOf(accountId))
        db.writableDatabase.execSQL("UPDATE folders SET last_uid=0, uid_validity=0 WHERE account_id=?", arrayOf(accountId))
        db.notifyChanged()
        sync()
    }

    /** Konto nach Anmeldung über Google/Microsoft anlegen bzw. die Anmeldung erneuern. */
    suspend fun addOAuthAccount(p: app.mailwerk.mail.OAuthProvider, r: OAuth.Result): Long = withContext(Dispatchers.IO) {
        val existing = db.accounts().firstOrNull { it.email.equals(r.email, true) }
        val enc = Crypto.encrypt(r.stateJson)
        val acc = (existing ?: Account(name = r.name.ifBlank { r.email.substringBefore('@') }, email = r.email,
            imapHost = p.imapHost, imapPort = p.imapPort, imapSecurity = p.imapSecurity,
            smtpHost = p.smtpHost, smtpPort = p.smtpPort, smtpSecurity = p.smtpSecurity,
            username = r.email, passwordEnc = "", color = palette[db.accounts().size % palette.size]))
            .copy(passwordEnc = enc, authType = p.authType, username = r.email)
        // Verbindung prüfen, bevor gespeichert wird
        val token = OAuth.freshToken(ctx, acc.copy(id = -1))
        MailClient(acc, token).test()
        db.saveAccount(acc)
    }

    suspend fun updateAccount(a: Account, newPassword: String?) = withContext(Dispatchers.IO) {
        db.saveAccount(if (newPassword.isNullOrEmpty()) a else a.copy(passwordEnc = Crypto.encrypt(newPassword)))
    }

    // ================================================================= Abgleich
    /**
     * Gleicht alle Konten ab: Ordnerliste, Posteingang, Gesendet (für Unterhaltungen) und ggf. den gerade
     * geöffneten Ordner. Liefert Fehlermeldungen pro Konto.
     */
    suspend fun sync(extraFolderId: Long? = null, notify: Boolean = false): List<String> = withContext(Dispatchers.IO) {
        syncLock.withLock {
            val errors = mutableListOf<String>()
            for (acc in db.accounts()) {
                try {
                    syncAccount(acc, extraFolderId, notify)
                    prefs.setSyncStatus(acc.id, ok = true, error = null)
                } catch (e: Exception) {
                    errors += "${acc.email}: ${friendly(e)}"
                    prefs.setSyncStatus(acc.id, ok = false, error = friendly(e))
                }
                db.notifyChanged()
            }
            processTimers()
            runCatching { processInvites() }
            db.notifyChanged()
            errors
        }
    }

    private fun syncAccount(acc: Account, extraFolderId: Long?, notify: Boolean) {
        val c = client(acc)
        c.withStore { store ->
            val remote = c.listFolders(store)
            remote.filter { it.selectable }.forEach { db.upsertFolder(acc.id, it.fullName, it.display, it.role) }
            db.removeFoldersNotIn(acc.id, remote.filter { it.selectable }.map { it.fullName })

            val toSync = db.folders(acc.id).filter {
                it.role == FolderRole.SENT || it.role == FolderRole.INBOX || it.id == extraFolderId
            }.sortedBy { if (it.role == FolderRole.SENT) 0 else 1 } // Gesendet zuerst -> bekannte Kontakte für Einsortierung
            for (f in toSync) {
                val res = c.syncFolder(store, f.fullName, f.lastUid, f.uidValidity, days = prefs.initialSyncDays)
                if (f.uidValidity != 0L && f.uidValidity != res.uidValidity) db.clearFolder(f.id)
                val local = db.uidsInFolder(f.id, 0)
                // Flags & Löschungen abgleichen
                local.forEach { (uid, v) ->
                    val (id, seen, flagged) = v
                    if (uid < 0) { db.deleteMessage(id); return@forEach } // lokale Platzhalter nach Verschieben
                    if (uid >= res.checkedFromUid && res.checkedFromUid > 0) {
                        val r = res.flags[uid]
                        if (r == null) db.deleteMessage(id)
                        else if (r.first != seen || r.second != flagged) db.updateFlags(id, seen = r.first, flagged = r.second)
                    }
                }
                var maxUid = maxOf(f.lastUid, res.maxFetchedUid)
                val fresh = mutableListOf<Message>()
                val initial = f.lastUid == 0L // erster Abgleich: nichts automatisch weiterleiten/beantworten
                val rules = db.rules().filter { it.enabled && (it.accountId == null || it.accountId == acc.id) }
                val blocklist = db.blocklist()
                var done = 0
                for (p in res.newMessages) {
                    if (++done % 15 == 0) db.notifyChanged() // beim ersten Laden schrittweise anzeigen
                    maxUid = maxOf(maxUid, p.uid)
                    if (p.uid in local) continue
                    val isSent = f.role == FolderRole.SENT || p.fromAddr.equals(acc.email, true)
                    var decision = app.mailwerk.mail.Decision()
                    if (f.role == FolderRole.INBOX && !isSent) {
                        decision = app.mailwerk.mail.RuleEngine.decide(rules, blocklist, app.mailwerk.mail.Incoming(
                            p.fromAddr, p.fromName, p.to, p.cc, p.subject, p.text ?: p.html?.let(HtmlSanitizer::htmlToText) ?: "", p.headers))
                        if (applyServerActions(c, store, acc, f, p, decision, initial)) continue // Mail hat den Posteingang verlassen
                    }
                    if (isSent) {
                        (parseAddrs(p.to) + parseAddrs(p.cc)).forEach { (addr, name) -> db.touchContact(addr, name, sent = true) }
                    } else db.touchContact(p.fromAddr, p.fromName, sent = false)
                    val blocked = decision.blocked
                    val cat = if (isSent) Category.PEOPLE else Classifier.classify(
                        p.fromAddr, p.headers, db.isKnownContact(p.fromAddr), db.senderRule(p.fromAddr))
                    val unsub = Unsubscribe.parse(p.headers["list-unsubscribe"], p.headers["list-unsubscribe-post"])
                    val text = p.text ?: p.html?.let(HtmlSanitizer::htmlToText) ?: ""
                    // Lesebestätigung (MDN) eines Empfängers -> gesendete Mail als „gelesen“ kennzeichnen
                    val isMdn = !isSent && p.headers["content-type"]?.contains("disposition-notification", true) == true
                    if (isMdn) {
                        val ids = listOfNotNull(p.inReplyTo) + (p.references?.split(Regex("\\s+")) ?: emptyList()) +
                            Regex("Original-Message-ID:\\s*(<[^>]+>)", RegexOption.IGNORE_CASE).findAll(text).map { it.groupValues[1] }.toList()
                        db.markReadByRecipient(ids.map { it.trim() }.toSet(), p.date)
                    }
                    // Absender bittet um Lesebestätigung (nur bei neuen Mails von Menschen, nicht beim ersten Laden)
                    val receiptTo = if (!isSent && !initial && !p.seen && !isMdn &&
                        !app.mailwerk.mail.RuleEngine.isAutomated(p.fromAddr, p.headers))
                        (p.headers["disposition-notification-to"] ?: p.headers["return-receipt-to"] ?: "").trim() else ""
                    val m = Message(
                        accountId = acc.id, folderId = f.id, uid = p.uid, messageId = p.messageId,
                        threadKey = Threads.key(acc.id, p.subject, p.messageId),
                        fromName = p.fromName, fromAddr = p.fromAddr, toAddrs = p.to, ccAddrs = p.cc, replyTo = p.replyTo,
                        subject = p.subject, date = p.date, snippet = HtmlSanitizer.snippet(text), bodyHtml = p.html, bodyText = text,
                        seen = p.seen || isSent || blocked || decision.read, flagged = p.flagged || decision.flag, category = decision.category ?: cat,
                        pinned = decision.pin,
                        hasAttachments = p.attachments.isNotEmpty(), unsubscribe = unsub?.encode(), unsubscribePost = unsub?.oneClick == true,
                        inReplyTo = p.inReplyTo, references = p.references, receiptTo = receiptTo,
                    ).let { if (isMdn) it.copy(category = Category.NOTIFICATION) else it }
                    val id = db.insertMessage(m, p.attachments.map { Attachment(messageId = 0, partPath = it.path, name = it.name, mime = it.mime, size = it.size) })
                    if (id > 0 && f.role != FolderRole.JUNK && f.role != FolderRole.TRASH) {
                        // Einladungen nur in empfangenen Mails; Termine im Text auch in eigenen Mails
                        // („treffen morgen um 19:00“ an jemanden geschrieben oder an sich selbst)
                        val ics = if (!isSent && f.role != FolderRole.SENT) p.calendar ?: detectedIcs(p, m, initial) else detectedIcs(p, m, initial)
                        ics?.let { db.saveInvite(id, acc.id, it) }
                    }
                    if (id > 0 && !m.seen && f.role == FolderRole.INBOX && f.lastUid > 0) fresh += m.copy(id = id)
                    if (id > 0 && f.role == FolderRole.INBOX && !isSent && !initial) runCatching { maybeVacationReply(c, acc, p, m.category) }
                }
                db.setFolderSyncState(f.id, maxUid, res.uidValidity)
                if (notify && fresh.isNotEmpty()) {
                    if (prefs.isHighlighted(acc)) Notifier.highlightMail(ctx, acc, fresh) // hervorgehoben: immer, groß, mit Logo
                    else {
                        val show = if (prefs.notifyOnlyImportant) fresh.filter { it.category == Category.PEOPLE } else fresh
                        if (show.isNotEmpty()) Notifier.newMail(ctx, acc, show)
                    }
                }
            }
        }
    }

    // ================================================================= Familienkalender
    /**
     * Mails der letzten Tage noch einmal nach Terminen im Text durchsuchen (einmal nach dem Verbinden bzw. nach einem Update
     * der Erkennung), damit auch bereits abgerufene Mails wie „Morgen ins Kino um 20:00“ im Kalender landen.
     */
    fun rescanRecentTexts(days: Int = 4) {
        if (!family.detectText) return
        for (id in db.messageIdsWithoutInvite(System.currentTimeMillis() - days * 86_400_000L)) {
            val m = db.message(id) ?: continue
            val p = app.mailwerk.mail.ParsedMessage(m.uid, m.messageId, m.fromName, m.fromAddr, m.toAddrs, m.ccAddrs, m.replyTo, m.subject, m.date,
                null, m.bodyText, m.seen, m.flagged, emptyMap(), emptyList(), m.inReplyTo, m.references)
            detectedIcs(p, m, initial = false)?.let { db.saveInvite(id, m.accountId, it) }
        }
    }

    /**
     * Mit einem Familienkalender verbinden (oder in einen anderen wechseln). Beim Wechsel werden die bisher eingetragenen
     * Termine im neuen Kalender nachgetragen und die letzten Tage erneut durchsucht.
     */
    suspend fun connectFamily(url: String, code: String) = withContext(Dispatchers.IO) {
        val before = family.serverUrl to family.code
        family.connect(url, code, db.accounts())
        val switched = before.first.isNotBlank() && (before.first != family.serverUrl || !before.second.equals(family.code, true))
        if (switched) { db.resetInvitesForNewCalendar(); family.rescanVersion = 0; family.lastError = "" }
        runCatching { processInvites() }
        Unit
    }

    /** Neue Einladungen automatisch in den Familienkalender eintragen (in der Farbe des Empfängers). */
    fun processInvites() {
        if (!family.connected || !family.autoAdd) return
        // Personen (inkl. hinterlegter Mailadressen) regelmäßig neu laden
        if (System.currentTimeMillis() - family.membersLoadedAt > 30 * 60_000L) runCatching { family.refreshMembers() }
        runCatching { family.autoMap(db.accounts()) }
        // Erkennung verbessert -> einmalig die letzten Tage nachholen
        if (family.rescanVersion < TEXT_DETECTION_VERSION) { runCatching { rescanRecentTexts() }; family.rescanVersion = TEXT_DETECTION_VERSION }
        for (inv in db.pendingInvites()) {
            if (peopleFor(inv).isEmpty()) continue // weder Empfänger noch Postfach einer Person zugeordnet
            if (!family.detectText && app.mailwerk.mail.TextDates.isDetected(inv.ics)) continue // im Text erkannt: nur auf Knopfdruck
            addInvite(inv, manual = false)
        }
    }

    /** Einladung einer Mail eintragen (Knopf in der Mail). Liefert eine Meldung für die Oberfläche. */
    suspend fun addInviteToCalendar(msgId: Long, memberId: String? = null): String = withContext(Dispatchers.IO) {
        val inv = db.invite(msgId) ?: return@withContext tr("Keine Einladung gefunden")
        if (!family.connected) return@withContext tr("Familienkalender ist nicht verbunden (Einstellungen → Familienkalender)")
        if (memberId != null) family.setMember(inv.accountId, memberId)
        addInvite(inv, manual = true)
        val now = db.invite(msgId)
        when (now?.status) {
            FamilyCalendar.STATUS_ADDED, FamilyCalendar.STATUS_UPDATED -> tr("Im Familienkalender eingetragen")
            FamilyCalendar.STATUS_CANCELLED -> tr("Absage im Familienkalender übernommen")
            else -> now?.info?.ifBlank { null } ?: tr("Nicht eingetragen")
        }
    }

    /**
     * Termine/Fristen im Text einer persönlichen Mail („melde dich bis Montag 16:00“) als kleine .ics ablegen.
     * Nicht bei Newslettern, automatischen Mails oder beim ersten Laden alter Mails.
     */
    private fun detectedIcs(p: app.mailwerk.mail.ParsedMessage, m: Message, initial: Boolean): String? {
        if (initial || m.category != Category.PEOPLE || app.mailwerk.mail.RuleEngine.isAutomated(p.fromAddr, p.headers)) return null
        val sent = java.time.Instant.ofEpochMilli(m.date).atZone(java.time.ZoneId.systemDefault()).toLocalDateTime()
        val found = runCatching { app.mailwerk.mail.TextDates.find(m.bodyText ?: "", sent, max = 1) }.getOrDefault(emptyList()).firstOrNull() ?: return null
        val subj = m.subject.replace(Regex("^((re|aw|wg|fw|fwd)\\s*:\\s*)+", RegexOption.IGNORE_CASE), "").trim().ifBlank { found.title.ifBlank { found.sentence.take(60) } }
        val title = if (found.deadline) tr("Frist: {0}", subj) else subj
        return app.mailwerk.mail.TextDates.toIcs(found, "text-" + (m.messageId ?: "${m.accountId}-${m.uid}-${m.date}"), title)
    }

    /**
     * Termin aus einer Mail von Hand in den Familienkalender eintragen (Knopf „In Kalender“).
     * Die erste Person ist „Besitzer“ (Farbe), weitere sind Teilnehmer. Liefert eine Meldung für die Oberfläche.
     */
    suspend fun addToCalendarManually(msgId: Long, title: String, start: java.time.LocalDateTime, end: java.time.LocalDateTime,
                                      allDay: Boolean, location: String, memberIds: List<String>): String = withContext(Dispatchers.IO) {
        if (!family.connected) return@withContext tr("Familienkalender ist nicht verbunden (Einstellungen → Familienkalender)")
        val m = db.message(msgId) ?: return@withContext tr("Mail nicht gefunden")
        val members = memberIds.mapNotNull { id -> family.members.firstOrNull { it.id == id } }
        if (members.isEmpty()) return@withContext tr("Bitte mindestens eine Person auswählen")
        if (family.memberFor(m.accountId) == null) family.setMember(m.accountId, members.first().id) // für künftige automatische Termine merken
        val ev = app.mailwerk.mail.IcsEvent(uid = "manual-" + (m.messageId ?: "${m.accountId}-${m.uid}-${m.date}"), summary = title.ifBlank { tr("Termin") },
            start = start, end = if (end.isBefore(start)) start else end, allDay = allDay, location = location, reminders = if (allDay) emptyList() else listOf(60))
        val source = listOf(m.fromName.ifBlank { m.fromAddr }, m.subject).filter { it.isNotBlank() }.joinToString(" – ")
        try {
            var last: FamilyCalendar.Result? = null
            for (mem in members) last = family.apply(ev, mem, source)
            family.lastError = ""
            db.replaceInvite(msgId, m.accountId, app.mailwerk.mail.Ics.build(ev, "X-MAILWERK-MANUAL:1\r\n"), FamilyCalendar.STATUS_ADDED,
                last!!.eventId, members.joinToString(", ") { it.name })
            tr("Im Familienkalender eingetragen")
        } catch (e: Exception) {
            val msg = e.message ?: friendly(e); family.lastError = msg
            tr("Nicht eingetragen: {0}", msg)
        }
    }

    /**
     * Für wen ist der Termin? Zuerst die Personen, deren im Kalender hinterlegte Mailadresse unter den Empfängern (An/Cc) steht,
     * sonst die Person des Postfachs. Bei eigenen (gesendeten) Mails gehört der Termin dem Absender, Empfänger aus der Familie kommen dazu.
     */
    private fun peopleFor(inv: Db.Invite): List<FamilyMember> {
        val m = db.message(inv.msgId)
        val accMember = family.memberFor(inv.accountId)
        val acc = db.account(inv.accountId)
        val recipients = m?.let { (parseAddrs(it.toAddrs) + parseAddrs(it.ccAddrs)).map { a -> a.first } } ?: emptyList()
        val own = acc != null && m != null && m.fromAddr.equals(acc.email, true)
        val byAddress = family.membersWithAddress(recipients)
        val list = when {
            own -> listOfNotNull(accMember ?: family.membersWithAddress(listOfNotNull(acc?.email)).firstOrNull()) + byAddress
            // Inhaber des Postfachs gehört dazu, wenn seine Adresse unter den Empfängern steht; dazu alle Familienmitglieder mit hinterlegter Adresse
            byAddress.isNotEmpty() -> (if (accMember != null && (accMember in byAddress || recipients.any { it.equals(acc?.email, true) })) listOf(accMember) else emptyList()) + byAddress
            else -> listOfNotNull(accMember)
        }
        return list.distinctBy { it.id }
    }

    private fun addInvite(inv: Db.Invite, manual: Boolean) {
        val people = peopleFor(inv)
        val member = people.firstOrNull()
            ?: return db.setInviteStatus(inv.msgId, FamilyCalendar.STATUS_PENDING, "", tr("Bitte zuerst festlegen, wer dieses Konto nutzt"))
        val events = runCatching { app.mailwerk.mail.Ics.parse(inv.ics) }.getOrDefault(emptyList())
        if (events.isEmpty() || events.all { it.isReply }) return db.setInviteStatus(inv.msgId, FamilyCalendar.STATUS_IGNORED, "", "")
        val now = java.time.LocalDateTime.now()
        // Beim automatischen Eintragen vergangene Termine überspringen (z. B. beim ersten Laden alter Mails)
        if (!manual && events.all { it.repeat == "none" && it.end.isBefore(now.minusDays(1)) })
            return db.setInviteStatus(inv.msgId, STATUS_OLD, "", "")
        val msg = db.message(inv.msgId)
        val source = msg?.let { listOf(it.fromName.ifBlank { it.fromAddr }, it.subject).filter { s -> s.isNotBlank() }.joinToString(" – ") } ?: ""
        try {
            var last: FamilyCalendar.Result? = null
            for (ev in events.filter { !it.isReply }) {
                last = family.apply(ev, member, source)
                // weitere Familienmitglieder unter den Empfängern: als Teilnehmer dazu (bzw. bei Absage austragen)
                people.drop(1).forEach { family.apply(ev, it, source) }
            }
            db.setInviteStatus(inv.msgId, last!!.status, last.eventId, people.joinToString(", ") { it.name })
            family.lastError = "" 
        } catch (e: Exception) {
            // bleibt offen und wird beim nächsten Abgleich erneut versucht
            val msg = e.message ?: friendly(e)
            family.lastError = msg
            android.util.Log.w("Mailwerk", "Familienkalender: Eintragen fehlgeschlagen: $msg")
            db.setInviteStatus(inv.msgId, if (manual) FamilyCalendar.STATUS_ERROR else FamilyCalendar.STATUS_PENDING, "", msg)
        }
    }

    /**
     * Führt Regel-Aktionen auf dem Server aus. Gibt true zurück, wenn die Mail den Posteingang verlassen hat
     * (Spam, Papierkorb, anderer Ordner) und deshalb nicht im Posteingang gespeichert wird.
     */
    private fun applyServerActions(c: MailClient, store: jakarta.mail.Store, acc: Account, inbox: Folder,
                                   p: app.mailwerk.mail.ParsedMessage, d: app.mailwerk.mail.Decision, initial: Boolean): Boolean {
        if (d.matched.isEmpty()) return false
        try {
            if (d.read || d.flag) c.setFlagsIn(store, inbox.fullName, p.uid, if (d.read) true else null, if (d.flag) true else null)
            if (d.forwardTo.isNotEmpty() && !initial && !app.mailwerk.mail.RuleEngine.isAutomatedForward(p.headers)) {
                val targets = d.forwardTo.filter { !it.equals(acc.email, true) }
                if (targets.isNotEmpty()) c.forwardIn(store, inbox.fullName, p.uid, targets, p.subject, db.folderByRole(acc.id, FolderRole.SENT)?.fullName)
            }
            val target: String? = when {
                d.spam -> db.folderByRole(acc.id, FolderRole.JUNK)?.fullName ?: c.ensureFolder(store, "Spam")
                d.delete -> db.folderByRole(acc.id, FolderRole.TRASH)?.fullName ?: c.ensureFolder(store, tr("Papierkorb"))
                d.moveTo != null -> resolveFolder(c, store, acc, d.moveTo)
                else -> null
            }
            if (target != null && !target.equals(inbox.fullName, true)) {
                c.moveIn(store, inbox.fullName, p.uid, target)
                if (d.spam) blockedCount++
                return true
            }
        } catch (e: Exception) {
            android.util.Log.w("Mailwerk", tr("Regel konnte nicht ausgeführt werden: {0}", friendly(e)))
        }
        return false
    }

    /** Ordner per Anzeigename oder vollem Namen finden, sonst auf dem Server anlegen. */
    private fun resolveFolder(c: MailClient, store: jakarta.mail.Store, acc: Account, name: String): String {
        val fs = db.folders(acc.id)
        fs.firstOrNull { it.fullName.equals(name, true) || it.displayName.equals(name, true) }?.let { return it.fullName }
        val full = c.ensureFolder(store, name)
        db.upsertFolder(acc.id, full, name.substringAfterLast('/').substringAfterLast('.'), null)
        return full
    }

    @Volatile var blockedCount = 0

    /** Abwesenheitsnotiz: höchstens einmal pro Absender, nie an Newsletter/automatische Mails. */
    private fun maybeVacationReply(c: MailClient, acc: Account, p: app.mailwerk.mail.ParsedMessage, cat: Category) {
        if (!prefs.vacationActive()) return
        val accs = prefs.vacationAccounts.split(',').mapNotNull { it.trim().toLongOrNull() }
        if (accs.isNotEmpty() && acc.id !in accs) return
        if (cat != Category.PEOPLE || app.mailwerk.mail.RuleEngine.isAutomated(p.fromAddr, p.headers)) return
        if (p.fromAddr.isBlank() || p.fromAddr.equals(acc.email, true)) return
        if (prefs.vacationContactsOnly && !db.isKnownContact(p.fromAddr)) return
        if (db.vacationReplied(p.fromAddr, acc.id)) return
        val subj = prefs.vacationSubject.ifBlank { tr("Abwesenheitsnotiz") } + if (p.subject.isNotBlank()) ": ${p.subject}" else ""
        c.sendAutoReply(p.fromAddr, subj, prefs.vacationText, p.messageId, db.folderByRole(acc.id, FolderRole.SENT)?.fullName)
        db.markVacationReplied(p.fromAddr, acc.id)
    }

    /** Wendet alle Regeln (außer Weiterleiten) auf die Mails an, die schon im Posteingang liegen. */
    suspend fun applyRulesToExisting(): Int = withContext(Dispatchers.IO) {
        var moved = 0
        for (acc in db.accounts()) {
            val inbox = db.folderByRole(acc.id, FolderRole.INBOX) ?: continue
            val rules = db.rules().filter { it.enabled && (it.accountId == null || it.accountId == acc.id) }
                .map { if (it.action == app.mailwerk.mail.RuleAction.FORWARD) it.copy(enabled = false) else it }
            val blocklist = db.blocklist()
            val msgs = db.listMessages(listOf(inbox.id), null, null, limit = 2000)
            if (msgs.isEmpty() || (rules.none { it.enabled } && blocklist.isEmpty())) continue
            val c = client(acc)
            try {
                c.withStore { store ->
                    for (m in msgs) {
                        val d = app.mailwerk.mail.RuleEngine.decide(rules, blocklist,
                            app.mailwerk.mail.Incoming(m.fromAddr, m.fromName, m.toAddrs, m.ccAddrs, m.subject, db.message(m.id)?.bodyText ?: ""))
                        if (d.matched.isEmpty()) continue
                        d.category?.let { db.updateFlags(m.id, category = it) }
                        if (d.pin) db.updateFlags(m.id, pinned = true)
                        if (d.read) db.updateFlags(m.id, seen = true)
                        if (d.flag) db.updateFlags(m.id, flagged = true)
                        if (m.uid > 0 && applyServerActions(c, store, acc, inbox, app.mailwerk.mail.ParsedMessage(m.uid, m.messageId, m.fromName, m.fromAddr,
                                m.toAddrs, m.ccAddrs, m.replyTo, m.subject, m.date, null, null, m.seen, m.flagged, emptyMap(), emptyList(), null, null), d, initial = true)) {
                            db.deleteMessage(m.id); moved++
                        }
                    }
                }
            } catch (e: Exception) { android.util.Log.w("Mailwerk", friendly(e)) }
        }
        db.notifyChanged(); moved
    }

    /** Zurückgestellte Mails wieder einblenden und „Erinnern, falls keine Antwort“ prüfen. */
    private fun processTimers() {
        val now = System.currentTimeMillis()
        db.dueSnoozed(now).forEach { m ->
            db.updateFlags(m.id, snoozedUntil = 0, seen = false, pinned = true)
            Notifier.reminder(ctx, m, tr("Wieder da: {0}", m.subject.ifBlank { tr("(kein Betreff)") }))
        }
        db.dueReminders(now).forEach { m ->
            db.updateFlags(m.id, remindAt = 0)
            if (!db.hasReplyInThread(m.threadKey, m.date)) {
                db.updateFlags(m.id, pinned = true)
                Notifier.reminder(ctx, m, tr("Keine Antwort erhalten: {0}", m.subject.ifBlank { tr("(kein Betreff)") }))
            }
        }
    }

    // ================================================================= Aktionen
    private suspend fun remote(m: Message, block: (MailClient, Folder) -> Unit): String? = withContext(Dispatchers.IO) {
        val acc = db.account(m.accountId) ?: return@withContext tr("Konto nicht gefunden")
        val f = db.folder(m.folderId) ?: return@withContext tr("Ordner nicht gefunden")
        if (m.uid <= 0) return@withContext null
        try { block(client(acc), f); null } catch (e: Exception) { friendly(e) }
    }

    suspend fun markSeen(m: Message, seen: Boolean): String? {
        db.updateFlags(m.id, seen = seen); db.notifyChanged()
        return remote(m) { c, f -> c.setFlag(f.fullName, m.uid, Flags.Flag.SEEN, seen) }
    }

    suspend fun markThreadSeen(threadKey: String) {
        db.thread(threadKey).filter { !it.seen }.forEach { markSeen(it, true) }
    }

    suspend fun toggleFlag(m: Message): String? {
        db.updateFlags(m.id, flagged = !m.flagged); db.notifyChanged()
        return remote(m) { c, f -> c.setFlag(f.fullName, m.uid, Flags.Flag.FLAGGED, !m.flagged) }
    }

    fun togglePin(m: Message) { db.updateFlags(m.id, pinned = !m.pinned); db.notifyChanged() }

    fun snooze(m: Message, until: Long) {
        db.thread(m.threadKey).filter { it.folderRole == FolderRole.INBOX }.ifEmpty { listOf(m) }
            .forEach { db.updateFlags(it.id, snoozedUntil = until, pinned = false) }
        db.notifyChanged()
    }

    fun unsnooze(m: Message) { db.updateFlags(m.id, snoozedUntil = 0); db.notifyChanged() }

    fun remindIfNoReply(m: Message, at: Long) { db.updateFlags(m.id, remindAt = at); db.notifyChanged() }

    suspend fun archive(m: Message): String? = moveToRole(m, FolderRole.ARCHIVE, tr("Kein Archiv-Ordner gefunden"))

    suspend fun delete(m: Message): String? {
        if (m.folderRole == FolderRole.TRASH) {
            db.deleteMessage(m.id); db.notifyChanged()
            return remote(m) { c, f -> c.deleteForever(f.fullName, m.uid) }
        }
        return moveToRole(m, FolderRole.TRASH, tr("Kein Papierkorb gefunden"))
    }

    /** Spam: in den Spam-Ordner und den Absender sperren – künftige Mails gehen direkt in Spam. */
    suspend fun markSpam(m: Message, blockSender: Boolean = true): String? {
        if (blockSender && m.fromAddr.isNotBlank()) db.block(m.fromAddr, domain = false)
        db.folderByRole(m.accountId, FolderRole.JUNK)?.let { return moveTo(m, it) }
        // Kein Spam-Ordner vorhanden -> anlegen
        val acc = db.account(m.accountId) ?: return tr("Konto nicht gefunden")
        return withContext(Dispatchers.IO) {
            try {
                val c = client(acc)
                val full = c.withStore { c.ensureFolder(it, "Spam") }
                val fid = db.upsertFolder(acc.id, full, "Spam", FolderRole.JUNK)
                db.folder(fid)?.let { moveTo(m, it) }
            } catch (e: Exception) { friendly(e) }
        }
    }

    /** „Kein Spam“: zurück in den Posteingang und Sperre aufheben. */
    suspend fun notSpam(m: Message): String? {
        db.unblockSender(m.fromAddr)
        db.setCategoryForSender(m.fromAddr, Category.PEOPLE)
        val inbox = db.folderByRole(m.accountId, FolderRole.INBOX) ?: return null
        return moveTo(m, inbox)
    }

    suspend fun moveTo(m: Message, target: Folder): String? {
        val src = db.folder(m.folderId) ?: return null
        db.moveLocal(m.id, target.id); db.notifyChanged()
        return remote(m) { c, _ -> c.move(src.fullName, m.uid, target.fullName) }
    }

    private suspend fun moveToRole(m: Message, role: String, err: String): String? {
        val target = db.folderByRole(m.accountId, role) ?: return err
        if (target.id == m.folderId) return null
        return moveTo(m, target)
    }

    // ================================================================= Viele Mails auf einmal
    /**
     * Server-Aktion für viele Mails: pro Konto EINE Verbindung (statt einer pro Mail).
     * Liefert eine Fehlermeldung oder null.
     */
    private suspend fun bulkRemote(ms: List<Message>, op: (MailClient, jakarta.mail.Store, Folder, Message) -> Unit): String? = withContext(Dispatchers.IO) {
        var err: String? = null
        ms.filter { it.uid > 0 }.groupBy { it.accountId }.forEach { (accId, list) ->
            val acc = db.account(accId) ?: return@forEach
            try {
                val c = client(acc)
                c.withStore { st -> list.forEach { m -> db.folder(m.folderId)?.let { f -> runCatching { op(c, st, f, m) } } } }
            } catch (e: Exception) { err = friendly(e) }
        }
        err
    }

    /** Ziel-Ordner pro Konto (z. B. Papierkorb); null = Konto hat keinen */
    private fun targetFor(accountId: Long, role: String): Folder? = db.folderByRole(accountId, role)

    /** viele Mails in den Ordner einer Rolle verschieben (Papierkorb, Archiv, Spam). Liefert (verschoben, Fehler). */
    /** Massen-Aktionen nacheinander: „Rückgängig“ wartet, bis das Verschieben auf dem Server fertig ist */
    private val bulkLock = kotlinx.coroutines.sync.Mutex()

    suspend fun bulkMoveToRole(ms: List<Message>, role: String): Pair<List<Pair<Message, Long>>, String?> = bulkLock.withLock {
        val moved = mutableListOf<Pair<Message, Long>>() // Mail + ursprünglicher Ordner (für „Rückgängig“)
        val plan = ms.mapNotNull { m -> targetFor(m.accountId, role)?.takeIf { it.id != m.folderId }?.let { m to it } }
        plan.forEach { (m, t) -> db.moveLocal(m.id, t.id); moved += m to m.folderId }
        db.notifyChanged()
        val byId = plan.toMap()
        val err = bulkRemote(plan.map { it.first }) { c, st, src, m ->
            byId[m]?.let { t -> c.moveInReturningUid(st, src.fullName, m.uid, t.fullName)?.let { db.setUid(m.id, it) } }
        }
        moved to err
    }

    /** löschen: aus dem Papierkorb endgültig, sonst in den Papierkorb */
    suspend fun bulkDelete(ms: List<Message>): Pair<List<Pair<Message, Long>>, String?> {
        val (inTrash, others) = ms.partition { it.folderRole == FolderRole.TRASH }
        if (inTrash.isNotEmpty()) {
            inTrash.forEach { db.deleteMessage(it.id) }; db.notifyChanged()
            bulkRemote(inTrash) { c, st, f, m -> c.deleteForeverIn(st, f.fullName, m.uid) }
        }
        return bulkMoveToRole(others, FolderRole.TRASH)
    }

    /** „Rückgängig“: zurück in die ursprünglichen Ordner */
    suspend fun bulkMoveBack(moved: List<Pair<Message, Long>>): String? = bulkLock.withLock {
        val now = moved.mapNotNull { (m, orig) -> db.message(m.id)?.let { cur -> Triple(cur, orig, cur.folderId) } }
        now.forEach { (cur, orig, _) -> db.moveLocal(cur.id, orig) }
        db.notifyChanged()
        val origOf = now.associate { it.first.id to it.second }
        bulkRemote(now.map { it.first }) { c, st, src, m ->
            db.folder(origOf[m.id] ?: return@bulkRemote)?.let { t -> c.moveInReturningUid(st, src.fullName, m.uid, t.fullName)?.let { db.setUid(m.id, it) } }
        }
    }

    suspend fun bulkSeen(ms: List<Message>, seen: Boolean): String? {
        ms.forEach { db.updateFlags(it.id, seen = seen) }; db.notifyChanged()
        return bulkRemote(ms) { c, st, f, m -> c.setFlagsIn(st, f.fullName, m.uid, seen, null) }
    }

    /** Spam: Absender sperren und in den Spam-Ordner (fehlt er, wird er angelegt) */
    suspend fun bulkSpam(ms: List<Message>): String? {
        ms.map { it.fromAddr }.filter { it.isNotBlank() }.distinct().forEach { db.block(it, domain = false) }
        ms.map { it.accountId }.distinct().forEach { accId ->
            if (db.folderByRole(accId, FolderRole.JUNK) == null) db.account(accId)?.let { acc ->
                runCatching { withContext(Dispatchers.IO) { val full = client(acc).withStore { client(acc).ensureFolder(it, "Spam") }; db.upsertFolder(acc.id, full, "Spam", FolderRole.JUNK) } }
            }
        }
        return bulkMoveToRole(ms, FolderRole.JUNK).second
    }

    /** Alle Mails eines Absenders (alle Ordner außer Papierkorb/Gesendet) */
    fun messagesFrom(address: String): List<Message> = db.messagesFrom(address)

    /** Absender blockieren: künftige Mails landen gelesen in „Benachrichtigungen“, vorhandene werden gelöscht. */
    // ================================================================= Lesebestätigung
    suspend fun sendReadReceipt(m: Message): String? = withContext(Dispatchers.IO) {
        val acc = db.account(m.accountId) ?: return@withContext tr("Konto nicht gefunden")
        try {
            client(acc).sendReadReceipt(m.receiptTo.ifBlank { m.fromAddr }, m.subject, m.messageId, db.folderByRole(acc.id, FolderRole.SENT)?.fullName)
            db.clearReceiptRequest(m.id); null
        } catch (e: Exception) { friendly(e) }
    }

    // ================================================================= Ordner
    suspend fun createFolder(accountId: Long, name: String, insideInbox: Boolean): String? = withContext(Dispatchers.IO) {
        val acc = db.account(accountId) ?: return@withContext tr("Konto nicht gefunden")
        try {
            val parent = if (insideInbox) db.folderByRole(accountId, FolderRole.INBOX)?.fullName else null
            val full = client(acc).createFolder(name, parent)
            db.upsertFolder(acc.id, full, name.trim(), null); db.notifyChanged(); null
        } catch (e: Exception) { e.message?.takeIf { it.isNotBlank() && e is IllegalStateException } ?: friendly(e) }
    }

    suspend fun renameFolder(f: Folder, newName: String): String? = withContext(Dispatchers.IO) {
        val acc = db.account(f.accountId) ?: return@withContext tr("Konto nicht gefunden")
        try {
            val full = client(acc).renameFolder(f.fullName, newName)
            db.renameFolderLocal(f.id, full, newName.trim()); null
        } catch (e: Exception) { e.message?.takeIf { it.isNotBlank() && e is IllegalStateException } ?: friendly(e) }
    }

    suspend fun deleteFolder(f: Folder): String? = withContext(Dispatchers.IO) {
        val acc = db.account(f.accountId) ?: return@withContext tr("Konto nicht gefunden")
        try { client(acc).deleteFolder(f.fullName); db.deleteFolderLocal(f.id); null }
        catch (e: Exception) { e.message?.takeIf { it.isNotBlank() && e is IllegalStateException } ?: friendly(e) }
    }

    suspend fun blockSender(m: Message, domain: Boolean = false) {
        db.block(if (domain) m.fromAddr.substringAfter('@') else m.fromAddr, domain)
        markSpam(m, blockSender = false)
    }

    /** Abmelden von Newslettern mit einem Tipp (RFC 8058 One-Click, sonst Mail an mailto-Adresse). */
    suspend fun unsubscribe(m: Message): Pair<Boolean, String> = withContext(Dispatchers.IO) {
        val lines = m.unsubscribe?.lines()?.filter { it.isNotBlank() } ?: return@withContext false to tr("Keine Abmeldung möglich")
        val http = lines.firstOrNull { it.startsWith("http", true) }
        val mailto = lines.firstOrNull { it.startsWith("mailto:", true) }
        try {
            if (http != null && m.unsubscribePost) {
                val conn = URL(http).openConnection() as HttpURLConnection
                conn.requestMethod = "POST"; conn.doOutput = true; conn.connectTimeout = 10000; conn.readTimeout = 10000
                conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
                conn.outputStream.use { it.write("List-Unsubscribe=One-Click".toByteArray()) }
                val code = conn.responseCode; conn.disconnect()
                if (code in 200..299) { db.setCategoryForSender(m.fromAddr, Category.NEWSLETTER); return@withContext true to tr("Abgemeldet ✓") }
            }
            if (mailto != null) {
                val acc = db.account(m.accountId)!!
                val addr = mailto.removePrefix("mailto:").substringBefore('?')
                val subj = Regex("subject=([^&]*)", RegexOption.IGNORE_CASE).find(mailto)?.groupValues?.get(1)
                    ?.let { java.net.URLDecoder.decode(it, "UTF-8") } ?: "unsubscribe"
                val c = client(acc)
                c.send(c.buildMessage(addr, "", "", subj, "unsubscribe", emptyList(), null, null), null)
                return@withContext true to tr("Abmelde-Mail gesendet ✓")
            }
            if (http != null) return@withContext false to http // UI öffnet die Seite im Browser
            false to tr("Abmeldung fehlgeschlagen")
        } catch (e: Exception) { false to friendly(e) }
    }

    /** Mail als .eml-Datei (vollständig, mit Anhängen) – zum Teilen */
    suspend fun exportEml(m: Message): File = withContext(Dispatchers.IO) {
        val acc = db.account(m.accountId)!!; val f = db.folder(m.folderId)!!
        val raw = client(acc).rawMessage(f.fullName, m.uid) ?: error(tr("Mail nicht gefunden"))
        val dir = File(ctx.cacheDir, "attachments/eml").apply { mkdirs() }
        val name = m.subject.ifBlank { "mail" }.replace(Regex("[^\\p{L}\\p{N} ._-]"), "_").take(60).trim() + ".eml"
        File(dir, name).also { it.writeBytes(raw) }
    }

    /**
     * Für die Fehlersuche: Code der Mail (Original-HTML, sonst Text) für die Zwischenablage
     * und die komplette Mail als Textdatei in „Downloads“ (Android 10+). Liefert (Code, Dateiname).
     */
    suspend fun copyForClaude(m: Message): Pair<String, String?> = withContext(Dispatchers.IO) {
        val full = db.message(m.id) ?: m
        val eml = runCatching { exportEml(m).readText(Charsets.ISO_8859_1) }.getOrNull()
        val body = full.bodyHtml?.takeIf { it.isNotBlank() } ?: full.bodyText?.takeIf { it.isNotBlank() } ?: eml ?: error(tr("Mail nicht gefunden"))
        val head = "Mailwerk ${app.mailwerk.BuildConfig.VERSION_NAME} – Mail wird falsch angezeigt\nBetreff: ${full.subject}\nAbsender: ${full.fromName} <${full.fromAddr}>\n---\n"
        val code = head + body.take(400_000)
        var name: String? = null
        if (eml != null && android.os.Build.VERSION.SDK_INT >= 29) runCatching {
            name = "Mailwerk-Mail-" + full.subject.ifBlank { "mail" }.replace(Regex("[^\\p{L}\\p{N} ._-]"), "_").take(40).trim() + ".txt"
            val cv = android.content.ContentValues().apply {
                put(android.provider.MediaStore.Downloads.DISPLAY_NAME, name); put(android.provider.MediaStore.Downloads.MIME_TYPE, "text/plain")
            }
            val uri = ctx.contentResolver.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv)!!
            ctx.contentResolver.openOutputStream(uri)!!.use { it.write(eml.toByteArray(Charsets.ISO_8859_1)) }
        }.onFailure { name = null }
        code to name
    }

    suspend fun downloadAttachment(m: Message, a: Attachment): File = withContext(Dispatchers.IO) {
        a.localPath?.let { File(it) }?.takeIf { it.exists() }?.let { return@withContext it }
        val acc = db.account(m.accountId)!!; val f = db.folder(m.folderId)!!
        val dir = File(ctx.cacheDir, "attachments/${a.id}").apply { mkdirs() }
        val safe = a.name.replace(Regex("[/\\\\:*?\"<>|]"), "_").ifBlank { "anhang" }
        val out = File(dir, safe)
        client(acc).downloadPart(f.fullName, m.uid, a.partPath) { input -> out.outputStream().use { input.copyTo(it) } }
        db.setAttachmentPath(a.id, out.absolutePath)
        out
    }

    // ================================================================= Senden
    /** Versendet sofort (vom SendWorker aufgerufen). */
    suspend fun sendNow(outboxId: Long): String? = withContext(Dispatchers.IO) {
        val o = db.outboxItem(outboxId) ?: return@withContext null
        val acc = db.account(o.accountId) ?: return@withContext tr("Konto nicht gefunden")
        db.saveOutbox(o.copy(status = OutboxStatus.SENDING))
        try {
            val atts = o.attachments.lines().filter { it.isNotBlank() }.map { readUri(Uri.parse(it)) }
            val c = client(acc)
            val logo = acc.logoPath?.let { File(it) }?.takeIf { it.exists() }?.let {
                OutgoingAttachment("logo." + it.extension.ifBlank { "png" }, if (it.extension.equals("jpg", true) || it.extension.equals("jpeg", true)) "image/jpeg" else "image/png", it.readBytes())
            }
            val msg = c.buildMessage(o.to, o.cc, o.bcc, o.subject, o.body, atts, o.inReplyTo, o.references, logo, o.readReceipt)
            c.send(msg, db.folderByRole(acc.id, FolderRole.SENT)?.fullName)
            (parseAddrs(o.to) + parseAddrs(o.cc) + parseAddrs(o.bcc)).forEach { (a, n) -> db.touchContact(a, n, sent = true) }
            db.deleteOutbox(o.id)
            if (o.remindIfNoReplyDays > 0) pendingReminders[Threads.key(acc.id, o.subject, null)] =
                System.currentTimeMillis() + o.remindIfNoReplyDays * 86_400_000L
            runCatching { sync() }
            // Erinnerung an der gesendeten Nachricht festmachen
            pendingReminders.toMap().forEach { (key, at) ->
                db.thread(key).lastOrNull { it.folderRole == FolderRole.SENT }?.let { db.updateFlags(it.id, remindAt = at); pendingReminders.remove(key) }
            }
            null
        } catch (e: Exception) {
            val msg = friendly(e)
            db.saveOutbox(o.copy(status = OutboxStatus.FAILED, error = msg))
            Notifier.sendFailed(ctx, o, msg)
            msg
        }
    }

    private val pendingReminders = mutableMapOf<String, Long>()

    private fun readUri(uri: Uri): OutgoingAttachment {
        val cr = ctx.contentResolver
        var name = uri.lastPathSegment ?: "anhang"
        cr.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst()) c.getString(0)?.let { name = it }
        }
        val mime = cr.getType(uri) ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase())
            ?: "application/octet-stream"
        val bytes = cr.openInputStream(uri)?.use { it.readBytes() } ?: error(tr("Anhang {0} kann nicht gelesen werden", name))
        return OutgoingAttachment(name, mime, bytes)
    }

    companion object {
        /** Einladung für einen vergangenen Termin – nicht automatisch eingetragen */
        const val STATUS_OLD = "old"
        /** bei Verbesserungen der Texterkennung erhöhen -> letzte Tage werden einmal neu durchsucht */
        const val TEXT_DETECTION_VERSION = 2
        @Volatile private var inst: Repository? = null
        fun get(ctx: Context) = inst ?: synchronized(this) { inst ?: Repository(ctx.applicationContext).also { inst = it } }

        val palette = listOf(0xFF1E88E5, 0xFFE53935, 0xFF43A047, 0xFF8E24AA, 0xFFFB8C00, 0xFF00897B, 0xFF3949AB, 0xFFD81B60).map { it.toInt() }

        fun parseAddrs(s: String): List<Pair<String, String>> = runCatching {
            InternetAddress.parse(s.replace(';', ','), false).map { it.address to (it.personal ?: "") }
        }.getOrDefault(emptyList())
    }
}
