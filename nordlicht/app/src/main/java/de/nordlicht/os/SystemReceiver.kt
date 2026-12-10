package de.nordlicht.os

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Nach Neustart oder Update: Hintergrundprüfung und Wecker wieder einplanen */
class SystemReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        Updater.schedule(ctx)
        try { de.nordlicht.os.apps.Alarms.schedule(ctx) } catch (_: Exception) {}
    }
}
