package de.meldungen

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import kotlin.concurrent.thread

/** Einmal am Tag im Hintergrund nach Updates suchen */
class UpdateJob : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        thread {
            Updater.check(this)?.let { if (Updater.canInstall(this)) Updater.downloadAndInstall(this, it) }
            jobFinished(p, false)
        }
        return true
    }
    override fun onStopJob(p: JobParameters) = true

    companion object {
        fun schedule(c: Context) {
            val s = c.getSystemService(JobScheduler::class.java)
            if (s.getPendingJob(1) == null) s.schedule(JobInfo.Builder(1, ComponentName(c, UpdateJob::class.java))
                .setPeriodic(24 * 3600 * 1000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build())
        }
    }
}
