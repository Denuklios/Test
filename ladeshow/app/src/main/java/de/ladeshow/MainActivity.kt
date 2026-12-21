package de.ladeshow

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Switch
import de.ladeshow.Ui.button
import de.ladeshow.Ui.card
import de.ladeshow.Ui.dp
import de.ladeshow.Ui.hbox
import de.ladeshow.Ui.text
import de.ladeshow.Ui.vbox

class MainActivity : Activity() {
    private lateinit var root: LinearLayout
    private var updateBusy = false
    private var updateMsg: String? = null
    private var updateInfo: Updater.Info? = null
    private lateinit var header: LinearLayout
    private lateinit var scroll: ScrollView
    private val tabs = listOf("⚡ Laden", "💊 Notch", "🎨 Aussehen", "⚙ System")

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        header = vbox().apply { setPadding(dp(16), dp(14), dp(16), dp(10)) }
        root = vbox().apply { setPadding(dp(16), dp(4), dp(16), dp(32)) }
        scroll = ScrollView(this).apply { addView(root); isFillViewport = true }
        setContentView(vbox().apply {
            fitsSystemWindows = true
            addView(header)
            addView(scroll, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        })
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    override fun onResume() {
        super.onResume()
        ChargeService.start(this)
        NotchListener.rebind(this)
        StatusIcons.apply(this)
        render()
        checkUpdate(false)
    }

    override fun onRequestPermissionsResult(rc: Int, p: Array<out String>, g: IntArray) = render()

    private fun render() {
        val p = Prefs(this)
        val y = scroll.scrollY
        header.removeAllViews()
        root.removeAllViews()

        header.addView(hbox().apply {
            addView(text("⚡ LadeShow", 24f, bold = true), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            addView(text("Version ${Updater.currentName(this@MainActivity)} ↻", 13f, Ui.MUTED).apply {
                setPadding(dp(10), dp(8), 0, dp(8)); setOnClickListener { checkUpdate(true) }
            })
        })
        header.addView(hbox().apply {
            for ((i, name) in tabs.withIndex()) {
                val sel = p.tab == i
                addView(text(name, 13f, if (sel) Ui.BG else Ui.TEXT, bold = true).apply {
                    gravity = Gravity.CENTER; maxLines = 1
                    background = Ui.rounded(if (sel) Ui.ACCENT else Ui.CARD, dp(12).toFloat())
                    setOnClickListener { p.tab = i; scroll.scrollTo(0, 0); render() }
                }, LinearLayout.LayoutParams(0, dp(40), 1f).apply { if (i > 0) leftMargin = dp(5); topMargin = dp(8) })
            }
        })

        setupCard()
        updateCard()?.let { root.addView(it) }
        when (p.tab) {
            1 -> notchTab(p)
            2 -> lookTab(p)
            3 -> systemTab(p)
            else -> chargeTab(p)
        }
        scroll.post { scroll.scrollTo(0, y) }
    }

    /** Fehlende Erlaubnisse stehen auf jedem Reiter oben */
    private fun setupCard() {
        val missingOverlay = !Settings.canDrawOverlays(this)
        val missingNotif = Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        if (!missingOverlay && !missingNotif) return
        root.addView(card(Ui.CARD, Ui.WARN).apply {
            addView(text("Noch ein Schritt", 18f, bold = true))
            if (missingOverlay) {
                addView(hint("„Über anderen Apps einblenden“ für LadeShow einschalten. Kommt „Eingeschränkte Einstellung“: App-Info → ⋮ → „Eingeschränkte Einstellungen zulassen“."))
                addView(button("Erlaubnis geben", primary = true) {
                    startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                })
                addView(button("App-Info öffnen") { appInfo() })
            }
            if (missingNotif) addView(button("Benachrichtigungen erlauben") {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            })
        })
    }

    private fun appInfo() = startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))

    private fun hint(s: String) = text(s, 13f, Ui.MUTED).apply { setPadding(0, dp(4), 0, dp(4)) }

