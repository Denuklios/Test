package de.nordlicht.telefon

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import de.nordlicht.os.Updater

/** Nach Neustart oder Update: tägliche Update-Prüfung wieder einplanen */
class SystemReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) { Updater.schedule(ctx); Channels.create(ctx) }
}
