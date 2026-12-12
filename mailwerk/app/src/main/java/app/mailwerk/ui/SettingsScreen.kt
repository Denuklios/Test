package app.mailwerk.ui

import app.mailwerk.tr

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Rule
import androidx.compose.material.icons.outlined.Block
import androidx.compose.material.icons.outlined.BeachAccess
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Drafts
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.mailwerk.data.OutboxStatus
import app.mailwerk.data.SwipeAction
import app.mailwerk.data.Template
import app.mailwerk.data.ThemeMode
import app.mailwerk.sync.Scheduler

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun SubScaffold(vm: MainViewModel, title: String, fab: @Composable () -> Unit = {}, content: @Composable (Modifier) -> Unit) {
    Scaffold(containerColor = MaterialTheme.colorScheme.background, topBar = {
        TopAppBar(title = { Text(title, style = MaterialTheme.typography.headlineSmall) },
            colors = androidx.compose.material3.TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background), navigationIcon = { IconButton(onClick = { vm.pop() }) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, tr("Zurück")) } })
    }, floatingActionButton = fab) { pad -> content(Modifier.padding(pad).fillMaxSize()) }
}

@Composable
fun SettingsScreen(vm: MainViewModel) {
    val p = vm.prefs
    val ctx = LocalContext.current
    var v by remember { mutableIntStateOf(0) } // erzwingt Neuzeichnen nach Änderungen
    fun changed() { v++; vm.settingsVersion.value++ }
    val accounts by vm.accounts.collectAsState()

    SubScaffold(vm, tr("Einstellungen")) { mod ->
        key(v) {
            Column(mod.verticalScroll(rememberScrollState())) {
                SectionTitle(tr("Konten"))
                accounts.forEach { a ->
                    ListItem(headlineContent = { Text(a.email) }, supportingContent = { Text(tr("{0} · Signatur & Server bearbeiten", a.imapHost)) },
                        leadingContent = { Avatar(a.name, a.email) }, modifier = Modifier.clickable { vm.push(Screen.AccountSetup(a.id)) })
                }
                vm.pendingPresets.collectAsState().value.forEach { pr ->
                    ListItem(headlineContent = { Text(pr.email) }, supportingContent = { Text(tr("Passwort fehlt noch – tippen zum Verbinden"), color = MaterialTheme.colorScheme.tertiary) },
                        leadingContent = { Avatar(pr.name, pr.email) }, modifier = Modifier.clickable { vm.push(Screen.AccountSetup()) })
                }
                ListItem(headlineContent = { Text(tr("Konto hinzufügen")) }, leadingContent = { Icon(Icons.Outlined.Add, null) },
                    modifier = Modifier.clickable { vm.push(Screen.AccountSetup()) })

                SectionTitle(tr("Hervorheben"))
                Text(tr("Neue Mails für diese Postfächer erscheinen groß mit blinkendem Logo und einer auffälligen Benachrichtigung. Das Logo legst du beim Konto unter „Signatur“ fest."),
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(horizontal = 16.dp))
                accounts.forEach { a ->
                    Toggle(a.name.ifBlank { a.email }, a.email + if (a.logoPath == null) tr(" · noch kein Logo") else "", p.isHighlighted(a)) { on ->
                        val cur = p.highlightAccounts ?: accounts.filter { p.isHighlighted(it) }.map { it.id }.toSet()
                        p.highlightAccounts = if (on) cur + a.id else cur - a.id; changed()
                    }
                }
                if (accounts.any { p.isHighlighted(it) }) TextButton(onClick = {
                    val a = accounts.first { p.isHighlighted(it) }
                    vm.db.listMessages(null, null, null).firstOrNull { it.accountId == a.id }?.let { vm.highlight.value = MainViewModel.Highlight(a, listOf(it)) }
                }, modifier = Modifier.padding(horizontal = 8.dp)) { Text(tr("Vorschau zeigen")) }

                SectionTitle(tr("Posteingang"))
                Toggle(tr("Smart Inbox"), tr("Mails automatisch in Wichtig / Newsletter / Benachrichtigungen sortieren"), p.smartInbox) {
                    p.smartInbox = it; vm.category.value = if (it) app.mailwerk.data.Category.PEOPLE else null; changed()
                }
                Toggle(tr("Als Unterhaltungen gruppieren"), tr("Antworten zum selben Thema zusammenfassen"), p.groupThreads) { p.groupThreads = it; changed() }
                Choice(tr("Nach rechts wischen"), SwipeAction.entries, p.swipeRight, { it.label }) { p.swipeRight = it; changed() }
                Choice(tr("Nach links wischen"), SwipeAction.entries, p.swipeLeft, { it.label }) { p.swipeLeft = it; changed() }

                SectionTitle(tr("Datenschutz"))
                Toggle(tr("Externe Bilder blockieren"), tr("Verhindert, dass Absender sehen, wann und wo du Mails öffnest. Tracking-Pixel werden immer entfernt."),
                    p.blockRemoteImages) { p.blockRemoteImages = it; changed() }

                SectionTitle(tr("Regeln & Schutz"))
                val rulesCount = remember(v) { vm.db.rules().size }
                val blockCount = remember(v) { vm.db.blocklist().size }
                ListItem(headlineContent = { Text(tr("Regeln & Filter")) }, supportingContent = { Text(if (rulesCount == 0) tr("Mails automatisch verschieben, markieren, weiterleiten …") else tr("{0} Regel(n)", rulesCount)) },
                    leadingContent = { Icon(Icons.Outlined.Rule, null) }, modifier = Modifier.clickable { vm.push(Screen.Rules()) })
                ListItem(headlineContent = { Text(tr("Spam & gesperrte Absender")) }, supportingContent = { Text(if (blockCount == 0) tr("Noch niemand gesperrt") else tr("{0} gesperrt – landen direkt im Spam", blockCount)) },
                    leadingContent = { Icon(Icons.Outlined.Block, null) }, modifier = Modifier.clickable { vm.push(Screen.Blocklist) })
                ListItem(headlineContent = { Text(tr("Abwesenheitsnotiz")) }, supportingContent = { Text(if (p.vacationActive()) tr("Aktiv") else if (p.vacationOn) tr("Geplant") else tr("Aus")) },
                    leadingContent = { Icon(Icons.Outlined.BeachAccess, null) }, modifier = Modifier.clickable { vm.push(Screen.Vacation) })

                SectionTitle(tr("Familienkalender"))
                val fam = vm.repo.family
                ListItem(headlineContent = { Text(tr("Familienkalender")) },
                    supportingContent = { Text(if (fam.connected) tr("Verbunden mit „{0}“ – Termine aus Mails werden eingetragen", fam.groupName) else tr("Termine aus E-Mails automatisch in den gemeinsamen Kalender")) },
                    leadingContent = { Icon(Icons.Outlined.CalendarMonth, null) }, modifier = Modifier.clickable { vm.push(Screen.FamilyCalendar) })

                SectionTitle(tr("Senden"))
                Choice(tr("„Senden rückgängig“-Zeit"), listOf(0, 5, 10, 20, 30), p.undoSeconds, { if (it == 0) tr("Aus") else "$it s" }) { p.undoSeconds = it; changed() }
                ListItem(headlineContent = { Text(tr("Vorlagen (Schnellantworten)")) }, modifier = Modifier.clickable { vm.push(Screen.Templates) })

                SectionTitle(tr("Abgleich & Benachrichtigungen"))
                Toggle(tr("Sofort-Benachrichtigung (Push)"), tr("Neue Mails erscheinen in Sekunden (IMAP IDLE). Braucht etwas mehr Akku als der Abruf alle 15 Minuten."), p.pushEnabled) {
                    p.pushEnabled = it; if (it) app.mailwerk.sync.PushService.ensure(ctx) else app.mailwerk.sync.PushService.stop(ctx); changed()
                }
                val pm = ctx.getSystemService(android.os.PowerManager::class.java)
                if (p.pushEnabled && !pm.isIgnoringBatteryOptimizations(ctx.packageName)) ListItem(
                    headlineContent = { Text(tr("Akku-Optimierung ausschalten")) },
                    supportingContent = { Text(tr("Empfohlen, damit Android die Push-Verbindung nicht im Standby trennt."), color = MaterialTheme.colorScheme.tertiary) },
                    modifier = Modifier.clickable { requestBatteryExemption(ctx) })
                Choice(tr("Neue Mails abrufen"), listOf(15, 30, 60, 180, 0), p.syncMinutes, { if (it == 0) tr("Nur manuell") else if (it < 60) tr("alle {0} Min.", it) else tr("alle {0} Std.", it / 60) }) {
                    p.syncMinutes = it; Scheduler.schedulePeriodic(ctx, it); changed()
                }
                Choice(tr("Zeitraum beim ersten Laden"), listOf(14, 30, 60, 180, 365), p.initialSyncDays, { tr("{0} Tage", it) }) { p.initialSyncDays = it; changed() }
                Toggle(tr("Nur bei wichtigen Mails benachrichtigen"), tr("Keine Störung durch Newsletter und automatische Benachrichtigungen"), p.notifyOnlyImportant) {
                    p.notifyOnlyImportant = it; changed()
                }

                SectionTitle(tr("Darstellung"))
                Choice(tr("Design"), ThemeMode.entries, p.theme, { it.label }) { p.theme = it; changed() }
                if (android.os.Build.VERSION.SDK_INT >= 31) Toggle(tr("Farben vom Hintergrundbild"), tr("Material You statt der Mailwerk-Farben"), p.dynamicColor) {
                    p.dynamicColor = it; changed()
                }

                SectionTitle(tr("App"))
                val upd by vm.update.collectAsState()
                val prog by vm.updateProgress.collectAsState()
                if (!app.mailwerk.sync.Updater.enabled) ListItem(headlineContent = { Text(tr("Version {0}", app.mailwerk.BuildConfig.VERSION_NAME)) },
                    supportingContent = { Text(tr("Updates kommen über den Play Store")) })
                if (app.mailwerk.BuildConfig.PRIVACY_URL.isNotEmpty()) ListItem(headlineContent = { Text(tr("Datenschutzerklärung")) },
                    modifier = Modifier.clickable { openUrl(ctx, app.mailwerk.BuildConfig.PRIVACY_URL) })
                if (app.mailwerk.sync.Updater.enabled) ListItem(headlineContent = { Text(tr("Version {0}", app.mailwerk.BuildConfig.VERSION_NAME)) },
                    supportingContent = { Text(when {
                        prog != null -> tr("Update wird geladen … {0} %", ((prog ?: 0f) * 100).toInt())
                        upd != null -> tr("Version {0} verfügbar – tippen zum Installieren", upd!!.versionName)
                        else -> tr("Tippen, um nach Updates zu suchen")
                    }) },
                    modifier = Modifier.clickable { if (upd != null) vm.installUpdate() else vm.checkUpdate(manual = true) })
                if (app.mailwerk.sync.Updater.enabled) Toggle(tr("Automatisch nach Updates suchen"), null, p.autoUpdateCheck) { p.autoUpdateCheck = it; changed() }
                if (app.mailwerk.sync.Updater.enabled && p.autoUpdateCheck) Toggle(tr("Updates automatisch installieren"),
                    tr("Neue Versionen werden im Hintergrund geladen und ohne Rückfrage installiert (Android 12+; beim ersten Mal fragt Android einmal nach)."),
                    p.autoInstall) { p.autoInstall = it; changed() }
                HorizontalDivider(Modifier.padding(top = 16.dp))
                Text(tr("Mailwerk {0} · Alle Daten bleiben auf deinem Gerät und bei deinem Mail-Anbieter. Keine Cloud, keine Werbung, kein Tracking.", app.mailwerk.BuildConfig.VERSION_NAME),
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(16.dp))
                Spacer(Modifier.height(40.dp))
            }
        }
    }
}

