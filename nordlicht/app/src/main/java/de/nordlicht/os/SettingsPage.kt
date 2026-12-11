package de.nordlicht.os

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.ScrollView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Nordlichts eigene Systemsteuerung – alles, was man einstellen kann. */
class SettingsPage(private val act: HomeActivity) {
    private val ctx: Context = act
    private val prefs = Prefs(ctx)
    private val col = ctx.vbox()
    private val scroll = ScrollView(ctx).apply { isVerticalScrollBarEnabled = false; clipToPadding = false }

    fun show() {
        scroll.addView(col)
        scroll.setPadding(Nord.dpi(ctx, 16), act.insetTop + Nord.dpi(ctx, 16), Nord.dpi(ctx, 16), act.insetBottom + Nord.dpi(ctx, 30))
        render()
        act.overlay.page(scroll)
    }

    private fun dpi(v: Int) = Nord.dpi(ctx, v)

    fun render() {
        val y = scroll.scrollY
        col.removeAllViews()
        val t = NordTheme.current(ctx)
        val head = ctx.hbox()
        head.addView(ctx.text("Systemsteuerung", 32f, Nord.TEXT, Nord.thin), lp(0, WRAP, 1f))
        head.addView(GlyphView(ctx, "x", Nord.TEXT_DIM).apply { setOnClickListener { act.overlay.back() } }, lp(dpi(40), dpi(40)))
        col.addView(head, lp())
        col.addView(ctx.text("Nordlicht OS ${Updater.currentName(ctx)}", 13f, t.accent), lp().apply { topMargin = dpi(4) })

        // ---- Aussehen ----
        val look = section("Erscheinungsbild")
        look.addView(label("Thema"), lp())
        look.addView(chips(listOf("auto" to "Automatisch") + (NordTheme.ALL + Themes.installed(ctx)).map { it.id to it.name }, prefs.theme) { prefs.theme = it; act.themeChanged() }, lp())
        look.addView(ctx.glassButton("Themen-Laden – neue Themen holen", t.accent) { ThemeStore(act) { render() }.show() }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })
        look.addView(ctx.text("Automatisch: morgens Glut, tagsüber Polartag, abends Tiefsee, nachts Nordlicht", 12f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(6) })
        look.addView(label("Symbole"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(listOf("glas" to "Glaskugel", "einheitlich" to "Einheitlich", "pur" to "Rund pur"), prefs.iconStyle) { prefs.iconStyle = it; act.themeChanged() }, lp())
        look.addView(label("Form der Themen-Symbole"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(listOf("rund" to "Rund", "eckig" to "Eckig, abgerundet"), prefs.iconShape) { prefs.iconShape = it; act.themeChanged() }, lp())
        look.addView(label("Uhr"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(listOf("duenn" to "Hauchdünn", "kraeftig" to "Kräftig", "analog" to "Zeiger"), prefs.clockStyle) { prefs.clockStyle = it; act.themeChanged() }, lp())
        look.addView(label("Startbildschirm"), lp().apply { topMargin = dpi(16) })
        val editRow = ctx.hbox()
        editRow.addView(ctx.glassButton("Anpassen & verschieben", t.accent) { act.overlay.closeAll(); act.closeSettings(); act.home.setEditing(true) }, lp(WRAP, WRAP).apply { marginEnd = dpi(10) })
        editRow.addView(ctx.glassButton("+ Widget") { WidgetPicker(act).show() }, lp(WRAP, WRAP))
        look.addView(editRow, lp())
        look.addView(ctx.text("Uhr, Datum, Wetter, Termine, Suche und Widgets frei untereinander anordnen. Auch: lange auf freie Fläche tippen.", 12f, Nord.TEXT_FAINT).apply { setLineSpacing(0f, 1.15f) }, lp().apply { topMargin = dpi(6) })
        look.addView(label("Anordnung der Apps"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(HomeStyles.ALL, prefs.homeStyle) { prefs.homeStyle = it; act.themeChanged() }, lp())
        look.addView(ctx.text("Schnellfach: fester Bereich mit Seiten · Ring: Apps im Kreis zum Drehen · Blasen: Waben, in der Mitte groß · Bogen: Liste am Bogen mit Buchstaben", 12f, Nord.TEXT_FAINT).apply { setLineSpacing(0f, 1.15f) }, lp().apply { topMargin = dpi(6) })
        look.addView(label("Zeilen im Schnellfach"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(listOf("1" to "1", "2" to "2", "3" to "3"), prefs.panelRows.toString()) { prefs.panelRows = it.toInt(); act.themeChanged() }, lp())
        look.addView(label("Spalten"), lp().apply { topMargin = dpi(16) })
        look.addView(chips(listOf("3" to "3", "4" to "4", "5" to "5"), prefs.columns.toString()) { prefs.columns = it.toInt(); act.themeChanged() }, lp())
        look.addView(switch("App-Namen anzeigen", prefs.showLabels) { prefs.showLabels = it; act.themeChanged() }, lp())
        look.addView(switch("Bewegtes Nordlicht", prefs.animations) { prefs.animations = it; act.themeChanged() }, lp())
        look.addView(switch("Sterne am Himmel", prefs.stars) { prefs.stars = it; act.themeChanged() }, lp())
        look.addView(switch("Startanimation nach dem Einschalten", prefs.bootAnimation) { prefs.bootAnimation = it }, lp())
        look.addView(switch("Klang zur Startanimation (Weihnachten: Glöckchen)", prefs.bootSound) { prefs.bootSound = it }, lp())
        if (JarvisListenService.hasModel(ctx)) look.addView(switch("Jarvis hört auf „Jarvis“", prefs.jarvisWake) {
            prefs.jarvisWake = it
            if (it) { act.askPermission(android.Manifest.permission.RECORD_AUDIO); JarvisListenService.start(ctx) } else JarvisListenService.stop(ctx)
        }, lp())
        if (JarvisListenService.hasModel(ctx) && prefs.jarvisWake && !android.provider.Settings.canDrawOverlays(ctx))
            look.addView(ctx.glassButton("„Jarvis“ auch in anderen Apps erlauben") { act.askOverlayPermission() }, lp(WRAP, WRAP).apply { topMargin = dpi(10) })
        look.addView(switch("Jarvis liest mir morgens den Überblick vor", prefs.jarvisMorning) { prefs.jarvisMorning = it }, lp())
        ryanRows(look)
        look.addView(switch("Lichtwelle beim Entsperren", prefs.unlockAnimation) { prefs.unlockAnimation = it }, lp())
        look.addView(switch("Spürbares Antippen", prefs.haptics) { prefs.haptics = it }, lp())
        look.addView(ctx.glassButton("Startanimation jetzt zeigen") { act.overlay.back(); act.playBoot() }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })

        // ---- Ganzes Handy ----
        val whole = section("Ganzes Handy im Nordlicht-Stil")
        whole.addView(ctx.text("Setzt das Nordlicht auch auf den Sperrbildschirm. Nothing OS übernimmt daraus die Farben für Schnellzugriff, Tastatur und Einstellungen.", 13f, Nord.TEXT_DIM).apply { setLineSpacing(0f, 1.2f) }, lp())
        whole.addView(ctx.glassButton("Nordlicht fürs ganze Handy setzen", t.accent) { act.applySystemWallpaper() }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })
        whole.addView(ctx.glassButton(if (act.isDefaultHome()) "Ist Startbildschirm ✓" else "Als Startbildschirm festlegen") { act.requestHomeRole() }, lp(WRAP, WRAP).apply { topMargin = dpi(10) })

        // ---- Startseite ----
        val home = section("Startseite")
        home.addView(row("Begrüßung", prefs.greetingName.ifEmpty { "ohne Namen" }) {
            act.overlay.input("Wie soll ich dich nennen?", "Name", prefs.greetingName) { s -> prefs.greetingName = s.trim(); act.themeChanged(); render() }
        }, lp())
        home.addView(switch("Wetter anzeigen", prefs.showWeather) { prefs.showWeather = it; act.refreshData(false) }, lp())
        home.addView(row("Wetter-Ort", prefs.weatherPlace.ifEmpty { "Standort des Handys" }) {
            act.overlay.input("Wetter-Ort", "leer = Standort des Handys", prefs.weatherPlace) { s -> prefs.weatherPlace = s.trim(); act.refreshData(true); render() }
        }, lp())
        home.addView(switch("Nächste Termine anzeigen", prefs.showAgenda) { prefs.showAgenda = it; act.refreshData(false) }, lp())
        home.addView(switch("Auch Termine aus dem Handy-Kalender", prefs.useDeviceCalendar) { prefs.useDeviceCalendar = it; act.refreshData(true) }, lp())

        // ---- Das Beste der beliebten Startbildschirme ----
        val plus = section("Extras")
        extras = plus
        plus.addView(permRow("Mitteilungspunkte an den Symbolen", Notifs.enabled(ctx)) {
            act.startSafe(Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }, lp())
        plus.addView(ctx.text("Zeigt an jeder App, wie viele Mitteilungen warten – lange tippen zeigt sie an.", 12f, Nord.TEXT_FAINT).apply { setPadding(0, dpi(4), 0, 0) }, lp())
        val packs = IconPacks.installed(ctx)
        plus.addView(row("Symbolpaket", packs.firstOrNull { it.first == prefs.iconPack }?.second ?: "keins") {
            val items = ArrayList<Pair<String, () -> Unit>>()
            items += (if (prefs.iconPack.isEmpty()) "● Keins (Nordlicht-Symbole)" else "Keins (Nordlicht-Symbole)") to { prefs.iconPack = ""; act.appsChanged(); act.themeChanged(); render() }
            for ((pkg, name) in packs) items += (if (prefs.iconPack == pkg) "● $name" else name) to { prefs.iconPack = pkg; IconPacks.reset(); act.appsChanged(); act.themeChanged(); render() }
            items += "Symbolpakete im Play Store suchen …" to { act.startSafe(Intent(Intent.ACTION_VIEW, android.net.Uri.parse("market://search?q=icon%20pack&c=apps")), Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://play.google.com/store/search?q=icon%20pack&c=apps"))) }
            act.overlay.menu("Symbolpaket", items)
        }, lp())
        plus.addView(switch("Vorschläge oben in „Alle Apps“", prefs.suggestions) { prefs.suggestions = it }, lp())
        plus.addView(label("Gesten auf dem Startbildschirm").apply { setPadding(0, dpi(18), 0, dpi(2)) }, lp())
        for ((g, name) in listOf("doppel" to "Doppelt tippen", "oben" to "Nach oben wischen", "unten" to "Nach unten wischen", "links" to "Nach links wischen", "rechts" to "Nach rechts wischen")) {
            val cur = Gestures.get(ctx, g, act.GESTURE_DEFAULTS[g] ?: "nichts")
            plus.addView(row(name, Gestures.ACTIONS.firstOrNull { it.first == cur }?.second ?: "Nichts") {
                act.overlay.menu(name, Gestures.ACTIONS.map { (id, n) -> (if (id == cur) "● $n" else n) to { Gestures.set(ctx, g, id); render() } })
            }, lp())
        }
        plus.addView(label("Sicherung").apply { setPadding(0, dpi(18), 0, dpi(2)) }, lp())
        plus.addView(row("Einstellungen sichern", "Startseite, Ordner, Leiste, Thema, Gesten … als Datei") { act.backupSave() }, lp())
        plus.addView(row("Sicherung einspielen", "z. B. nach einem neuen Handy") { act.backupLoad() }, lp())

        // ---- Familienkalender ----
        val fam = section("Familienkalender")
        val status = when {
            !Familienkalender.connected(ctx) -> "Nicht verbunden"
            Familienkalender.lastError(ctx) != null -> "Fehler: " + Familienkalender.lastError(ctx)
            Familienkalender.lastOk(ctx) > 0 -> "Verbunden als ${BuildConfig.FK_ME} · zuletzt " + SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(Familienkalender.lastOk(ctx)))
            else -> "Verbunden als ${BuildConfig.FK_ME}"
        }
        fam.addView(ctx.text(status, 14f, Nord.TEXT_DIM), lp())
        fam.addView(ctx.glassButton("Jetzt abgleichen") { act.refreshData(true); act.overlay.toast("Wird abgeglichen …") }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })

        // ---- Nordlicht-Apps ----
        val own = section("Nordlicht-Apps")
        own.addView(ctx.text("Kamera, Galerie, Uhr, Rechner, Notizen, Kontakte, Netz, Musik, Kalender und Wetter sind eingebaut. Andere Apps öffnen beim Fotografieren, Wecker-Stellen oder bei Links ebenfalls Nordlicht.", 13f, Nord.TEXT_DIM).apply { setLineSpacing(0f, 1.2f) }, lp())
        own.addView(ctx.glassButton(if (TelefonApp.isInstalled(ctx)) "Telefon & Nachrichten installiert ✓" else "Telefon & Nachrichten installieren", t.accent) {
            if (TelefonApp.isInstalled(ctx)) act.startSafe(Intent().setClassName(TelefonApp.PKG, "de.nordlicht.telefon.PhoneActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) else act.offerCompanion()
        }, lp(WRAP, WRAP).apply { topMargin = dpi(10); bottomMargin = dpi(6) })
        own.addView(switch("Android-Originale ausblenden", prefs.replaceSystem) { prefs.replaceSystem = it; act.appsChanged() }, lp())
        own.addView(ctx.glassButton(if (act.isBrowserRole()) "Netz ist Standard-Browser ✓" else "Netz als Standard-Browser", t.accent) { act.requestBrowserRole() }, lp(WRAP, WRAP).apply { topMargin = dpi(10) })
        own.addView(ctx.glassButton("Weitere Standard-Apps wählen") { act.startSafe(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)) }, lp(WRAP, WRAP).apply { topMargin = dpi(10) })

        // ---- Apps ----
        val apps = section("Apps")
        val hidden = prefs.hidden.mapNotNull { act.apps.byKey(it) }
        apps.addView(row("Ausgeblendete Apps", if (hidden.isEmpty()) "keine" else "${hidden.size}") {
            if (hidden.isEmpty()) act.overlay.toast("Keine ausgeblendeten Apps")
            else act.overlay.menu("Wieder einblenden", hidden.map { a -> a.label to { prefs.hidden = prefs.hidden.apply { remove(a.key) }; act.appsChanged(); render() } })
        }, lp())
        apps.addView(row("Eigene App-Namen", "${prefs.renames().length()} geändert") {
            act.overlay.confirm("Namen zurücksetzen?", "Alle selbst vergebenen App-Namen werden gelöscht.", "Zurücksetzen") {
                prefs.sp.edit().remove("renames").apply(); act.appsChanged(); render()
            }
        }, lp())

        // ---- Berechtigungen ----
        val perm = section("Zugriffe")
        fun granted(p: String) = ctx.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
        perm.addView(permRow("Kalender", granted(Manifest.permission.READ_CALENDAR)) { act.askPermission(Manifest.permission.READ_CALENDAR) }, lp())
        perm.addView(permRow("Kontakte (Suche)", granted(Manifest.permission.READ_CONTACTS)) { act.askPermission(Manifest.permission.READ_CONTACTS) }, lp())
        perm.addView(permRow("Ungefährer Standort (Wetter)", granted(Manifest.permission.ACCESS_COARSE_LOCATION)) { act.askPermission(Manifest.permission.ACCESS_COARSE_LOCATION) }, lp())
        perm.addView(permRow("Helligkeit & Drehen steuern", Settings.System.canWrite(ctx)) { act.askWriteSettings("Helligkeit und Drehen") }, lp())
        perm.addView(permRow("Ruhe-Modus steuern", ctx.getSystemService(NotificationManager::class.java).isNotificationPolicyAccessGranted) { act.askDndAccess() }, lp())
        perm.addView(permRow("Updates selbst installieren", Updater.canInstall(ctx)) { act.askInstallPermission() }, lp())

        // ---- Über ----
        val about = section("Über Nordlicht OS")
        val last = Updater.lastCheck(ctx)
        about.addView(row("Version ${Updater.currentName(ctx)}", "Antippen: nach Update suchen" + if (last > 0) " · zuletzt " + SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(last)) else "") {
            act.checkUpdates(manual = true)
        }, lp())
        Updater.status(ctx)?.let { s ->
            about.addView(ctx.text(s, 13f, 0xFFFF9A7A.toInt()).apply { setLineSpacing(0f, 1.2f) }, lp().apply { topMargin = dpi(8) })
            about.addView(ctx.glassButton("Über Browser installieren") { act.startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE))) }, lp(WRAP, WRAP).apply { topMargin = dpi(10) })
        }
        about.addView(row("Erweiterte Systemeinstellungen", "für alles Übrige") { act.startSafe(Intent(Settings.ACTION_SETTINGS)) }, lp())
        about.addView(row("Einrichtung wiederholen", "Willkommens-Assistent") { act.overlay.back(); Setup(act).show() }, lp())

        scroll.post { scroll.scrollTo(0, y) }
    }