    private fun section(title: String, build: LinearLayout.() -> Unit) = root.addView(card().apply {
        addView(text(title, 16f, Ui.ACCENT, bold = true).apply { setPadding(0, 0, 0, dp(6)) })
        build()
    })

    // ===== Reiter Laden =====
    private fun chargeTab(p: Prefs) {
        section("Vollbild-Animation") {
            addView(switchRow("Animation an", p.enabled) { p.enabled = it; ChargeService.apply(this@MainActivity) })
            addView(switchRow("Auch beim Abziehen", p.onUnplug) { p.onUnplug = it })
            addView(switchRow("Kurz vibrieren", p.vibrate) { p.vibrate = it })
            addView(switchRow("Ton (nicht nachts)", p.sound) { p.sound = it })
            addView(hint("Dauer"))
            val secs = listOf(4, 7, 10, 15, 30)
            addView(chips(secs.map { "$it s" }, secs.indexOf(p.seconds)) { p.seconds = secs[it] })
        }
        section("Stil – antippen zeigt eine Vorschau") {
            // „Zufall“ steht am Ende
            for (row in Styles.names.indices.sortedBy { it == AnimView.RANDOM }.chunked(2)) addView(hbox().apply {
                for ((k, i) in row.withIndex()) {
                    val sel = p.style == i
                    addView(button("${Styles.icons[i]}  ${Styles.names[i]}", primary = sel) {
                        p.style = i; render(); ChargeService.launch(this@MainActivity, AnimView.MODE_CONNECT, i)
                    }.apply { textSize = 14f; setPadding(0, 0, 0, 0) },
                        LinearLayout.LayoutParams(0, dp(48), 1f).apply { if (k > 0) leftMargin = dp(6); topMargin = dp(6) })
                }
            })
            addView(hint(Styles.descr[p.style.coerceIn(0, Styles.descr.lastIndex)]))
        }
        section("Farben") {
            addView(chips(Styles.themes.take(3), if (p.theme < 3) p.theme else -1) { p.theme = it })
            addView(chips(Styles.themes.drop(3), if (p.theme >= 3) p.theme - 3 else -1) { p.theme = it + 3 })
        }
        section("Akku") {
            addView(hint("Voll-geladen-Animation bei (80 % schont den Akku)"))
            val fulls = listOf(0, 80, 90, 100)
            addView(chips(listOf("Aus", "80 %", "90 %", "100 %"), fulls.indexOf(p.fullAt)) { p.fullAt = fulls[it] })
            addView(switchRow("Nach 30 Min erinnern", p.remind) { p.remind = it })
            addView(switchRow("Warnung bei 15 %", p.lowWarn) { p.lowWarn = it })
            addView(switchRow("Nachttisch-Uhr (22–7 Uhr)", p.night) { p.night = it })
        }
        section("Vorschau") {
            fun play(mode: Int, night: Boolean = false) = ChargeService.launch(this@MainActivity, mode, p.style, night)
            addView(buttonRow("▶ Anstecken" to { play(AnimView.MODE_CONNECT) }, "▶ Abziehen" to { play(AnimView.MODE_DISCONNECT) }))
            addView(buttonRow("▶ Voll" to { play(AnimView.MODE_FULL) }, "▶ Leer" to { play(AnimView.MODE_LOW) },
                "▶ Nacht" to { play(AnimView.MODE_CONNECT, true) }))
        }
    }

    private fun buttonRow(vararg items: Pair<String, () -> Unit>) = hbox().apply {
        for ((i, b) in items.withIndex()) addView(button(b.first) { b.second() }.apply { textSize = 14f; setPadding(0, 0, 0, 0) },
            LinearLayout.LayoutParams(0, dp(46), 1f).apply { if (i > 0) leftMargin = dp(6); topMargin = dp(6) })
    }

    // ===== Reiter Notch =====
    private fun sync() = Notch.sync(this)