@android.annotation.SuppressLint("BatteryLife")
fun requestBatteryExemption(ctx: android.content.Context) {
    if (!app.mailwerk.BuildConfig.SELF_UPDATE) {
        // Play-Store-Version: nur die Einstellungsseite öffnen (direkte Anfrage ist dort eingeschränkt)
        runCatching { ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) }
        return
    }
    runCatching {
        ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
            android.net.Uri.parse("package:${ctx.packageName}")).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
    }.onFailure {
        runCatching { ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}

@Composable
private fun key(v: Int, content: @Composable () -> Unit) = androidx.compose.runtime.key(v) { content() }

@Composable
private fun Toggle(title: String, sub: String?, value: Boolean, on: (Boolean) -> Unit) {
    ListItem(headlineContent = { Text(title) }, supportingContent = sub?.let { { Text(it) } },
        trailingContent = { Switch(value, on) }, modifier = Modifier.clickable { on(!value) })
}

@Composable
private fun <T> Choice(title: String, options: List<T>, value: T, label: (T) -> String, on: (T) -> Unit) {
    Column(Modifier.padding(horizontal = 16.dp, vertical = 6.dp)) {
        Text(title, style = MaterialTheme.typography.bodyLarge)
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            options.forEach { o -> FilterChip(selected = o == value, onClick = { on(o) }, label = { Text(label(o)) }) }
        }
    }
}