    private var extras: View? = null
    /** springt zu den Extras (Ordner-Tipps, Gesten, Sicherung) */
    fun showExtras() { scroll.postDelayed({ extras?.let { scroll.scrollTo(0, it.top - dpi(60)) } }, 50) }

    /** Jarvis-Stimme Ryan (Qwen): laden, testen, entfernen */
    private fun ryanRows(box: LinearLayout) {
        if (!Ryan.supported) {
            box.addView(ctx.text("Die Jarvis-Stimme Ryan läuft auf diesem Handy nicht (braucht ein 64-Bit-Handy).", 12f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(10) })
            return
        }
        val prog = Ryan.progress(ctx)
        when {
            Ryan.installed(ctx) -> {
                val rtf = Ryan.lastRtf(ctx)
                box.addView(row("Jarvis-Stimme: Ryan",
                    if (rtf == null) "Bereit · antippen = Tempo testen und probehören"
                    else "Bereit · rechnet %.1f s pro Sekunde Sprache · antippen = nochmal testen".format(rtf)) {
                    act.overlay.toast("Ryan rechnet einen Probesatz …")
                    Ryan.benchmark(ctx) { r ->
                        if (r == null) act.overlay.toast("Ryan startet nicht: " + Ryan.lastError.take(120))
                        else act.overlay.toast("Ryan: %.1f s Rechnen pro Sekunde Sprache".format(r))
                        render()
                    }
                }, lp())
                box.addView(row("Ryan entfernen", "gibt ca. 1,3 GB Speicher frei (Jarvis spricht dann mit der Handy-Stimme)") {
                    act.overlay.confirm("Ryan entfernen?", "Die Stimme kann jederzeit neu geladen werden.", "Entfernen", "Abbrechen") { Ryan.remove(ctx); render() }
                }, lp())
            }
            prog != null -> {
                box.addView(row("Jarvis-Stimme Ryan wird geladen", "%d %% · nur im WLAN · läuft im Hintergrund weiter".format((prog * 100).toInt())) { render() }, lp())
                col.postDelayed({ if (col.isAttachedToWindow) render() }, 3000)
            }
            else -> box.addView(ctx.glassButton("Jarvis-Stimme Ryan laden (ca. 1,3 GB, nur im WLAN)", NordTheme.current(ctx).accent) {
                Ryan.download(ctx); act.overlay.toast("Ryan wird im WLAN geladen"); render()
            }, lp(WRAP, WRAP).apply { topMargin = dpi(12) })
        }
    }