    private fun testButtons() = buttonRow(
        "▶ Nachricht" to {
            sync(); Notch.notify(NotchView.Note("LadeShow", "So sieht eine Nachricht aus", "Antippen öffnet die App, wischen schließt.", null), null)
        },
        "▶ Laden" to { sync(); Notch.testCharge() })

    private fun notchTab(p: Prefs) {
        section("Notch") {
            addView(switchRow("Notch an", p.notch) { p.notch = it; ChargeService.apply(this@MainActivity); StatusIcons.apply(this@MainActivity); render() })
            addView(hint("Antippen klappt sie auf (unterer Rand der Pille), nach oben wischen schließt."))
            addView(testButtons())
        }
        if (!p.notch) return
        if (!NotchListener.granted(this)) section("Für Musik, Nachrichten und Symbole") {
            addView(hint("Unten tippen und „LadeShow Notch“ einschalten. Ausgegraut? App-Info → ⋮ → „Eingeschränkte Einstellungen zulassen“."))
            addView(button("Zugriff auf Benachrichtigungen", primary = true) {
                try { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) } catch (_: Exception) {}
            })
            addView(button("App-Info öffnen") { appInfo() })
        }
        section("Was steht in der kleinen Notch?") {
            for ((title, value, set) in listOf(
                Triple("Links", p.notchLeft) { v: Int -> p.notchLeft = v },
                Triple("Rechts", p.notchRight) { v: Int -> p.notchRight = v })) {
                addView(hint(title))
                addView(chips(NotchView.SIDES.take(3), if (value < 3) value else -1) { set(it); sync() })
                addView(chips(NotchView.SIDES.drop(3), if (value >= 3) value - 3 else -1) { set(it + 3); sync() })
            }
            addView(hint("Wecker erscheint nur, wenn er in den nächsten 24 Stunden klingelt. Symbole nur, wenn welche da sind."))
        }
        section("Wann klappt sie auf?") {
            addView(switchRow("Musik zeigen", p.notchMusic) { p.notchMusic = it; sync() })
            addView(switchRow("Neue Nachrichten", p.notchMessages) { p.notchMessages = it })
            addView(switchRow("Mit Nachrichtentext", p.notchText) { p.notchText = it })
            addView(switchRow("Ladeanzeige", p.notchCharge) { p.notchCharge = it; sync() })
            addView(switchRow("Antippen zeigt Uhr und Akku", p.notchTapInfo) { p.notchTapInfo = it })
            addView(hint("So lange bleibt sie offen"))
            val secs = listOf(3, 5, 8, 12)
            addView(chips(secs.map { "$it s" }, secs.indexOf(p.notchSecs)) { p.notchSecs = secs[it] })
        }
        val apps = p.seenApps.map { it to appName(it) }.sortedBy { it.second.lowercase() }
        section("Welche Apps dürfen sich melden?") {
            if (apps.isEmpty()) addView(hint("Hier erscheinen die Apps, sobald sie eine Nachricht geschickt haben."))
            for ((pkg, name) in apps) addView(switchRow(name, pkg !in p.blockedApps) {
                p.blockedApps = if (it) p.blockedApps - pkg else p.blockedApps + pkg
            })
        }
    }

    private fun appName(pkg: String) = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString() }
        catch (_: Exception) { pkg }

    // ===== Reiter Aussehen =====
    private fun lookTab(p: Prefs) {
        section("Farbe der Notch") {
            val names = NotchView.COLOR_NAMES
            for (start in listOf(0, 4)) addView(chips(names.subList(start, start + 4), p.notchColor - start) { p.notchColor = start + it; sync() })
            addView(hint("Auto nimmt die Farben vom Albumcover und vom App-Symbol."))
        }
        section("Leuchten") {
            addView(chips(listOf("Aus", "Dezent", "Stark"), p.glowLevel) { p.glowLevel = it; sync() })
            addView(hint("Tempo der Farben"))
            addView(chips(listOf("Ruhig", "Normal", "Schnell"), p.glowSpeed) { p.glowSpeed = it; sync() })
        }
        section("Musik") {
            addView(switchRow("Cover als drehende Schallplatte", p.notchDisc) { p.notchDisc = it; sync() })
            addView(switchRow("Hüpfende Balken", p.notchBars) { p.notchBars = it; sync() })
        }
        section("Form und Lage") {
            val auto = Notch.autoSpot(this@MainActivity)
            val d = resources.displayMetrics.density
            addView(switchRow("Auch zeigen, wenn nichts passiert", p.notchIdle) { p.notchIdle = it; sync() })
            addView(slider("Breite", 60, 220, if (p.notchW > 0) p.notchW else (auto.w / d).toInt()) { p.notchW = it })
            addView(slider("Höhe", 20, 48, if (p.notchH > 0) p.notchH else (auto.h / d).toInt()) { p.notchH = it })
            addView(slider("Rundung", 15, 100, p.notchCorner) { p.notchCorner = it })
            addView(slider("Links / rechts", -180, 180, p.notchX) { p.notchX = it })
            addView(slider("Hoch / runter", -20, 40, p.notchY) { p.notchY = it })
            addView(button("Automatisch an die Kamera anpassen") {
                p.notchW = 0; p.notchH = 0; p.notchX = 0; p.notchY = 0; p.notchCorner = 100; sync(); render()
            })
            addView(testButtons())
        }
    }

    // ===== Reiter System =====
    private fun systemTab(p: Prefs) {
        section("Statusleiste aufräumen (nur die Uhr bleibt)") {
            if (StatusIcons.granted(this@MainActivity)) {
                addView(switchRow("System-Symbole oben ausblenden", p.hideIcons) { p.hideIcons = it; StatusIcons.apply(this@MainActivity) })
                addView(hint("Netz, WLAN, Akku, Wecker usw. verschwinden. Stell sie dir im Reiter Notch links und rechts ein. Vor dem Deinstallieren wieder ausschalten."))
            } else {
                addView(hint("Android verlangt dafür einmal einen Befehl vom Computer:\n1. Handy: Einstellungen → Telefoninfo → 7× auf „Build-Nummer“ tippen\n" +
                    "2. Entwickleroptionen → „USB-Debugging“ an, Handy an den PC stecken und am Handy erlauben\n" +
                    "3. Am PC (Android „Platform-Tools“) diesen Befehl ausführen:"))
                addView(text(StatusIcons.COMMAND, 12f).apply {
                    setTextIsSelectable(true); typeface = android.graphics.Typeface.MONOSPACE
                    background = Ui.rounded(Ui.CARD2, dp(10).toFloat()); setPadding(dp(10), dp(10), dp(10), dp(10))
                })
                addView(button("Befehl kopieren") {
                    getSystemService(android.content.ClipboardManager::class.java)
                        .setPrimaryClip(android.content.ClipData.newPlainText("adb", StatusIcons.COMMAND))
                })
                addView(hint("Danach LadeShow neu öffnen, dann erscheint hier der Schalter."))
            }
            addView(hint("Die Symbole der Benachrichtigungen (links) blendest du in den Handy-Einstellungen aus: „Benachrichtigungen“ → „Symbole in der Statusleiste“ (heißt je nach Handy etwas anders)."))
            addView(button("Benachrichtigungs-Einstellungen") {
                try { startActivity(Intent("android.settings.NOTIFICATION_SETTINGS")) }
                catch (_: Exception) { startActivity(Intent(Settings.ACTION_SETTINGS)) }
            })
        }
        section("Erlaubnisse") {
            addView(buttonRow("Einblenden" to { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))) },
                "Nachrichten" to { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) },
                "App-Info" to { appInfo() }))
            if (Build.VERSION.SDK_INT >= 34 && !getSystemService(NotificationManager::class.java).canUseFullScreenIntent()) {
                addView(hint("Für den Sperrbildschirm zusätzlich „Vollbild-Benachrichtigungen“ erlauben."))
                addView(button("Vollbild erlauben") {
                    try { startActivity(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))) } catch (_: Exception) {}
                })
            }
        }
        section("Akku") {
            addView(hint("Fehlt die Animation oder Notch manchmal? LadeShow auf „Nicht optimieren“ bzw. „Uneingeschränkt“ stellen."))
            addView(button("Akku-Einstellungen öffnen") {
                try { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) } catch (_: Exception) { appInfo() }
            })
        }
        section("Update") {
            addView(button("Nach Updates suchen") { checkUpdate(true) })
            addView(button("Über Browser installieren") { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "ladeshow.apk"))) })
        }
    }

    private fun slider(label: String, min: Int, max: Int, value: Int, set: (Int) -> Unit) = hbox().apply {
        addView(text(label, 14f, Ui.MUTED), LinearLayout.LayoutParams(dp(96), ViewGroup.LayoutParams.WRAP_CONTENT))
        addView(SeekBar(this@MainActivity).apply {
            this.max = max - min
            progress = (value - min).coerceIn(0, max - min)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, fromUser: Boolean) {
                    if (fromUser) { set(v + min); Notch.sync(this@MainActivity) }
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }, LinearLayout.LayoutParams(0, dp(40), 1f))
    }

    /** Reihe gleich breiter Auswahlknöpfe */
    private fun chips(labels: List<String>, selected: Int, pick: (Int) -> Unit) = hbox().apply {
        for ((i, l) in labels.withIndex()) {
            addView(button(l, primary = i == selected) { pick(i); render() }.apply { textSize = 14f; setPadding(0, 0, 0, 0) },
                LinearLayout.LayoutParams(0, dp(44), 1f).apply { if (i > 0) leftMargin = dp(6); topMargin = dp(6) })
        }
    }

    private fun switchRow(label: String, on: Boolean, change: (Boolean) -> Unit) = Switch(this).apply {
        text = label; textSize = 16f; setTextColor(Ui.TEXT); isChecked = on
        setPadding(0, dp(6), 0, dp(6))
        setOnCheckedChangeListener { _, v -> change(v) }
    }

    /** Nur sichtbar, wenn es etwas zu sagen gibt */
    private fun updateCard(): LinearLayout? {
        val err = updateMsg ?: Updater.status(this)
        val u = updateInfo
        if (!updateBusy && err == null && u == null) return null
        return card().apply {
            if (updateBusy) addView(text("Suche nach Updates …", 14f, Ui.ACCENT))
            if (u != null) {
                addView(text("Neue Version ${u.name} ist da" + if (u.notes.isNotBlank()) ": ${u.notes}" else "", 15f, bold = true))
                if (!Updater.canInstall(this@MainActivity)) {
                    addView(hint("Einmalig erlauben, dass LadeShow sich selbst aktualisiert:"))
                    addView(button("Installation erlauben", primary = true) {
                        startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                    })
                } else addView(button("Jetzt installieren", primary = true) { install(u) })
            }
            if (err != null) {
                addView(text(err, 14f, Ui.WARN))
                addView(button("Über Browser installieren") {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "ladeshow.apk")))
                })
            }
        }
    }

    /** Bei jedem Öffnen nach Updates schauen und, wenn erlaubt, gleich installieren */
    private fun checkUpdate(manual: Boolean) {
        if (updateBusy) return
        updateBusy = true; updateMsg = null
        if (manual) render()
        Thread {
            val u = Updater.check(this)
            runOnUiThread {
                updateBusy = false; updateInfo = u
                if (u == null && manual && Updater.status(this) == null)
                    android.widget.Toast.makeText(this, "Du hast die neueste Version", android.widget.Toast.LENGTH_SHORT).show()
                render()
                if (u != null && Updater.canInstall(this)) install(u)
            }
        }.start()
    }

    private fun install(u: Updater.Info) {
        updateBusy = true; render()
        Thread {
            val err = Updater.downloadAndInstall(this, u)
            runOnUiThread { updateBusy = false; updateMsg = err; render() }
        }.start()
    }
}