@Composable
fun OutboxScreen(vm: MainViewModel) {
    val changes by vm.db.changes.collectAsState()
    val items = remember(changes) { vm.db.outbox() }
    SubScaffold(vm, tr("Postausgang & Entwürfe")) { mod ->
        if (items.isEmpty()) Column(mod.padding(32.dp)) { Text(tr("Keine geplanten Mails oder Entwürfe.")) }
        else LazyColumn(mod) {
            items(items, key = { it.id }) { o ->
                val (icon, info, color) = when (o.status) {
                    OutboxStatus.SCHEDULED -> Triple(Icons.Outlined.Schedule, tr("Geplant: {0}", MainViewModel.fmt(o.sendAt)), MaterialTheme.colorScheme.primary)
                    OutboxStatus.FAILED -> Triple(Icons.Outlined.ErrorOutline, tr("Fehler: {0}", o.error), Color(0xFFC62828))
                    OutboxStatus.SENDING -> Triple(Icons.Outlined.Schedule, tr("Wird gesendet …"), MaterialTheme.colorScheme.primary)
                    else -> Triple(Icons.Outlined.Drafts, tr("Entwurf"), MaterialTheme.colorScheme.onSurfaceVariant)
                }
                ListItem(headlineContent = { Text(o.subject.ifBlank { tr("(kein Betreff)") }) },
                    supportingContent = { Column { Text(tr("An: {0}", o.to)); Text(info, color = color) } },
                    leadingContent = { Icon(icon, null, tint = color) },
                    trailingContent = {
                        Row {
                            if (o.status == OutboxStatus.FAILED) IconButton(onClick = { vm.retry(o) }) { Icon(Icons.Outlined.Refresh, tr("Erneut senden")) }
                            IconButton(onClick = { app.mailwerk.sync.Scheduler.cancelSend(vm.getApplication(), o.id); vm.db.deleteOutbox(o.id) }) {
                                Icon(Icons.Outlined.Delete, tr("Löschen"))
                            }
                        }
                    },
                    modifier = Modifier.clickable { if (o.status != OutboxStatus.SENDING) vm.openOutbox(o) })
                HorizontalDivider()
            }
        }
    }
}