    private fun section(title: String): LinearLayout {
        col.addView(ctx.text(title.uppercase(), 12f, NordTheme.current(ctx).accent, Nord.medium).apply { letterSpacing = 0.14f }, lp().apply { topMargin = dpi(28); bottomMargin = dpi(10) })
        val card = ctx.vbox().apply { background = Nord.glass(ctx, 24f, 1); setPadding(dpi(18), dpi(16), dpi(18), dpi(16)) }
        col.addView(card, lp())
        return card
    }

    private fun label(s: String) = ctx.text(s, 14f, Nord.TEXT, Nord.medium).apply { setPadding(0, 0, 0, dpi(8)) }

    private fun chips(opts: List<Pair<String, String>>, current: String, on: (String) -> Unit): View {
        val t = NordTheme.current(ctx)
        val wrap = android.widget.HorizontalScrollView(ctx).apply { isHorizontalScrollBarEnabled = false }
        val r = ctx.hbox()
        for ((id, name) in opts) {
            val sel = id == current
            r.addView(ctx.text(name, 14f, if (sel) 0xFF05060F.toInt() else Nord.TEXT, Nord.medium).apply {
                gravity = Gravity.CENTER
                setPadding(dpi(16), dpi(9), dpi(16), dpi(9))
                background = if (sel) Nord.pill(ctx, t.accent) else Nord.glass(ctx, 100f, 0)
                setOnClickListener { haptic(); on(id); render() }
            }, lp(WRAP, WRAP).apply { marginEnd = dpi(8) })
        }
        wrap.addView(r)
        return wrap
    }

