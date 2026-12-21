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

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        root = vbox(20)
        setContentView(ScrollView(this).apply { addView(root); isFillViewport = true })
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    override fun onResume() {
        super.onResume()
        ChargeService.start(this)
        NotchListener.rebind(this)
        render()
        checkUpdate(false)
    }

    override fun onRequestPermissionsResult(rc: Int, p: Array<out String>, g: IntArray) = render()

    private fun render() {
        val p = Prefs(this)
        root.removeAllViews()

        root.addView(text("⚡ LadeShow", 30f, bold = true))
        root.addView(text("Eine Animation, wenn du das Ladekabel ansteckst oder abziehst.", 15f, Ui.MUTED).apply {
            setPadding(0, dp(4), 0, dp(18))
        })

        // --- Einrichtung ---
        val missingOverlay = !Settings.canDrawOverlays(this)
        val missingNotif = Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        val missingFsi = Build.VERSION.SDK_INT >= 34 && !getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
        if (missingOverlay || missingNotif) {
            root.addView(card(Ui.CARD, Ui.WARN).apply {
                addView(text("Noch ein Schritt", 18f, bold = true))
                if (missingOverlay) {
                    addView(text("Damit die Animation über allem erscheint, braucht LadeShow die Erlaubnis „Über anderen Apps einblenden“. Dort LadeShow einschalten und zurückkommen.", 14f, Ui.MUTED).apply { setPadding(0, dp(6), 0, 0) })
                    addView(button("Erlaubnis geben", primary = true) {
                        startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                    })
                    addView(text("Kommt „Zugriff verweigert“ / „Eingeschränkte Einstellung“? Dann:\n" +
                        "1. Unten auf „App-Info öffnen“ tippen\n" +
                        "2. Oben rechts ⋮ → „Eingeschränkte Einstellungen zulassen“\n" +
                        "3. Zurückkommen und nochmal „Erlaubnis geben“", 14f, Ui.MUTED).apply { setPadding(0, dp(12), 0, 0) })
                    addView(button("App-Info öffnen") {
                        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                    })
                }
                if (missingNotif) {
                    addView(text("Benachrichtigungen erlauben, damit es auch bei gesperrtem Handy klappt.", 14f, Ui.MUTED).apply { setPadding(0, dp(10), 0, 0) })
                    addView(button("Benachrichtigungen erlauben") {
                        requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
                    })
                }
            })
        } else if (missingFsi) {
            root.addView(card().apply {
                addView(text("Tipp: Für den Sperrbildschirm zusätzlich „Vollbild-Benachrichtigungen“ erlauben.", 14f, Ui.MUTED))
                addView(button("Einstellung öffnen") {
                    try { startActivity(Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))) } catch (_: Exception) {}
                })
            })
        }

        // --- Schalter ---
        root.addView(card().apply {
            addView(switchRow("Animation an", p.enabled) {
                p.enabled = it
                ChargeService.apply(this@MainActivity)
            })
            addView(switchRow("Auch beim Abziehen", p.onUnplug) { p.onUnplug = it })
            addView(switchRow("Kurz vibrieren beim Anstecken", p.vibrate) { p.vibrate = it })
            addView(switchRow("Ton (nicht nachts, nicht im Lautlos-Modus)", p.sound) { p.sound = it })
            addView(text("Dauer der Animation", 16f).apply { setPadding(0, dp(10), 0, 0) })
            addView(chips(listOf(4, 7, 10, 15, 30).map { "$it s" }, listOf(4, 7, 10, 15, 30).indexOf(p.seconds)) { p.seconds = listOf(4, 7, 10, 15, 30)[it] })
        })

        // --- Notch ---
        root.addView(notchCard(p))

        // --- Extras ---
        root.addView(card().apply {
            addView(text("Voll-geladen-Animation", 16f))
            addView(text("80 % schont den Akku auf Dauer", 13f, Ui.MUTED))
            val fulls = listOf(0, 80, 90, 100)
            addView(chips(listOf("Aus", "80 %", "90 %", "100 %"), fulls.indexOf(p.fullAt)) { p.fullAt = fulls[it] })
            addView(switchRow("Erinnern, wenn es nach 30 Min noch voll am Kabel hängt", p.remind) { p.remind = it })
            addView(switchRow("Warnung bei 15 % Akku", p.lowWarn) { p.lowWarn = it })
            addView(switchRow("Nachttisch-Modus (22–7 Uhr): danach gedimmt Uhr und Akku zeigen, bis du das Handy anfasst", p.night) { p.night = it })
        })

        // --- Farben ---
        root.addView(card().apply {
            addView(text("Farben", 16f))
            addView(chips(Styles.themes.take(3), if (p.theme < 3) p.theme else -1) { p.theme = it })
            addView(chips(Styles.themes.drop(3), if (p.theme >= 3) p.theme - 3 else -1) { p.theme = it + 3 })
        })

        // --- Stil ---
        root.addView(text("Stil wählen (antippen = Vorschau)", 15f, Ui.MUTED).apply { setPadding(dp(4), dp(8), 0, dp(8)) })
        for (i in Styles.names.indices) {
            val sel = p.style == i
            root.addView(card(if (sel) Ui.CARD2 else Ui.CARD, if (sel) Ui.ACCENT else 0).apply {
                addView(hbox().apply {
                    addView(text(Styles.icons[i], 30f).apply { setPadding(0, 0, dp(14), 0) })
                    addView(vbox().apply {
                        addView(text(Styles.names[i] + if (sel) "  ✓" else "", 17f, if (sel) Ui.ACCENT else Ui.TEXT, bold = true))
                        addView(text(Styles.descr[i], 13f, Ui.MUTED))
                    }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                })
                setOnClickListener {
                    p.style = i; render()
                    ChargeService.launch(this@MainActivity, AnimView.MODE_CONNECT, i)
                }
            })
        }
        root.addView(hbox().apply {
            val lp = { LinearLayout.LayoutParams(0, dp(50), 1f) }
            addView(button("▶ Anstecken") { ChargeService.launch(this@MainActivity, AnimView.MODE_CONNECT, p.style) }, lp().apply { rightMargin = dp(6) })
            addView(button("▶ Abziehen") { ChargeService.launch(this@MainActivity, AnimView.MODE_DISCONNECT, p.style) }, lp().apply { leftMargin = dp(6) })
        })
        root.addView(hbox().apply {
            val lp = { LinearLayout.LayoutParams(0, dp(50), 1f) }
            addView(button("▶ Voll") { ChargeService.launch(this@MainActivity, AnimView.MODE_FULL, p.style) }, lp().apply { rightMargin = dp(4) })
            addView(button("▶ Leer") { ChargeService.launch(this@MainActivity, AnimView.MODE_LOW, p.style) }, lp().apply { leftMargin = dp(4); rightMargin = dp(4) })
            addView(button("▶ Nacht") { ChargeService.launch(this@MainActivity, AnimView.MODE_CONNECT, p.style, night = true) }, lp().apply { leftMargin = dp(4) })
        })

        // --- Tipp Akku ---
        root.addView(text("Fehlt die Animation manchmal? Dann LadeShow in den Akku-Einstellungen auf „Nicht optimieren“ bzw. „Uneingeschränkt“ stellen.", 13f, Ui.MUTED).apply {
            setPadding(dp(4), dp(18), dp(4), 0)
        })
        root.addView(button("Akku-Einstellungen öffnen") {
            try { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) }
            catch (_: Exception) { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }
        })

        // --- Updates ---
        root.addView(updateCard())
    }

    private fun notchCard(p: Prefs) = card(Ui.CARD, Ui.ACCENT2).apply {
        addView(text("Notch", 18f, bold = true))
        addView(text("Schwarze Pille um die Kamera. Antippen klappt sie auf, nach oben wischen zu.", 13f, Ui.MUTED))
        addView(switchRow("Notch an", p.notch) { p.notch = it; ChargeService.apply(this@MainActivity); render() })
        if (!p.notch) return@apply
        addView(switchRow("Auch zeigen, wenn nichts passiert", p.notchIdle) { p.notchIdle = it; Notch.sync(this@MainActivity) })
        addView(switchRow("Leuchteffekte (Rand, Funken)", p.notchGlow) { p.notchGlow = it; Notch.sync(this@MainActivity) })
        if (!NotchListener.granted(this@MainActivity)) {
            addView(text("Für Musik und Nachrichten: unten tippen und „LadeShow Notch“ einschalten.", 14f, Ui.WARN).apply { setPadding(0, dp(8), 0, 0) })
            addView(button("Zugriff auf Benachrichtigungen", primary = true) {
                try { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) } catch (_: Exception) {}
            })
            addView(text("Ausgegraut oder „Eingeschränkte Einstellung“? App-Info öffnen → ⋮ → „Eingeschränkte Einstellungen zulassen“.", 13f, Ui.MUTED).apply { setPadding(0, dp(6), 0, 0) })
            addView(button("App-Info öffnen") {
                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
            })
        } else {
            addView(switchRow("Neue Nachrichten anzeigen", p.notchMessages) { p.notchMessages = it })
            addView(switchRow("Mit Nachrichtentext", p.notchText) { p.notchText = it })
        }
        val auto = Notch.autoSpot(this@MainActivity)
        val d = resources.displayMetrics.density
        addView(text("Größe und Lage an die Kamera anpassen", 15f).apply { setPadding(0, dp(12), 0, 0) })
        addView(slider("Breite", 60, 220, if (p.notchW > 0) p.notchW else (auto.w / d).toInt()) { p.notchW = it })
        addView(slider("Höhe", 20, 48, if (p.notchH > 0) p.notchH else (auto.h / d).toInt()) { p.notchH = it })
        addView(slider("Links / rechts", -180, 180, p.notchX) { p.notchX = it })
        addView(slider("Hoch / runter", -20, 40, p.notchY) { p.notchY = it })
        addView(button("Automatisch") { p.notchW = 0; p.notchH = 0; p.notchX = 0; p.notchY = 0; Notch.sync(this@MainActivity); render() })
        addView(button("▶ Nachricht testen") {
            Notch.sync(this@MainActivity)
            Notch.notify(NotchView.Note("LadeShow", "So sieht eine Nachricht aus", "Antippen öffnet die App, wischen schließt.", null), null)
        })
        addView(button("▶ Ladeanzeige testen") { Notch.sync(this@MainActivity); Notch.testCharge() })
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

    private fun updateCard() = card().apply {
        layoutParams = (layoutParams as LinearLayout.LayoutParams).apply { topMargin = dp(18) }
        val err = updateMsg ?: Updater.status(this@MainActivity)
        addView(text("Version ${Updater.currentName(this@MainActivity)} – antippen, um nach Updates zu suchen", 13f, Ui.MUTED).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            setOnClickListener { checkUpdate(true) }
        })
        if (updateBusy) addView(text("Suche nach Updates …", 14f, Ui.ACCENT).apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(0, dp(6), 0, 0) })
        val u = updateInfo
        if (u != null) {
            addView(text("Neue Version ${u.name} ist da" + if (u.notes.isNotBlank()) ": ${u.notes}" else "", 15f, bold = true).apply { setPadding(0, dp(8), 0, 0) })
            if (!Updater.canInstall(this@MainActivity)) {
                addView(text("Einmalig erlauben, dass LadeShow sich selbst aktualisiert:", 14f, Ui.MUTED))
                addView(button("Installation erlauben", primary = true) {
                    startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                })
            } else addView(button("Jetzt installieren", primary = true) { install(u) })
        }
        if (err != null) {
            addView(text(err, 14f, Ui.WARN).apply { setPadding(0, dp(8), 0, 0) })
            addView(button("Über Browser installieren") {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE + "ladeshow.apk")))
            })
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