@Composable
fun TemplatesScreen(vm: MainViewModel) {
    val changes by vm.db.changes.collectAsState()
    val list = remember(changes) { vm.db.templates() }
    var edit by remember { mutableStateOf<Template?>(null) }
    SubScaffold(vm, tr("Vorlagen"), fab = {
        FloatingActionButton(onClick = { edit = Template(name = "", body = "") }) { Icon(Icons.Outlined.Add, tr("Neue Vorlage")) }
    }) { mod ->
        LazyColumn(mod) {
            items(list, key = { it.id }) { t ->
                ListItem(headlineContent = { Text(t.name) }, supportingContent = { Text(t.body, maxLines = 2) },
                    trailingContent = { IconButton(onClick = { vm.db.deleteTemplate(t.id) }) { Icon(Icons.Outlined.Delete, tr("Löschen")) } },
                    modifier = Modifier.clickable { edit = t })
            }
        }
    }
    edit?.let { t ->
        var name by remember(t) { mutableStateOf(t.name) }
        var body by remember(t) { mutableStateOf(t.body) }
        AlertDialog(onDismissRequest = { edit = null }, title = { Text(if (t.id == 0L) tr("Neue Vorlage") else tr("Vorlage bearbeiten")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(name, { name = it }, label = { Text(tr("Name")) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(body, { body = it }, label = { Text(tr("Text")) }, minLines = 4, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = { TextButton(enabled = name.isNotBlank(), onClick = { vm.db.saveTemplate(t.copy(name = name, body = body)); edit = null }) { Text(tr("Speichern")) } },
            dismissButton = { TextButton(onClick = { edit = null }) { Text(tr("Abbrechen")) } })
    }
}