    private fun switch(title: String, value: Boolean, on: (Boolean) -> Unit): View {
        val t = NordTheme.current(ctx)
        val r = ctx.hbox().apply { setPadding(0, dpi(14), 0, 0) }
        r.addView(ctx.text(title, 15f, Nord.TEXT), lp(0, WRAP, 1f))
        val knob = object : View(ctx) {
            var v = value
            val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
            override fun onDraw(c: android.graphics.Canvas) {
                val h = height.toFloat(); val w = width.toFloat()
                p.color = if (v) t.accent else 0x30FFFFFF
                c.drawRoundRect(0f, 0f, w, h, h / 2, h / 2, p)
                p.color = if (v) 0xFF05060F.toInt() else 0xFFE8ECFF.toInt()
                c.drawCircle(if (v) w - h / 2 else h / 2, h / 2, h / 2 - dpi(4), p)
            }
        }
        r.addView(knob, lp(dpi(50), dpi(28)))
        r.setOnClickListener { knob.v = !knob.v; knob.invalidate(); r.haptic(); on(knob.v) }
        return r
    }

    private fun row(title: String, sub: String, go: () -> Unit): View {
        val r = ctx.hbox().apply { setPadding(0, dpi(14), 0, 0) }
        val c = ctx.vbox()
        c.addView(ctx.text(title, 15f, Nord.TEXT), lp())
        c.addView(ctx.text(sub, 12f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(3) })
        r.addView(c, lp(0, WRAP, 1f))
        r.addView(GlyphView(ctx, "pfeil", Nord.TEXT_FAINT), lp(dpi(18), dpi(18)))
        r.setOnClickListener { r.haptic(); go() }
        return r
    }

