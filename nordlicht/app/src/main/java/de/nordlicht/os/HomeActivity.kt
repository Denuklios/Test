package de.nordlicht.os

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationManager
import android.app.WallpaperManager
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.graphics.Rect
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.os.UserHandle
import android.provider.AlarmClock
import android.provider.Settings
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.View
import android.view.Gravity
import android.widget.LinearLayout
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.FrameLayout
import kotlin.concurrent.thread
import kotlin.math.abs

/**
 * Nordlicht OS – der Startbildschirm, der das ganze Handy übernimmt.
 *
 * Ebenen von unten nach oben: lebender Himmel, Startseite, Heute (links),
 * Universum (unten), Zentrale (oben), eigene Statusleiste, eigene Dialoge.
 */
class HomeActivity : Activity() {

    lateinit var apps: Apps
    lateinit var overlay: Overlay
    private lateinit var root: Root
    private lateinit var aurora: AuroraView
    internal lateinit var home: HomeView
    private lateinit var today: Today
    internal lateinit var universe: Universe
    private lateinit var control: Control
    private lateinit var status: StatusBar
    private lateinit var overlayHost: FrameLayout
    private val main = Handler(Looper.getMainLooper())
    var insetTop = 0; private set
    var insetBottom = 0; private set
    var activeSetup: Setup? = null
    private var lastTheme = ""
    private var unlocked = false
    private var settingsPage: SettingsPage? = null
    lateinit var widgetHost: NordWidgetHost
    private var pendingWidget = -1

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.setDecorFitsSystemWindows(false)
        widgetHost = NordWidgetHost(this)
        apps = Apps(this)
        apps.onNeedCompanion = { offerCompanion() }
        apps.reload()
        val prefs = Prefs(this)
        if (!prefs.dockInitialized) {
            prefs.dock = apps.defaultDock().toMutableList()
            prefs.favorites = apps.visible().filter { it.key !in prefs.dock }
                .filter { Regex("whatsapp|calendar|kalender|maps|camera|photos|gallery|spotify|mail|schichtwecker|familien").containsMatchIn(it.pkg) }
                .take(8).map { it.key }.toMutableList()
        }

        root = Root(this)
        aurora = AuroraView(this)
        home = HomeView(this)
        today = Today(this)
        universe = Universe(this)
        control = Control(this)
        status = StatusBar(this)
        overlayHost = FrameLayout(this)
        overlay = Overlay(overlayHost)

        root.addView(aurora, flp())
        root.addView(home, flp())
        root.addView(today, flp())
        root.addView(universe, flp())
        root.addView(control, flp())
        root.addView(status, flp(MATCH, WRAP))
        root.addView(overlayHost, flp())
        setContentView(root)

        root.setOnApplyWindowInsetsListener { _, ins ->
            val bars = ins.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val ime = ins.getInsets(WindowInsets.Type.ime()).bottom
            insetTop = bars.top; insetBottom = bars.bottom
            status.topInset = bars.top
            home.applyInsets(bars.top, bars.bottom)
            today.applyInsets(bars.top, bars.bottom)
            universe.applyInsets(bars.top, maxOf(bars.bottom, ime))
            control.applyInsets(bars.top)
            WindowInsets.CONSUMED
        }

        lastTheme = themeKey()
        applyTheme()
        registerReceivers()
        Updater.schedule(this)

