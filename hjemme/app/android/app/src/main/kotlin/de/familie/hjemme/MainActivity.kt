package de.familie.hjemme

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun onResume() {
        super.onResume()
        // Handy gefunden: entsperrt und Hjemme geöffnet → Klingeln beenden
        val km = getSystemService(android.app.KeyguardManager::class.java)
        if (!km.isKeyguardLocked) Ringer.stop(this)
        // Standortdienst sicherstellen (z. B. nach Update)
        LocationService.start(this)
        Watchdog.schedule(this)
        Watchdog.clear(this)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hjemme/native").setMethodCallHandler { call, result ->
            when (call.method) {
                "appVersion" -> result.success(packageManager.getPackageInfo(packageName, 0).versionName)
                "startService" -> { LocationService.start(this); result.success(true) }
                "stopService" -> { LocationService.stop(this); result.success(true) }
                "locateNow" -> {
                    if (LocationService.hasLocation(this)) {
                        val i = Intent(this, LocationService::class.java).putExtra("now", true)
                        try { if (Build.VERSION.SDK_INT >= 26) startForegroundService(i) else startService(i) } catch (_: Exception) {}
                    }
                    result.success(true)
                }
                "diag" -> {
                    val d = LocationService.diag(this)
                    result.success(mapOf("bg" to d.getBoolean("bg"), "opt" to d.getBoolean("opt"), "save" to d.getBoolean("save"),
                        "loc" to LocationService.hasLocation(this)) + LocationService.status(this))
                }
                "battery" -> {
                    // Akku direkt aus dem System-Broadcast (zuverlässiger als BatteryManager-Property)
                    val i = registerReceiver(null, android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                    val level = i?.getIntExtra(android.os.BatteryManager.EXTRA_LEVEL, -1) ?: -1
                    val scale = i?.getIntExtra(android.os.BatteryManager.EXTRA_SCALE, -1) ?: -1
                    val status = i?.getIntExtra(android.os.BatteryManager.EXTRA_STATUS, -1) ?: -1
                    val pct = if (level >= 0 && scale > 0) Math.round(level * 100f / scale) else -1
                    val charging = status == android.os.BatteryManager.BATTERY_STATUS_CHARGING || status == android.os.BatteryManager.BATTERY_STATUS_FULL
                    result.success(mapOf("level" to pct, "charging" to charging))
                }
                "installApk" -> {
                    if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
                        result.success("permission")
                    } else {
                        val f = java.io.File(call.argument<String>("path")!!)
                        val uri = FileProvider.getUriForFile(this, "$packageName.updates", f)
                        startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
                        result.success("ok")
                    }
                }
                "installApkSilent" -> {
                    if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
                        result.success("permission")
                    } else {
                        try {
                            SilentUpdate.install(this, java.io.File(call.argument<String>("path")!!))
                            result.success("ok")
                        } catch (e: Exception) {
                            result.success("error: " + e.message)
                        }
                    }
                }
                "lastUpdateError" -> {
                    val p = getSharedPreferences("updates", MODE_PRIVATE)
                    val e = p.getString("error", null)
                    p.edit().remove("error").apply()
                    result.success(e)
                }
                "openInstallSettings" -> {
                    if (Build.VERSION.SDK_INT >= 26) {
                        startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                    }
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }
}