    private fun permRow(title: String, ok: Boolean, go: () -> Unit): View {
        val t = NordTheme.current(ctx)
        val r = ctx.hbox().apply { setPadding(0, dpi(12), 0, 0) }
        r.addView(ctx.text(title, 15f, Nord.TEXT), lp(0, WRAP, 1f))
        r.addView(ctx.text(if (ok) "erlaubt" else "erlauben", 13f, if (ok) t.accent else 0xFF05060F.toInt(), Nord.medium).apply {
            setPadding(dpi(12), dpi(6), dpi(12), dpi(6))
            background = if (ok) null else Nord.pill(ctx, t.accent)
        }, lp(WRAP, WRAP))
        if (!ok) r.setOnClickListener { r.haptic(); go() }
        return r
    }
}

/** Willkommens-Assistent beim ersten Start */
class Setup(private val act: HomeActivity) {
    private val ctx: Context = act
    private var step = 0
    private val box = ctx.vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }

    private data class Step(val glyph: String, val title: String, val text: String, val button: String, val done: () -> Boolean, val go: () -> Unit)

    private val steps = listOf(
        Step("stern", "Willkommen bei Nordlicht OS", "Dein Handy bekommt ein neues Gesicht: eigener Startbildschirm, eigene Zentrale, eigene Suche – und alles bleibt, wie du es magst.", "Los geht's", { false }, {}),
        Step("stern", "Nordlicht als Startbildschirm", "Damit die Home-Geste immer zu Nordlicht führt, einmal als Startbildschirm festlegen.", "Festlegen", { act.isDefaultHome() }, { act.requestHomeRole() }),
        Step("kalender", "Deine Termine", "Familienkalender ist schon verbunden. Soll Nordlicht auch die Termine aus dem Handy-Kalender zeigen?", "Kalender erlauben", { ctx.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED }, { act.askPermission(Manifest.permission.READ_CALENDAR) }),
        Step("sonne", "Wetter", "Für das Wetter braucht Nordlicht den ungefähren Standort – oder du trägst später einen festen Ort ein.", "Standort erlauben", { ctx.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED }, { act.askPermission(Manifest.permission.ACCESS_COARSE_LOCATION) }),
        Step("update", "Immer aktuell", "Nordlicht holt sich neue Versionen selbst. Dafür einmal „Installation erlauben“ einschalten und zurückkommen.", "Installation erlauben", { Updater.canInstall(ctx) }, { act.askInstallPermission() }),
        Step("anzeige", "Ganzes Handy im Nordlicht-Stil", "Sperrbildschirm und Systemfarben passend zu Nordlicht.", "Übernehmen", { false }, { act.applySystemWallpaper() }),
    )

    fun show() {
        val wrap = android.widget.FrameLayout(ctx)
        wrap.addView(box, flp(MATCH, WRAP, Gravity.CENTER).apply { setMargins(Nord.dpi(ctx, 28), 0, Nord.dpi(ctx, 28), 0) })
        act.overlay.page(wrap)
        render()
    }

    /** nach Rückkehr aus einer Android-Seite neu zeichnen */
    fun refresh() = render()

    private fun render() {
        act.activeSetup = this
        val t = NordTheme.current(ctx)
        box.removeAllViews()
        if (step >= steps.size) {
            Prefs(ctx).setupDone = true
            act.activeSetup = null
            act.overlay.back()
            act.overlay.toast("Viel Freude mit Nordlicht OS")
            return
        }
        val s = steps[step]
        val d = Nord.dpi(ctx, 1)
        box.addView(GlyphView(ctx, if (s.glyph == "anzeige") "sonne" else s.glyph, t.accent), lp(d * 70, d * 70))
        box.addView(ctx.text(s.title, 26f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = d * 24 })
        box.addView(ctx.text(s.text, 15f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER; setLineSpacing(0f, 1.25f) }, lp().apply { topMargin = d * 14 })
        val done = s.done()
        box.addView(ctx.glassButton(if (done) "Erledigt ✓  Weiter" else s.button, t.accent) {
            if (done || step == 0) { step++; render() } else { s.go(); if (step == steps.size - 1) { step++; render() } }
        }, lp(WRAP, WRAP).apply { topMargin = d * 30 })
        if (step > 0 && !done) box.addView(ctx.text("Überspringen", 14f, Nord.TEXT_FAINT).apply {
            setPadding(d * 20, d * 16, d * 20, d * 16); setOnClickListener { step++; render() }
        }, lp(WRAP, WRAP).apply { topMargin = d * 6 })
        val dots = ctx.hbox().apply { gravity = Gravity.CENTER }
        for (i in steps.indices) dots.addView(View(ctx).apply { background = Nord.pill(ctx, if (i == step) t.accent else 0x33FFFFFF) },
            lp(if (i == step) d * 22 else d * 8, d * 8).apply { marginEnd = d * 6 })
        box.addView(dots, lp().apply { topMargin = d * 30 })
    }
}