        if (shouldPlayBoot()) playBoot()
        else if (!prefs.setupDone) main.postDelayed({ Setup(this).show() }, 400)
        else if (isJarvisIntent(intent)) main.postDelayed({ openJarvis() }, 400)
    }

    // ---------- Lebenszyklus ----------

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        if (themeKey() != lastTheme) themeChanged()
        aurora.startAnim()
        home.tick(); status.update()
        if (control.isOpen) control.refresh()
        refreshData(false)
        checkUpdates(manual = false)
        activeSetup?.refresh()
        settingsPage?.render()
        if (unlocked) { unlocked = false; if (Prefs(this).unlockAnimation) unlockWave() }
        morningJarvis()
        isFront = true
        JarvisListenService.onWake = { if (isFront && !home.editing && activeSetup == null) { openJarvis(byWake = true); true } else false }
        askJarvisWake()
        JarvisListenService.start(this)
    }

    // ---------- Jarvis ----------

    var jarvis: JarvisView? = null
        private set

    fun isAppsReady() = ::apps.isInitialized

    private var isFront = false

    fun openJarvis(greet: Boolean = false, byWake: Boolean = false) {
        if (jarvis != null) { jarvis?.listen(); return }
        closeUniverse(); closeControl(); closeToday()
        val j = JarvisView(this)
        j.byWake = byWake
        jarvis = j
        JarvisListenService.paused = true
        overlay.page(j) { j.shutdown(); if (jarvis === j) jarvis = null; JarvisListenService.paused = false }
        if (greet) j.greet() else j.postDelayed({ j.listen() }, if (JarvisListenService.running) 450L else 0L)
    }

    private fun isJarvisIntent(i: Intent?) = i?.action in setOf(JarvisListenService.ACTION_JARVIS, Intent.ACTION_ASSIST, Intent.ACTION_VOICE_COMMAND)

    /** einmal fragen: Mikrofon fürs Hören auf „Jarvis“, danach „Über anderen Apps einblenden“ */
    private fun askJarvisWake() {
        val p = Prefs(this)
        if (!JarvisListenService.hasModel(this) || !p.jarvisWake || !p.setupDone || overlay.isOpen || shouldPlayBoot()) return
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            if (p.sp.getBoolean("jarvisAsked", false)) return
            p.sp.edit().putBoolean("jarvisAsked", true).apply()
            overlay.confirm("Jarvis hört auf seinen Namen",
                "Sag einfach „Jarvis“ – dann öffnet er sich und hört zu. Dafür braucht er das Mikrofon. Die Erkennung läuft nur auf dem Handy, es wird nichts aufgenommen oder verschickt.",
                "Mikrofon erlauben", "Später") { askPermission(android.Manifest.permission.RECORD_AUDIO) }
        } else if (!Settings.canDrawOverlays(this) && !p.sp.getBoolean("jarvisOverlayAsked", false)) {
            p.sp.edit().putBoolean("jarvisOverlayAsked", true).apply()
            overlay.confirm("Jarvis auch in anderen Apps",
                "Damit „Jarvis“ auch funktioniert, während eine andere App offen ist, einmal „Über anderen Apps einblenden“ für Nordlicht OS einschalten.",
                "Einschalten", "Nur hier") { askOverlayPermission() }
        }
    }

    fun askOverlayPermission() = startSafe(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))

    /** einmal am Tag morgens den Überblick vorlesen (nur wenn eingeschaltet) */
    private fun morningJarvis() {
        val p = Prefs(this)
        if (!p.jarvisMorning || overlay.isOpen) return
        val c = java.util.Calendar.getInstance()
        if (c.get(java.util.Calendar.HOUR_OF_DAY) !in 5..10) return
        val day = c.get(java.util.Calendar.YEAR) * 1000 + c.get(java.util.Calendar.DAY_OF_YEAR)
        if (p.sp.getInt("jarvisDay", 0) == day) return
        p.sp.edit().putInt("jarvisDay", day).apply()
        main.postDelayed({ if (!overlay.isOpen) openJarvis(greet = true) }, 900)
    }

    override fun onStart() {
        super.onStart()
        try { widgetHost.startListening() } catch (_: Exception) {}
    }

    override fun onStop() {
        super.onStop()
        jarvis?.pause()
        try { widgetHost.stopListening() } catch (_: Exception) {}
    }

    override fun onPause() {
        super.onPause()
        isFront = false
        aurora.stopAnim()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars()
    }

    /** Home gedrückt, während Nordlicht schon offen ist: alles schließen */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (isJarvisIntent(intent)) { if (activeSetup == null && !home.editing) main.postDelayed({ openJarvis(byWake = intent?.action == JarvisListenService.ACTION_JARVIS) }, 150); return }
        if (activeSetup == null) overlay.closeAll()
        closeUniverse(); closeControl(); closeToday()
        if (activeSetup == null) home.setEditing(false)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        when {
            overlay.back() -> { if (!overlay.isOpen) { settingsPage = null; activeSetup = null } }
            home.editing -> home.setEditing(false)
            universe.isOpen -> closeUniverse()
            control.isOpen -> closeControl()
            today.isOpen -> closeToday()
        }
    }

    override fun onDestroy() {
        try { unregisterReceiver(receiver) } catch (_: Exception) {}
        try { getSystemService(LauncherApps::class.java).unregisterCallback(appsCallback) } catch (_: Exception) {}
        super.onDestroy()
    }

    private fun hideSystemBars() {
        window.insetsController?.let {
            it.hide(WindowInsets.Type.statusBars())
            it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            // Navigationsleiste durchsichtig, Strich hell
            it.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS or WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS)
        }
    }

    // ---------- Empfänger ----------

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            when (i.action) {
                Intent.ACTION_TIME_TICK, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> {
                    home.tick(); status.invalidate()
                    if (themeKey() != lastTheme) themeChanged()
                    if (control.isOpen) control.refresh()
                }
                Intent.ACTION_USER_PRESENT -> unlocked = true
                Intent.ACTION_SCREEN_OFF -> { overlay.closeAll(); activeSetup = null; settingsPage = null; closeUniverse(); closeControl(); closeToday() }
                else -> status.update()
            }
        }
    }

    private val appsCallback = object : LauncherApps.Callback() {
        override fun onPackageRemoved(p: String, u: UserHandle) = appsChanged()
        override fun onPackageAdded(p: String, u: UserHandle) = appsChanged()
        override fun onPackageChanged(p: String, u: UserHandle) = appsChanged()
        override fun onPackagesAvailable(p: Array<out String>, u: UserHandle, r: Boolean) = appsChanged()
        override fun onPackagesUnavailable(p: Array<out String>, u: UserHandle, r: Boolean) = appsChanged()
    }

    private fun registerReceivers() {
        val f = IntentFilter().apply {
            addAction(Intent.ACTION_TIME_TICK); addAction(Intent.ACTION_TIME_CHANGED); addAction(Intent.ACTION_TIMEZONE_CHANGED)
            addAction(Intent.ACTION_BATTERY_CHANGED); addAction(Intent.ACTION_USER_PRESENT); addAction(Intent.ACTION_SCREEN_OFF)
            addAction("android.net.conn.CONNECTIVITY_CHANGE"); addAction(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED)
        }
        registerReceiver(receiver, f, Context.RECEIVER_EXPORTED)
        getSystemService(LauncherApps::class.java).registerCallback(appsCallback, main)
    }

    fun appsChanged() {
        synchronized(apps) { apps.reload() }
        home.rebuildApps()
        if (universe.isOpen) universe.render()
    }

    // ---------- Daten ----------

    fun refreshData(force: Boolean) {
        home.refreshInfo()
        thread {
            try { Agenda.load(this, force) } catch (_: Exception) {}
            try { if (Prefs(this).showWeather) Weather.load(this, force) } catch (_: Exception) {}
            main.post { home.refreshInfo(); if (today.isOpen) today.render() }
        }
    }

    /** bei jedem Öffnen nach Updates schauen (still), auf Wunsch mit Rückmeldung */
    fun checkUpdates(manual: Boolean) {
        if (manual) overlay.toast("Suche nach Updates …")
        Thread { if (Themes.refresh(this)) main.post { themeChanged() } }.start()
        TelefonApp.installOrUpdate(this, false)
        Updater.checkAndInstall(this) { r ->
            main.post {
                if (manual) {
                    when (r.kind) {
                        Updater.Kind.ERLAUBNIS -> overlay.confirm("Update bereit", r.msg, "Installation erlauben") { askInstallPermission() }
                        Updater.Kind.FEHLER -> overlay.confirm("Update nicht möglich", r.msg, "Über Browser installieren", "OK") {
                            startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE)))
                        }
                        else -> overlay.toast(r.msg, 4000)
                    }
                } else if (r.kind == Updater.Kind.ERLAUBNIS && !overlay.isOpen && Prefs(this).setupDone) {
                    overlay.confirm("Neue Version von Nordlicht", r.msg, "Installation erlauben", "Später") { askInstallPermission() }
                } else if (r.kind == Updater.Kind.INSTALLIERT) overlay.toast(r.msg, 4000)
                settingsPage?.render()
            }
        }
    }

    // ---------- Thema ----------

    private fun themeKey(): String {
        val p = Prefs(this)
        return NordTheme.current(this).id + p.iconShape + p.homeStyle + p.panelRows + p.iconStyle + p.clockStyle + p.columns + p.showLabels + p.animations + p.stars
    }

    fun themeChanged() {
        lastTheme = themeKey()
        applyTheme()
        settingsPage?.render()
    }

    private fun applyTheme() {
        val t = NordTheme.current(this)
        val p = Prefs(this)
        aurora.theme = t
        aurora.animate = p.animations
        aurora.showStars = p.stars
        home.applyTheme(t)
        status.invalidate()
    }

    // ---------- Ebenen öffnen und schließen ----------

    fun openUniverse(search: Boolean = false) {
        if (universe.isOpen) return
        closeControl(); closeToday()
        universe.open(search)
        home.animate().alpha(0f).scaleX(0.94f).scaleY(0.94f).setDuration(260).start()
        aurora.animate().setDuration(0).start()
        dimAurora(0.6f)
        status.showClock = true; status.invalidate()
    }

    fun closeUniverse() {
        if (!universe.isOpen) return
        universe.close()
        home.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(260).start()
        dimAurora(0f)
        status.showClock = false; status.invalidate()
    }

    fun openControl() {
        if (control.isOpen) return
        closeUniverse(); closeToday()
        control.open()
        home.animate().alpha(0.15f).translationY(dpF(30f)).setDuration(260).start()
        status.animate().alpha(0f).setDuration(150).start()
        dimAurora(0.5f)
    }

    fun closeControl() {
        if (!control.isOpen) return
        control.close()
        home.animate().alpha(1f).translationY(0f).setDuration(260).start()
        status.animate().alpha(1f).setDuration(200).start()
        status.update()
        dimAurora(0f)
    }

    fun openToday() {
        if (today.isOpen) return
        closeUniverse(); closeControl()
        today.open()
        home.animate().alpha(0f).translationX(dpF(80f)).setDuration(260).start()
        status.showClock = true; status.invalidate()
    }

    fun closeToday() {
        if (!today.isOpen) return
        today.close()
        home.animate().alpha(1f).translationX(0f).setDuration(260).start()
        status.showClock = false; status.invalidate()
    }

    private fun dimAurora(to: Float) {
        val from = aurora.dim
        android.animation.ValueAnimator.ofFloat(from, to).apply {
            duration = 260; addUpdateListener { aurora.dim = it.animatedValue as Float }; start()
        }
    }

    /** Systemsteuerung als geschlossen merken (die Seite selbst schließt overlay.closeAll) */
    fun closeSettings() { settingsPage = null; activeSetup = null; closeUniverse(); closeControl(); closeToday() }

    internal fun openSettingsForTest() { openSettings(); settingsPage?.showExtras() }

    fun openSettings() {
        val s = SettingsPage(this)
        settingsPage = s
        s.show()
    }

    // ---------- Animationen ----------

    private fun shouldPlayBoot(): Boolean {
        val p = Prefs(this)
        if (!p.setupDone) return true
        if (!p.bootAnimation) return false
        // einmal je Einschalten: Startzeitpunkt des Handys merken
        val bootAt = (System.currentTimeMillis() - SystemClock.elapsedRealtime()) / 60_000
        if (SystemClock.elapsedRealtime() > 10 * 60_000) return false
        if (p.sp.getLong("bootShown", 0) == bootAt) return false
        p.sp.edit().putLong("bootShown", bootAt).apply()
        return true
    }

    fun playBoot() {
        val v = BootView(this, NordTheme.current(this)) {}
        if (Prefs(this).bootSound) BootSound.play(this, NordTheme.current(this))
        overlayHost.addView(v, flp())
        home.alpha = 0f
        val bv = v
        // nach der Animation: Startseite einblenden
        bv.postDelayed({
            overlayHost.removeView(bv)
            home.scaleX = 1.08f; home.scaleY = 1.08f
            home.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(600).setInterpolator(android.view.animation.DecelerateInterpolator(2f)).start()
            unlockWave()
            if (!Prefs(this).setupDone) main.postDelayed({ Setup(this).show() }, 700)
        }, 4100)
    }

    /** Lichtwelle: das Nordlicht leuchtet kurz auf, die Startseite schwebt herein */
    private fun unlockWave() {
        android.animation.ValueAnimator.ofFloat(1f, 0f).apply {
            duration = 1400; interpolator = android.view.animation.DecelerateInterpolator(1.5f)
            addUpdateListener { aurora.energy = it.animatedValue as Float }; start()
        }
        home.content.translationY = dpF(24f); home.content.alpha = 0.3f
        home.content.animate().translationY(0f).alpha(1f).setDuration(650).setInterpolator(android.view.animation.DecelerateInterpolator(2f)).start()
    }

    // ---------- Apps ----------

    fun launch(app: AppEntry, src: Rect?) {
        if (Folders.isFolder(app.key)) { openFolder(app.key); return }
        apps.launch(app, src)
        main.postDelayed({ closeUniverse() }, 400)
    }

    // ---------- Ordner ----------

    fun openFolder(key: String) {
        val t = NordTheme.current(this)
        val kids = Folders.apps(this, key).mapNotNull { apps.byKey(it) }
        val grid = vboxOf()
        var row: LinearLayout? = null
        kids.forEachIndexed { i, a ->
            if (i % 4 == 0) { row = (this as Context).hbox(); grid.addView(row, lp().apply { topMargin = Nord.dpi(this@HomeActivity, 10) }) }
            val cell = AppCell(this, a, apps, t, 52, true)
            cell.setOnClickListener { it.haptic(); overlay.back(); launch(a, cell.bounds()) }
            cell.setOnLongClickListener { it.haptic(); overlay.back(); appMenu(a); true }
            row!!.addView(cell, lp(0, WRAP, 1f))
        }
        if (kids.size % 4 != 0) repeat(4 - kids.size % 4) { row?.addView(View(this), lp(0, 1, 1f)) }
        if (kids.isEmpty()) grid.addView(text("Noch leer – füge Apps hinzu.", 14f, Nord.TEXT_FAINT), lp())
        val btns = (this as Context).hbox().apply { gravity = Gravity.END }
        btns.addView(glassButton("Auflösen") { overlay.back(); dissolveFolder(key) }, lp(WRAP, WRAP).apply { marginEnd = Nord.dpi(this@HomeActivity, 10) })
        btns.addView(glassButton("+ Apps", t.accent) { overlay.back(); pickFolderApps(key) }, lp(WRAP, WRAP))
        grid.addView(btns, lp().apply { topMargin = Nord.dpi(this@HomeActivity, 20) })
        overlay.sheet(Folders.name(this, key) + "  ✎", grid) { overlay.back(); renameFolder(key) }
    }

    private fun renameFolder(key: String) = overlay.input("Name des Ordners", "z. B. Arbeit", Folders.name(this, key)) { s ->
        Folders.set(this, key, s.trim().ifEmpty { "Ordner" }, Folders.apps(this, key)); home.rebuildApps(); openFolder(key)
    }

    /** Ordner weg, die Apps kommen zurück auf die Startseite */
    private fun dissolveFolder(key: String) {
        val p = Prefs(this)
        val kids = Folders.apps(this, key)
        for (which in listOf("favorites", "dock")) {
            val l = if (which == "dock") p.dock else p.favorites
            val i = l.indexOf(key)
            if (i >= 0) { l.removeAt(i); if (which == "favorites") l.addAll(i, kids.filter { it !in l }) else if (l.size < 5) l.addAll(i, kids.take(5 - l.size)); if (which == "dock") p.dock = l else p.favorites = l }
        }
        Folders.remove(this, key); home.rebuildApps()
    }

    private fun pickFolderApps(key: String) {
        val chosen = Folders.apps(this, key).toMutableSet()
        val list = apps.visible().sortedBy { it.label.lowercase() }
        overlay.menu("Apps im Ordner", list.map { a -> ((if (a.key in chosen) "✓  " else "     ") + a.label) to {
            if (!chosen.remove(a.key)) chosen += a.key
            val order = Folders.apps(this, key).filter { it in chosen } + chosen.filter { it !in Folders.apps(this, key) }
            Folders.set(this, key, Folders.name(this, key), order)
            val p = Prefs(this); p.favorites = p.favorites.apply { removeAll(chosen - key) }
            home.rebuildApps(); pickFolderApps(key)
        } } + listOf("Fertig" to { openFolder(key) }))
    }

    /** App in einen (neuen) Ordner legen */
    private fun toFolder(a: AppEntry) {
        val p = Prefs(this)
        fun put(key: String) {
            Folders.set(this, key, Folders.name(this, key), (Folders.apps(this, key) + a.key).distinct())
            p.favorites = p.favorites.apply { remove(a.key) }; p.dock = p.dock.apply { remove(a.key) }
            home.rebuildApps(); overlay.toast("In „${Folders.name(this, key)}“ gelegt")
        }
        val items = ArrayList<Pair<String, () -> Unit>>()
        items += "+ Neuer Ordner" to {
            overlay.input("Name des Ordners", "z. B. Arbeit, Spiele …", "") { s ->
                val key = Folders.create(this, s.trim().ifEmpty { "Ordner" }, listOf(a.key))
                val f = p.favorites; val i = f.indexOf(a.key)
                if (i >= 0) f[i] = key else f.add(key)
                p.favorites = f; p.dock = p.dock.apply { remove(a.key) }
                home.rebuildApps(); openFolder(key)
            }
        }
        for (k in Folders.keys(this)) items += Folders.name(this, k) to { put(k) }
        overlay.menu("In einen Ordner", items)
    }

    private fun folderMenu(a: AppEntry) {
        val p = Prefs(this)
        val items = ArrayList<Pair<String, () -> Unit>>()
        items += "Öffnen" to { openFolder(a.key) }
        items += "Umbenennen" to { renameFolder(a.key) }
        items += "Apps auswählen" to { pickFolderApps(a.key) }
        if (a.key in p.favorites) { items += "Nach vorne" to { move(p, "favorites", a.key, -1) }; items += "Nach hinten" to { move(p, "favorites", a.key, 1) } }
        if (a.key !in p.dock) items += "In die Leiste" to { val d = p.dock; if (d.size >= 5) overlay.toast("Leiste ist voll") else { d.add(a.key); p.dock = d; p.favorites = p.favorites.apply { remove(a.key) }; home.rebuildApps() } }
        else items += "Aus der Leiste nehmen" to { p.dock = p.dock.apply { remove(a.key) }; p.favorites = p.favorites.apply { add(a.key) }; home.rebuildApps() }
        items += "Ordner auflösen" to { dissolveFolder(a.key) }
        overlay.menu(a.label, items)
    }

    /** Im Kreis ist nur so viel Platz, wie Kugeln in voller Größe hineinpassen */
    fun favoritesFull(): Boolean {
        val p = Prefs(this)
        return p.homeStyle == "ring" && RingView.capacity > 0 && p.favorites.size >= RingView.capacity
    }

    fun appMenu(a: AppEntry) {
        if (Folders.isFolder(a.key)) { folderMenu(a); return }
        val p = Prefs(this)
        val inDock = a.key in p.dock
        val inFav = a.key in p.favorites
        val items = ArrayList<Pair<String, () -> Unit>>()
        // Mitteilungen der App (wie Niagara) und ihre Kurzbefehle (wie Pixel/Nova)
        for (n in Notifs.items(a.pkg).take(3)) items += ("✉  " + listOf(n.title, n.text).filter { it.isNotBlank() }.joinToString(" – ").take(70)) to {
            try { n.open?.send() ?: apps.launch(a) } catch (_: Exception) { apps.launch(a) }
        }
        for (s in Shortcuts.of(this, a)) items += ("⚡  " + Shortcuts.label(s)) to { Shortcuts.start(this, s) }
        if (!inDock) items += "In die Leiste" to {
            val d = p.dock
            if (d.size >= 5) overlay.toast("Leiste ist voll – erst eine App herausnehmen")
            else { d.add(a.key); p.dock = d; p.favorites = p.favorites.apply { remove(a.key) }; home.rebuildApps() }
        } else items += "Aus der Leiste nehmen" to { p.dock = p.dock.apply { remove(a.key) }; home.rebuildApps() }
        if (!inFav && !inDock) items += "Auf die Startseite" to {
            if (favoritesFull()) overlay.toast("Der Kreis ist voll – erst eine App herausnehmen")
            else { p.favorites = p.favorites.apply { add(a.key) }; home.rebuildApps() }
        }
        if (inFav) {
            items += "Von der Startseite nehmen" to { p.favorites = p.favorites.apply { remove(a.key) }; home.rebuildApps() }
            items += "Nach vorne" to { move(p, "favorites", a.key, -1) }
            items += "Nach hinten" to { move(p, "favorites", a.key, 1) }
        }
        if (inDock) {
            items += "In der Leiste nach links" to { move(p, "dock", a.key, -1) }
            items += "In der Leiste nach rechts" to { move(p, "dock", a.key, 1) }
        }
        items += "Umbenennen" to {
            overlay.input("Neuer Name", a.originalLabel, a.label) { s -> p.rename(a.key, if (s == a.originalLabel) null else s); appsChanged() }
        }
        items += "In einen Ordner …" to { toFolder(a) }
        if (a.key in p.hidden) items += "Wieder einblenden" to { p.hidden = p.hidden.apply { remove(a.key) }; appsChanged() }
        else items += "Im Universum ausblenden" to { p.hidden = p.hidden.apply { add(a.key) }; appsChanged(); overlay.toast("Ausgeblendet – die Suche findet sie trotzdem") }
        if (a.builtin == null) {
            items += "App-Info" to { apps.openInfo(a) }
            items += "Deinstallieren" to { apps.uninstall(a) }
        }
        val head = hboxHeader(a)
        overlay.menu(null, items, head)
    }

    private fun hboxHeader(a: AppEntry): View {
        val h = vboxOf()
        val r = (this as Context).hbox()
        val cell = AppCell(this, a, apps, NordTheme.current(this), 48, false)
        r.addView(cell, lp(WRAP, WRAP))
        val c = vboxOf()
        c.addView(text(a.label, 18f, Nord.TEXT, Nord.light), lp())
        c.addView(text(a.category + if (a.work) " · Arbeitsprofil" else "", 12f, Nord.TEXT_FAINT), lp().apply { topMargin = Nord.dpi(this@HomeActivity, 3) })
        r.addView(c, lp(0, WRAP, 1f).apply { marginStart = Nord.dpi(this@HomeActivity, 14) })
        h.addView(r, lp())
        return h
    }

    private fun vboxOf() = (this as Context).vbox()

    private fun move(p: Prefs, which: String, key: String, dir: Int) {
        val l = if (which == "dock") p.dock else p.favorites
        val i = l.indexOf(key); val j = i + dir
        if (i < 0 || j < 0 || j >= l.size) return
        l.removeAt(i); l.add(j, key)
        if (which == "dock") p.dock = l else p.favorites = l
        home.rebuildApps()
    }

    // ---------- Befehle der Suche ----------

    fun commandLabel(c: String): Pair<String, String> = when (c) {
        "wlan" -> "WLAN" to "Netzwerke anzeigen"
        "bluetooth" -> "Bluetooth" to "Geräte koppeln"
        "licht" -> "Lampe" to "Ein- oder ausschalten"
        "ruhe" -> "Ruhe" to "Nur Wichtiges durchlassen"
        "akku" -> "Energie" to "Akku und Verbrauch"
        "anzeige" -> "Anzeige" to "Helligkeit und Bildschirm"
        "ton" -> "Klang" to "Lautstärke und Töne"
        "speicher" -> "Speicher" to "Was belegt Platz?"
        "system" -> "Systemsteuerung" to "Nordlicht einstellen"
        "nordlicht" -> "Erscheinungsbild" to "Thema, Symbole, Uhr"
        "update" -> "Nach Updates suchen" to "Version ${Updater.currentName(this)}"
        "wecker" -> "Wecker" to "Uhr-App öffnen"
        "timer" -> "Timer" to "Minuten eingeben"
        "notiz" -> "Notizen" to "Heute-Seite öffnen"
        "standort" -> "Standort" to "Ortung ein/aus"
        "flugmodus" -> "Flugmodus" to "Alle Funkverbindungen"
        else -> c to ""
    }

    fun commandGlyph(c: String) = when (c) {
        "wlan" -> "wlan"; "bluetooth" -> "bt"; "licht" -> "licht"; "ruhe" -> "ruhe"; "akku" -> "akku"; "anzeige" -> "sonne"
        "ton" -> "ton"; "system", "nordlicht" -> "zahnrad"; "update" -> "update"; "wecker" -> "glocke"; "timer" -> "update"
        "notiz" -> "notiz"; "standort" -> "ort"; "flugmodus" -> "flug"; else -> "stern"
    }

    fun runCommand(c: String) {
        closeUniverse()
        when (c) {
            "wlan" -> panelOr("android.settings.panel.action.WIFI", Settings.ACTION_WIFI_SETTINGS)
            "bluetooth" -> startSafe(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
            "licht", "ruhe" -> { openControl() }
            "akku" -> startSafe(Intent(Intent.ACTION_POWER_USAGE_SUMMARY), Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS))
            "anzeige" -> startSafe(Intent(Settings.ACTION_DISPLAY_SETTINGS))
            "ton" -> startSafe(Intent(Settings.ACTION_SOUND_SETTINGS))
            "speicher" -> startSafe(Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS))
            "system", "nordlicht" -> openSettings()
            "update" -> checkUpdates(manual = true)
            "wecker" -> openClockApp()
            "timer" -> overlay.input("Timer", "Minuten", "10") { s -> s.trim().toIntOrNull()?.let { startTimer(it) } }
            "notiz" -> openToday()
            "standort" -> startSafe(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            "flugmodus" -> startSafe(Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
        }
    }

    fun startTimer(min: Int) {
        startSafe(Intent(this, de.nordlicht.os.apps.ClockActivity::class.java).setAction(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH, min * 60).putExtra(AlarmClock.EXTRA_SKIP_UI, false))
    }

    fun openClockApp() = startSafe(Intent(this, de.nordlicht.os.apps.ClockActivity::class.java).setAction(AlarmClock.ACTION_SHOW_ALARMS))
    fun openBuiltin(id: String) { Builtins.byId(id)?.let { b -> apps.all.firstOrNull { it.builtin == b }?.let { apps.launch(it) } } }

    // ---------- Android-Brücken ----------

    /** Startet das erste Ziel, das es auf dem Handy gibt */
    fun startSafe(vararg intents: Intent) {
        for (i in intents) {
            try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return } catch (_: Exception) {}
        }
        overlay.toast("Das gibt es auf diesem Handy nicht")
    }

    fun panelOr(panel: String, fallback: String) = startSafe(Intent(panel), Intent(fallback))

    /** Zeigt die Mitteilungen von Android (die Apps schicken sie nur dorthin) */
    @SuppressLint("WrongConstant")
    fun expandSystemNotifications() {
        try {
            val sb = getSystemService("statusbar")
            Class.forName("android.app.StatusBarManager").getMethod("expandNotificationsPanel").invoke(sb)
        } catch (_: Exception) { overlay.toast("Von ganz oben nach unten wischen für Mitteilungen") }
    }

    fun askPermission(p: String) {
        if (checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED) return
        if (shouldShowRequestPermissionRationale(p) || !Prefs(this).sp.getBoolean("asked_$p", false)) {
            Prefs(this).sp.edit().putBoolean("asked_$p", true).apply()
            requestPermissions(arrayOf(p), 5)
        } else {
            startSafe(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        }
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        jarvis?.onPermission()
        JarvisListenService.start(this)
        refreshData(true)
        activeSetup?.refresh(); settingsPage?.render()
        if (universe.isOpen) universe.render()
    }

    fun askWriteSettings(what: String) = overlay.confirm("Erlaubnis nötig", "Damit Nordlicht $what steuern kann, einmal „Ändern von Systemeinstellungen zulassen“ einschalten.", "Öffnen") {
        startSafe(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:$packageName")))
    }

    fun askDndAccess() = overlay.confirm("Erlaubnis nötig", "Für Ruhe und Lautlos braucht Nordlicht den Zugriff auf „Bitte nicht stören“. In der Liste Nordlicht OS einschalten.", "Öffnen") {
        startSafe(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
    }

    fun askInstallPermission() = startSafe(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))

    fun weatherSetup() = overlay.menu("Wetter", listOf(
        "Standort des Handys verwenden" to { Prefs(this).weatherPlace = ""; askPermission(Manifest.permission.ACCESS_COARSE_LOCATION); refreshData(true) },
        "Festen Ort eintragen" to { overlay.input("Wetter-Ort", "z. B. Kolding", Prefs(this).weatherPlace) { s -> Prefs(this).weatherPlace = s.trim(); refreshData(true) } },
    ))

    fun isDefaultHome(): Boolean = try {
        getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_HOME)
    } catch (_: Exception) { false }

    fun requestHomeRole() {
        try {
            val rm = getSystemService(RoleManager::class.java)
            if (rm.isRoleAvailable(RoleManager.ROLE_HOME) && !rm.isRoleHeld(RoleManager.ROLE_HOME)) {
                startActivityForResult(rm.createRequestRoleIntent(RoleManager.ROLE_HOME), 11); return
            }
        } catch (_: Exception) {}
        startSafe(Intent(Settings.ACTION_HOME_SETTINGS))
    }

    /** Telefon & Nachrichten (eigene App) einrichten */
    fun offerCompanion() {
        overlay.confirm("Telefon & Nachrichten", "Nordlicht Telefon wird jetzt einmal installiert – mit großem Anrufer-Foto, Ansage des Anrufers und eigener SMS-App. Android fragt dabei einmal nach.", "Installieren", "Später") {
            if (!packageManager.canRequestPackageInstalls()) { askInstallPermission(); return@confirm }
            overlay.toast("Wird geladen …")
            TelefonApp.installOrUpdate(this, true) { err -> main.post {
                if (err != null) overlay.confirm("Hat nicht geklappt", err, "Über Browser installieren", "OK") { startSafe(Intent(Intent.ACTION_VIEW, Uri.parse(TelefonApp.BASE))) }
            } }
        }
    }

    fun isBrowserRole() = try { getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_BROWSER) } catch (_: Exception) { false }

    /** „Netz“ als Standard-Browser – dann öffnen alle Links ohne Nachfrage in Nordlicht */
    fun requestBrowserRole() {
        try {
            val rm = getSystemService(RoleManager::class.java)
            if (rm.isRoleAvailable(RoleManager.ROLE_BROWSER) && !rm.isRoleHeld(RoleManager.ROLE_BROWSER)) {
                startActivityForResult(rm.createRequestRoleIntent(RoleManager.ROLE_BROWSER), 12); return
            }
        } catch (_: Exception) {}
        startSafe(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(req: Int, res: Int, data: Intent?) {
        super.onActivityResult(req, res, data)
        if (req == 11 && !isDefaultHome()) startSafe(Intent(Settings.ACTION_HOME_SETTINGS))
        if ((req == REQ_BACKUP_SAVE || req == REQ_BACKUP_LOAD) && res == RESULT_OK) data?.data?.let { backupResult(req, it) }
        if (req == REQ_WIDGET_BIND || req == REQ_WIDGET_CONFIG) {
            val id = data?.getIntExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_ID, -1)?.takeIf { it >= 0 } ?: pendingWidget
            if (id < 0) return
            if (res != RESULT_OK) {
                try { widgetHost.deleteAppWidgetId(id) } catch (_: Exception) {}
                pendingWidget = -1
                overlay.toast("Widget nicht hinzugefügt")
            } else if (req == REQ_WIDGET_BIND) afterBind(id)
            else { pendingWidget = -1; place(id) }
        }
        activeSetup?.refresh(); settingsPage?.render()
    }

    // ---------- Widgets ----------

    /** Widget einer App auf den Startbildschirm holen (einmal fragt Android um Erlaubnis) */
    fun addWidget(info: android.appwidget.AppWidgetProviderInfo) {
        val id = try { widgetHost.allocateAppWidgetId() } catch (_: Exception) { overlay.toast("Widgets gehen hier nicht"); return }
        pendingWidget = id
        val awm = android.appwidget.AppWidgetManager.getInstance(this)
        val ok = try { awm.bindAppWidgetIdIfAllowed(id, info.profile, info.provider, null) } catch (_: Exception) { false }
        if (ok) afterBind(id)
        else {
            val i = Intent(android.appwidget.AppWidgetManager.ACTION_APPWIDGET_BIND)
                .putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, info.provider)
                .putExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, info.profile)
            try { @Suppress("DEPRECATION") startActivityForResult(i, REQ_WIDGET_BIND) }
            catch (_: Exception) { widgetHost.deleteAppWidgetId(id); pendingWidget = -1; overlay.toast("Android erlaubt das Widget nicht") }
        }
    }

    private fun afterBind(id: Int) {
        val info = android.appwidget.AppWidgetManager.getInstance(this).getAppWidgetInfo(id)
        pendingWidget = id
        val optional = info != null && (info.widgetFeatures and android.appwidget.AppWidgetProviderInfo.WIDGET_FEATURE_CONFIGURATION_OPTIONAL) != 0
        if (info?.configure != null && !optional) {
            try { widgetHost.startAppWidgetConfigureActivityForResult(this, id, 0, REQ_WIDGET_CONFIG, null); return }
            catch (_: Exception) {}
        }
        pendingWidget = -1
        place(id)
    }

    private fun place(id: Int) {
        val info = android.appwidget.AppWidgetManager.getInstance(this).getAppWidgetInfo(id)
        val d = resources.displayMetrics.density
        val h = if (info == null) 160 else ((maxOf(info.minHeight, info.minResizeHeight) / d).toInt() + 24).coerceIn(90, 340)
        home.placeWidget(id, h)
    }

    /** Einstellungen eines Widgets nochmal öffnen */
    fun configureWidget(id: Int) {
        try { widgetHost.startAppWidgetConfigureActivityForResult(this, id, 0, REQ_WIDGET_CONFIG_AGAIN, null) }
        catch (_: Exception) { overlay.toast("Lässt sich nicht einstellen") }
    }

    /** Nordlicht als Bild für Start- und Sperrbildschirm (Systemfarben folgen) */
    fun applySystemWallpaper() {
        overlay.toast("Nordlicht wird gemalt …")
        val dm = resources.displayMetrics
        val w = minOf(dm.widthPixels, 1440); val h = (w * dm.heightPixels.toFloat() / dm.widthPixels).toInt()
        val t = NordTheme.current(this)
        thread {
            val ok = try {
                val bmp = AuroraView.renderBitmap(this, t, w, h)
                WallpaperManager.getInstance(this).setBitmap(bmp, null, true, WallpaperManager.FLAG_LOCK or WallpaperManager.FLAG_SYSTEM)
                true
            } catch (_: Exception) { false }
            main.post { overlay.toast(if (ok) "Fertig – Sperrbildschirm im Nordlicht" else "Hat nicht geklappt") }
        }
    }

    private fun dpF(v: Float) = Nord.dp(this, v)

    // ---------- Gesten ----------

    /** frei belegbar wie bei Nova – Standard: hoch = alle Apps, runter = Zentrale, rechts = Heute */
    val GESTURE_DEFAULTS = mapOf("oben" to "universum", "unten" to "zentrale", "rechts" to "heute", "links" to "nichts", "doppel" to "welle")

    private fun swipe(dx: Float, dy: Float) = gesture(if (abs(dy) > abs(dx)) (if (dy < 0) "oben" else "unten") else if (dx > 0) "rechts" else "links")

    fun gesture(g: String) = doAction(Gestures.get(this, g, GESTURE_DEFAULTS[g] ?: "nichts"))

    fun doAction(a: String) {
        when (a) {
            "welle" -> unlockWave()
            "jarvis" -> openJarvis()
            "suche" -> openUniverse(search = true)
            "universum" -> openUniverse()
            "zentrale" -> openControl()
            "heute" -> openToday()
            "mitteilungen" -> expandSystemNotifications()
            "kamera" -> openBuiltin("kamera")
            "licht" -> toggleTorch()
        }
    }

    private var torchOn = false
    fun toggleTorch() {
        try {
            val cm = getSystemService(android.hardware.camera2.CameraManager::class.java)
            val id = cm.cameraIdList.firstOrNull { cm.getCameraCharacteristics(it).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true } ?: return
            torchOn = !torchOn; cm.setTorchMode(id, torchOn)
            overlay.toast(if (torchOn) "Licht an" else "Licht aus", 1200)
        } catch (_: Exception) { overlay.toast("Lampe ist gerade belegt") }
    }

    // ---------- Sicherung ----------

    fun backupSave() = try {
        startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, "nordlicht-sicherung-" + java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.GERMAN).format(java.util.Date()) + ".json"), REQ_BACKUP_SAVE)
    } catch (_: Exception) { overlay.toast("Kein Dateimanager gefunden") }

    fun backupLoad() = try {
        startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), REQ_BACKUP_LOAD)
    } catch (_: Exception) { overlay.toast("Kein Dateimanager gefunden") }

    private fun backupResult(req: Int, uri: Uri) {
        try {
            if (req == REQ_BACKUP_SAVE) {
                contentResolver.openOutputStream(uri)?.use { it.write(Backup.export(this).toByteArray()) }
                overlay.toast("Gesichert ✓")
            } else {
                val txt = contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) } ?: ""
                if (Backup.restore(this, txt)) { overlay.toast("Eingespielt ✓"); IconPacks.reset(); appsChanged(); themeChanged() }
                else overlay.toast("Das ist keine Nordlicht-Sicherung")
            }
        } catch (_: Exception) { overlay.toast("Ging nicht – bitte nochmal versuchen") }
    }

    /** Wurzel-Ebene: erkennt Wischen nach oben/unten/rechts und langes Tippen auf freier Fläche */
    @SuppressLint("ViewConstructor")
    inner class Root(ctx: Context) : FrameLayout(ctx) {
        private var x0 = 0f; private var y0 = 0f
        private var decided = false
        private val gd = GestureDetector(ctx, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDown(e: MotionEvent) = true
            override fun onLongPress(e: MotionEvent) {
                if (!onHome()) return
                home.haptic()
                homeMenu()
            }
            override fun onDoubleTap(e: MotionEvent): Boolean {
                if (!onHome()) return false
                gesture("doppel"); return true
            }
        })

        private fun onHome() = !home.editing && !universe.isOpen && !control.isOpen && !today.isOpen && !this@HomeActivity.overlay.isOpen

        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (!onHome()) return false
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { x0 = e.x; y0 = e.y; decided = false }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.x - x0; val dy = e.y - y0
                    val th = dpF(40f)
                    if (!decided && (abs(dx) > th || abs(dy) > th)) {
                        decided = true
                        swipe(dx, dy)
                        return true
                    }
                }
            }
            return false
        }

        @SuppressLint("ClickableViewAccessibility")
        override fun onTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.x; y0 = e.y; decided = false }
            if (e.actionMasked == MotionEvent.ACTION_MOVE && onHome() && !decided) {
                val dx = e.x - x0; val dy = e.y - y0
                val th = dpF(40f)
                if (abs(dx) > th || abs(dy) > th) {
                    decided = true
                    swipe(dx, dy)
                }
            }
            gd.onTouchEvent(e)
            return true
        }
    }

    internal fun homeMenu() = overlay.menu("Nordlicht", listOf(
        "Startbildschirm anpassen" to { home.setEditing(true) },
        "Widget hinzufügen" to { WidgetPicker(this).show() },
        "Thema wechseln" to {
            overlay.menu("Thema", (listOf("auto" to "Automatisch") + (NordTheme.ALL + Themes.installed(this)).map { it.id to it.name } + listOf("laden" to "Themen-Laden …")).map { (id, n) ->
                if (id == "laden") return@map n to { ThemeStore(this) {}.show() }
                (if (Prefs(this).theme == id) "● $n" else n) to { Prefs(this).theme = id; themeChanged() }
            })
        },
        "Uhr ändern" to {
            overlay.menu("Uhr", listOf("duenn" to "Hauchdünn", "kraeftig" to "Kräftig", "analog" to "Zeiger").map { (id, n) ->
                n to { Prefs(this).clockStyle = id; themeChanged() }
            })
        },
        "Anordnung" to {
            overlay.menu("Anordnung", HomeStyles.ALL.map { (id, n) ->
                (if (Prefs(this).homeStyle == id) "● $n" else n) to { Prefs(this).homeStyle = id; themeChanged() }
            })
        },
        "Symbolstil" to {
            overlay.menu("Symbole", listOf("glas" to "Glaskugel", "einheitlich" to "Einheitlich", "pur" to "Rund pur").map { (id, n) ->
                n to { Prefs(this).iconStyle = id; themeChanged() }
            } + listOf("rund" to "Themen-Symbole rund", "eckig" to "Themen-Symbole eckig").map { (id, n) ->
                (if (Prefs(this).iconShape == id) "● $n" else n) to { Prefs(this).iconShape = id; themeChanged() }
            })
        },
        "Nordlicht fürs ganze Handy" to { applySystemWallpaper() },
        "Systemsteuerung" to { openSettings() },
    ))

    companion object {
        const val REQ_WIDGET_BIND = 7101
        const val REQ_WIDGET_CONFIG = 7102
        const val REQ_WIDGET_CONFIG_AGAIN = 7103
        const val REQ_BACKUP_SAVE = 7201
        const val REQ_BACKUP_LOAD = 7202
    }
}
