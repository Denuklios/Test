package de.meldungen

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class Listener : NotificationListenerService() {
    override fun onListenerConnected() { instance = this; Widget.refresh(this); UpdateJob.schedule(this) }
    override fun onListenerDisconnected() { instance = null; Widget.refresh(this) }
    override fun onNotificationPosted(n: StatusBarNotification) = Widget.refresh(this)
    override fun onNotificationRemoved(n: StatusBarNotification) = Widget.refresh(this)

    companion object { @Volatile var instance: Listener? = null }
}