/** Themen-Laden: Themen vom Server ansehen, laden, anwenden, entfernen */
class ThemeStore(private val act: HomeActivity, private val changed: () -> Unit) {
    private val ctx: Context = act
    private val col = ctx.vbox()
    private val main = android.os.Handler(android.os.Looper.getMainLooper())
    private fun dpi(v: Int) = Nord.dpi(ctx, v)

    fun show() {
        val sv = ScrollView(ctx).apply { isVerticalScrollBarEnabled = false; clipToPadding = false }
        sv.setPadding(dpi(16), act.insetTop + dpi(16), dpi(16), act.insetBottom + dpi(30))
        sv.addView(col)
        val head = ctx.hbox()
        head.addView(ctx.text("Themen-Laden", 32f, Nord.TEXT, Nord.thin), lp(0, WRAP, 1f))
        head.addView(GlyphView(ctx, "x", Nord.TEXT_DIM).apply { setOnClickListener { act.overlay.back() } }, lp(dpi(40), dpi(40)))
        col.addView(head, lp())
        col.addView(ctx.text("Wird geladen …", 14f, Nord.TEXT_DIM), lp().apply { topMargin = dpi(8) })
        act.overlay.page(sv)
        Thread {
            val list = try { Themes.store() } catch (e: Exception) { null }
            main.post { render(list) }
        }.start()
    }

