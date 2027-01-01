// What the phone does by itself: it rings before a task, sends what waits, reads what is new, and shows what comes next on the Home Screen. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent as AndroidIntent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.View
import android.widget.RemoteViews
import androidx.work.*
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.launch

/** It rings with no signal at all: each is set on the phone as soon as the task is known here. Only an app that was let set alarms rings to the minute. Any other sets each for the ten minutes before, and once more so
    that it gets through to a phone that sleeps: whichever comes first rings, and the other says nothing */
object Reminders {
    const val CHANNEL = "reminders"
    private const val EARLY = 600_000L
    private const val AGAIN = 100
    private var had: List<Any>? = null
    private fun kept(context: Context) = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)
    private fun key(r: Reminder) = "${r.task} ${r.at.toEpochMilli()}"
    private fun exact(context: Context) = Build.VERSION.SDK_INT < 31 || context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    private fun intent(context: Context, r: Reminder?, i: Int) = PendingIntent.getBroadcast(context, i, AndroidIntent(context, Ring::class.java).apply { if (r != null) { putExtra("task", r.task); putExtra("key", key(r)); putExtra("title", r.title); putExtra("text", listOf(Phone.say(if (r.start) "starts" else "dueat", Say.hour(r.hour)), r.home).filter { it.isNotEmpty() }.joinToString(" · ")) } }, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun set(context: Context, w: World) {
        val rang = kept(context).getStringSet("rang", null) ?: emptySet(); val all = w.reminders(Instant.now(), ZoneId.systemDefault()).filter { key(it) !in rang }; val exact = exact(context); if (had == all + exact) return
        val alarms = context.getSystemService(AlarmManager::class.java); cancel(context); had = all + exact
        all.forEachIndexed { i, r -> val at = r.at.toEpochMilli()
            if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(context, r, i))
            else { alarms.setWindow(AlarmManager.RTC_WAKEUP, at - EARLY, EARLY, intent(context, r, i)); alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at - EARLY, intent(context, r, AGAIN + i)) } }
        kept(context).edit().putInt("set", all.size).apply()
    }
    private fun cancel(context: Context) { val alarms = context.getSystemService(AlarmManager::class.java); for (i in 0 until kept(context).getInt("set", 0)) { alarms.cancel(intent(context, null, i)); alarms.cancel(intent(context, null, AGAIN + i)) } }
    /** has this one not rung yet? From now on it has */
    fun first(context: Context, key: String): Boolean {
        val rang = kept(context).getStringSet("rang", null) ?: emptySet(); if (key in rang) return false
        kept(context).edit().putStringSet("rang", rang.filter { it.substringAfter(' ').toLong() > System.currentTimeMillis() - 86_400_000 }.toSet() + key).apply(); return true
    }
    fun clear(context: Context) { cancel(context); had = null; kept(context).edit().clear().apply(); context.getSystemService(NotificationManager::class.java).cancelAll() }
    /** what keeps this phone from ringing, or from ringing in time: the word that says so */
    fun mute(context: Context): String { val n = context.getSystemService(NotificationManager::class.java); return if (!n.areNotificationsEnabled() || n.getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE) "remindersoff" else if (!exact(context)) "reminderslate" else "" }
    /** where that is changed */
    fun settings(context: Context) = context.startActivity(if (mute(context) == "reminderslate") AndroidIntent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.fromParts("package", context.packageName, null)) else AndroidIntent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
    /** It rings as an alarm does: a phone that is set to silence for the night or for work lets it through, unless its owner says otherwise */
    fun channel(context: Context) = context.getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL, Phone.say("remindertitle"), NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()); enableVibration(true); setBypassDnd(true) })
}
class Ring : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: AndroidIntent) {
        Phone.start(context); val task = intent.getLongExtra("task", 0); if (task == 0L || !Reminders.first(context, intent.getStringExtra("key") ?: "")) return; Reminders.channel(context)
        val open = PendingIntent.getActivity(context, task.toInt(), AndroidIntent(context, Main::class.java).putExtra("task", task).setFlags(AndroidIntent.FLAG_ACTIVITY_SINGLE_TOP or AndroidIntent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        context.getSystemService(NotificationManager::class.java).notify(task.toInt(), Notification.Builder(context, Reminders.CHANNEL).setSmallIcon(R.drawable.mark).setContentTitle(intent.getStringExtra("title")).setContentText(intent.getStringExtra("text")).setContentIntent(open).setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).build())
    }
}
/** after the phone was started again, or its owner let the app set alarms, they are set anew */
class Started : BroadcastReceiver() { override fun onReceive(context: Context, intent: AndroidIntent) { Phone.start(context); val wait = goAsync(); Phone.scope.launch { try { Phone.again() } finally { wait.finish() } } } }

/** Sends and reads while the app is closed: once an hour, and as soon as there is a signal where something waits */
class Sync(context: Context, of: WorkerParameters) : CoroutineWorker(context, of) {
    override suspend fun doWork(): Result { Phone.start(applicationContext); Phone.again(); return if (Phone.sync() || !Phone.site.signedIn) Result.success() else Result.retry() }
    companion object {
        private val signal = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        fun often(context: Context) { WorkManager.getInstance(context).enqueueUniquePeriodicWork("often", ExistingPeriodicWorkPolicy.KEEP, PeriodicWorkRequestBuilder<Sync>(1, TimeUnit.HOURS).setConstraints(signal).build()) }
        fun soon(context: Context) { WorkManager.getInstance(context).enqueueUniqueWork("soon", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<Sync>().setConstraints(signal).setInitialDelay(5, TimeUnit.SECONDS).setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS).build()) }
    }
}

/** On the Home Screen: the next tasks, when, and where */
class Widget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { Phone.start(context); val wait = goAsync(); Phone.scope.launch { try { Phone.again() } finally { wait.finish() } } }
    companion object {
        private val rows = listOf(listOf(R.id.one, R.id.one_title, R.id.one_about), listOf(R.id.two, R.id.two_title, R.id.two_about), listOf(R.id.three, R.id.three_title, R.id.three_about))
        fun draw(context: Context) { val manager = AppWidgetManager.getInstance(context); val ids = manager.getAppWidgetIds(ComponentName(context, Widget::class.java)); if (ids.isNotEmpty()) { val view = view(context); ids.forEach { manager.updateAppWidget(it, view) } } }
        fun view(context: Context): RemoteViews {
            val all = Phone.world; val w = all?.takeIf { !Phone.old }; val next = w?.next(LocalDateTime.now())?.take(3) ?: emptyList()
            return RemoteViews(context.packageName, R.layout.widget).apply {
                setTextViewText(R.id.head, Phone.say("next")); setViewVisibility(R.id.none, if (next.isEmpty()) View.VISIBLE else View.GONE); setTextViewText(R.id.none, if (all == null) Phone.say("signin") else if (w == null) Phone.say("tooold", all.held.number("shows", 3)) else Phone.say("nonext"))
                rows.forEachIndexed { i, (row, title, about) -> val t = next.getOrNull(i); setViewVisibility(row, if (t == null) View.GONE else View.VISIBLE); if (t != null) {
                    setTextViewText(title, t.title); setTextViewText(about, listOf(t.at?.let { Say.at(it) } ?: "", t.home?.bio ?: "").filter { it.isNotEmpty() }.joinToString(" · "))
                    setOnClickPendingIntent(row, PendingIntent.getActivity(context, 1000 + i, AndroidIntent(context, Main::class.java).putExtra("task", t.id).setFlags(AndroidIntent.FLAG_ACTIVITY_SINGLE_TOP or AndroidIntent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)) } }
                setOnClickPendingIntent(R.id.all, PendingIntent.getActivity(context, 999, AndroidIntent(context, Main::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            }
        }
    }
}