    private fun render(list: List<org.json.JSONObject>?) {
        while (col.childCount > 1) col.removeViewAt(1)
        val cur = Prefs(ctx).theme
        val installed = Themes.installed(ctx).map { it.id }.toSet()
        if (list == null) {
            col.addView(ctx.text("Der Themen-Laden ist gerade nicht erreichbar. Bereits geladene Themen findest du unter Erscheinungsbild.", 14f, Nord.TEXT_DIM).apply { setLineSpacing(0f, 1.2f) }, lp().apply { topMargin = dpi(10) })
        } else col.addView(ctx.text("${list.size} Themen · Neue kommen laufend dazu", 13f, Nord.TEXT_DIM), lp().apply { topMargin = dpi(6); bottomMargin = dpi(10) })
        val all = (list ?: emptyList()).map { it.getString("id") to it } +
            Themes.installed(ctx).filter { t -> list?.none { it.optString("id") == t.id } ?: true }.map { it.id to it.json() }
        var row: LinearLayout? = null
        all.forEachIndexed { i, (id, j) ->
            if (i % 2 == 0) { row = ctx.hbox(); col.addView(row, lp().apply { bottomMargin = dpi(12) }) }
            row!!.addView(tile(id, j, id in installed, id == cur), lp(0, WRAP, 1f).apply { if (i % 2 == 0) marginEnd = dpi(12) })
        }
        if (all.size % 2 == 1) row!!.addView(View(ctx), lp(0, 1, 1f))
    }

    private fun tile(id: String, j: org.json.JSONObject, have: Boolean, active: Boolean): View {
        val v = ctx.vbox().apply { background = Nord.glass(ctx, 22f, if (active) 2 else 1); setPadding(dpi(8), dpi(8), dpi(8), dpi(12)) }
        val local = Themes.installed(ctx).firstOrNull { it.id == id }
        val prev = android.widget.ImageView(ctx).apply { scaleType = android.widget.ImageView.ScaleType.CENTER_CROP; clipToOutline = true; background = Nord.glass(ctx, 16f, 0) }
        v.addView(prev, lp(MATCH, dpi(190)))
        val th = local ?: NordTheme.fromJson(j)
        Thread {
            val w = dpi(160); val h = dpi(190)
            var t2 = th
            if (local == null && j.optString("image").isNotEmpty()) {
                val bytes = Themes.preview(j)
                if (bytes != null) { val f = java.io.File(ctx.cacheDir, "vorschau-$id.jpg"); f.writeBytes(bytes); t2 = NordTheme.fromJson(j, f.absolutePath) }
            }
            val bmp = AuroraView.renderBitmap(ctx, t2, w, h)
            main.post { prev.setImageBitmap(bmp) }
        }.start()
        v.addView(ctx.text(j.optString("name", id), 16f, Nord.TEXT, Nord.regular).oneLine(), lp().apply { topMargin = dpi(8); marginStart = dpi(4) })
        if (j.optString("info").isNotEmpty()) v.addView(ctx.text(j.optString("info"), 12f, Nord.TEXT_DIM, Nord.light).apply { maxLines = 2 }, lp().apply { marginStart = dpi(4) })
        val state = ctx.text(if (active) "Aktiv ✓" else if (have) "Anwenden" else "Laden", 13f, if (active) th.accent else Nord.TEXT, Nord.medium)
        v.addView(state, lp().apply { topMargin = dpi(6); marginStart = dpi(4) })
        v.setOnClickListener {
            if (active) return@setOnClickListener
            v.haptic()
            if (have) { apply(id); return@setOnClickListener }
            state.text = "Wird geladen …"
            Thread {
                val ok = try { Themes.download(ctx, j); true } catch (_: Exception) { false }
                main.post { if (ok) apply(id) else { state.text = "Fehlgeschlagen – nochmal tippen"; act.overlay.toast("Laden ging nicht") } }
            }.start()
        }
        if (have) v.setOnLongClickListener {
            act.overlay.confirm("Thema entfernen?", j.optString("name", id), "Entfernen") {
                if (Prefs(ctx).theme == id) Prefs(ctx).theme = "nordlicht"
                Themes.remove(ctx, id); act.themeChanged(); changed(); act.overlay.back(); show()
            }; true
        }
        return v
    }

    /** Thema setzen und sofort zeigen: alles schließen, Startbildschirm im neuen Thema */
    private fun apply(id: String) {
        Prefs(ctx).theme = id
        act.overlay.closeAll()
        act.closeSettings()
        act.themeChanged(); changed()
        main.postDelayed({ act.overlay.toast("Thema „" + NordTheme.current(ctx).name + "“ angewendet") }, 250)
    }
}
