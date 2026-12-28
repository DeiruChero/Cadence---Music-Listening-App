package expo.modules.musiclibrary

import android.app.Activity
import android.app.ActivityOptions
import android.app.Application
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.provider.Settings
import android.view.WindowManager
import org.json.JSONObject
import java.lang.ref.WeakReference

object LockScreenBridge {
  private const val PREFS = "cadence_lock_screen"
  private const val NOTICE_DISMISSED = "noticeDismissed"
  private const val NOTICE_DISMISS_ACTION = "app.cadence.music.LOCK_SCREEN_NOTICE_DISMISSED"
  private const val LAUNCH_CHANNEL_ID = "cadence-lock-screen-launch"
  private const val LAUNCH_NOTIFICATION_ID = 2472
  private var launchPending = false
  private var overLockScreen = false
  private var keepScreenOn = false
  private var receiver: BroadcastReceiver? = null
  private var lifecycleRegistered = false
  private var currentActivity = WeakReference<Activity>(null)
  private var appContext: Context? = null
  var onLaunch: (() -> Unit)? = null
  var onUnlock: (() -> Unit)? = null

  fun updateState(context: Context, json: String) {
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString("state", json)
      .apply()
    val enabled = readState(context).optBoolean("enabled", false)
    if (enabled) {
      start(context)
      if (!isNoticeDismissed(context)) {
        LockScreenService.start(context)
      }
    } else {
      setNoticeDismissed(context, false)
      cancelLaunchNotification(context)
      LockScreenService.stop(context)
    }
  }

  fun dismissNotice(context: Context) {
    setNoticeDismissed(context, true)
    val manager = context.applicationContext.getSystemService(NotificationManager::class.java)
    manager.cancel(LockScreenService.notificationId())
    LockScreenService.stop(context)
    start(context)
  }

  private fun isNoticeDismissed(context: Context): Boolean {
    return context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getBoolean(NOTICE_DISMISSED, false)
  }

  private fun setNoticeDismissed(context: Context, dismissed: Boolean) {
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(NOTICE_DISMISSED, dismissed)
      .apply()
  }

  fun start(context: Context) {
    val app = context.applicationContext
    appContext = app
    registerLifecycle(app)
    if (receiver != null) {
      return
    }
    val next = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context, intent: Intent) {
        when (intent.action) {
          Intent.ACTION_SCREEN_ON -> maybeShow(ctx)
          Intent.ACTION_SCREEN_OFF -> hideFromLockScreen(ctx)
          Intent.ACTION_USER_PRESENT -> {
            hideFromLockScreen(ctx)
            onUnlock?.invoke()
          }
        }
      }
    }
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    if (Build.VERSION.SDK_INT >= 33) {
      app.registerReceiver(next, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      app.registerReceiver(next, filter)
    }
    receiver = next
    val dismiss = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == NOTICE_DISMISS_ACTION) {
          dismissNotice(ctx)
        }
      }
    }
    val dismissFilter = IntentFilter(NOTICE_DISMISS_ACTION)
    if (Build.VERSION.SDK_INT >= 33) {
      app.registerReceiver(dismiss, dismissFilter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      app.registerReceiver(dismiss, dismissFilter)
    }
  }

  fun noticeDismissIntent(context: Context): PendingIntent {
    val intent = Intent(NOTICE_DISMISS_ACTION).setPackage(context.packageName)
    return PendingIntent.getBroadcast(
      context,
      2471,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun isKeyguardLocked(context: Context): Boolean {
    val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    return keyguard.isKeyguardLocked
  }

  fun canLaunchOverLockScreen(context: Context): Boolean {
    return canUseFullScreenIntent(context) || Settings.canDrawOverlays(context)
  }

  fun ensureLaunchAccess(context: Context) {
    if (canLaunchOverLockScreen(context)) {
      return
    }
    val settings = if (Build.VERSION.SDK_INT >= 34) {
      Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT).apply {
        data = Uri.parse("package:${context.packageName}")
      }
    } else {
      Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).apply {
        data = Uri.parse("package:${context.packageName}")
      }
    }
    settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(settings)
  }

  private fun registerLifecycle(app: Context) {
    if (lifecycleRegistered || app !is Application) {
      return
    }
    lifecycleRegistered = true
    app.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
      override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
        currentActivity = WeakReference(activity)
        if (overLockScreen) {
          applyWindowFlags(activity, keepScreenOn, true)
        }
      }

      override fun onActivityStarted(activity: Activity) {
        currentActivity = WeakReference(activity)
      }

      override fun onActivityResumed(activity: Activity) {
        currentActivity = WeakReference(activity)
        val locked = isKeyguardLocked(activity)
        if (overLockScreen && locked) {
          applyWindowFlags(activity, keepScreenOn, true)
        } else if (overLockScreen && !locked && readState(activity).optBoolean("hideIfUnlocked", true)) {
          hideFromLockScreen(activity)
          onUnlock?.invoke()
        }
      }

      override fun onActivityPaused(activity: Activity) = Unit
      override fun onActivityStopped(activity: Activity) = Unit
      override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
      override fun onActivityDestroyed(activity: Activity) {
        if (currentActivity.get() === activity) {
          currentActivity = WeakReference(null)
        }
      }
    })
  }

  @Synchronized
  fun consumeLaunch(): Boolean {
    val pending = launchPending
    launchPending = false
    val context = appContext
    return pending && context != null && shouldShow(context, readState(context))
  }

  fun maybeShow(context: Context) {
    val state = readState(context)
    if (!shouldShow(context, state)) {
      hideFromLockScreen(context)
      return
    }
    launchPending = true
    overLockScreen = true
    currentActivity.get()?.let { applyWindowFlags(it, keepScreenOn, true) }
    onLaunch?.invoke()
    launchOverLockScreen(context)
  }

  private fun shouldShow(context: Context, state: JSONObject): Boolean {
    if (!state.optBoolean("enabled", false)) {
      return false
    }
    val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    val locked = keyguard.isKeyguardLocked
    if (state.optBoolean("hideIfUnlocked", true) && !locked) {
      return false
    }
    val playing = state.optBoolean("playing", false)
    val pausedAt = state.optLong("pausedAt", 0L)
    if (state.optBoolean("hideIfPaused", true) && !playing && pausedAt > 0L && System.currentTimeMillis() - pausedAt > 60_000L) {
      return false
    }
    return state.optBoolean("hasTrack", false)
  }

  private fun hideFromLockScreen(context: Context) {
    cancelLaunchNotification(context)
    if (!overLockScreen) {
      return
    }
    overLockScreen = false
    currentActivity.get()?.let { applyWindowFlags(it, false, false) }
  }

  private fun launchOverLockScreen(context: Context) {
    val launch = launchIntent(context) ?: return
    val pending = activityPendingIntent(context, launch)
    if (canUseFullScreenIntent(context)) {
      postFullScreenNotification(context, pending)
    }
    if (Settings.canDrawOverlays(context)) {
      try {
        context.startActivity(launch)
      } catch (_: Exception) {
        sendPending(pending)
      }
      return
    }
    sendPending(pending)
  }

  private fun launchIntent(context: Context): Intent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.addFlags(
      Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_SINGLE_TOP or
        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
    )
    launch.putExtra("cadenceLockScreen", true)
    return launch
  }

  private fun activityPendingIntent(context: Context, launch: Intent): PendingIntent {
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val options = backgroundStartOptions(creator = true)
    return if (options != null) {
      PendingIntent.getActivity(context, 71, launch, flags, options)
    } else {
      PendingIntent.getActivity(context, 71, launch, flags)
    }
  }

  private fun sendPending(pending: PendingIntent) {
    try {
      val options = backgroundStartOptions(creator = false)
      if (options != null) {
        pending.send(options)
      } else {
        pending.send()
      }
    } catch (_: Exception) {
      // The full-screen notification remains the lock-screen launch path.
    }
  }

  private fun backgroundStartOptions(creator: Boolean): Bundle? {
    if (Build.VERSION.SDK_INT < 34) {
      return null
    }
    val mode = if (Build.VERSION.SDK_INT >= 36) {
      ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOW_ALWAYS
    } else {
      ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
    }
    val options = ActivityOptions.makeBasic()
    if (creator) {
      options.setPendingIntentCreatorBackgroundActivityStartMode(mode)
    } else {
      options.setPendingIntentBackgroundActivityStartMode(mode)
    }
    return options.toBundle()
  }

  private fun canUseFullScreenIntent(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < 34) {
      return true
    }
    val manager = context.getSystemService(NotificationManager::class.java)
    return manager.canUseFullScreenIntent()
  }

  private fun postFullScreenNotification(context: Context, pending: PendingIntent) {
    val manager = context.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(
        NotificationChannel(LAUNCH_CHANNEL_ID, label(context, "title", "Cadence Lock-Screen"), NotificationManager.IMPORTANCE_HIGH).apply {
          setSound(null, null)
          enableVibration(false)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
      )
    }
    val builder = if (Build.VERSION.SDK_INT >= 26) {
      Notification.Builder(context, LAUNCH_CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
    }
    val notification = builder
      .setContentTitle(label(context, "title", "Cadence Lock-Screen"))
      .setContentText(label(context, "launchText", "Music controls above the lock screen"))
      .setSmallIcon(context.applicationInfo.icon)
      .setContentIntent(pending)
      .setFullScreenIntent(pending, true)
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setOngoing(false)
      .build()
    manager.notify(LAUNCH_NOTIFICATION_ID, notification)
  }

  fun cancelLaunchNotification(context: Context) {
    val manager = context.applicationContext.getSystemService(NotificationManager::class.java)
    manager.cancel(LAUNCH_NOTIFICATION_ID)
  }

  fun applyWindowFlags(activity: Activity, keepScreenOn: Boolean, overLockScreen: Boolean) {
    this.keepScreenOn = keepScreenOn
    this.overLockScreen = overLockScreen
    currentActivity = WeakReference(activity)
    if (!overLockScreen) {
      cancelLaunchNotification(activity)
    }
    activity.runOnUiThread {
      if (Build.VERSION.SDK_INT >= 27) {
        activity.setShowWhenLocked(overLockScreen)
        activity.setTurnScreenOn(overLockScreen)
      } else {
        @Suppress("DEPRECATION")
        if (overLockScreen) {
          activity.window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
          )
        } else {
          activity.window.clearFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
          )
        }
      }
      if (keepScreenOn) {
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      } else {
        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }
    }
  }

  fun label(context: Context, key: String, fallback: String): String =
    readState(context).optString(key, fallback).ifBlank { fallback }

  private fun readState(context: Context): JSONObject {
    val raw = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("state", null)
    return if (raw.isNullOrBlank()) JSONObject() else JSONObject(raw)
  }
}

class LockScreenService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    running = true
  }

  override fun onDestroy() {
    running = false
    foregroundStarted = false
    super.onDestroy()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    LockScreenBridge.start(this)
    HeadsetBridge.start(this)
    if (!foregroundStarted) {
      startForeground(NOTIFICATION_ID, notification())
      foregroundStarted = true
    }
    return START_STICKY
  }

  private fun notification(): Notification {
    val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, LockScreenBridge.label(this, "title", "Cadence Lock-Screen"), NotificationManager.IMPORTANCE_LOW)
      )
    }
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val pending = PendingIntent.getActivity(
      this,
      0,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val builder = if (Build.VERSION.SDK_INT >= 26) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle(LockScreenBridge.label(this, "title", "Cadence Lock-Screen"))
      .setContentText(LockScreenBridge.label(this, "serviceText", "Music controls can appear above the lock screen."))
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setContentIntent(pending)
      .setDeleteIntent(LockScreenBridge.noticeDismissIntent(this))
      .setOngoing(true)
      .build()
  }

  companion object {
    private const val CHANNEL_ID = "cadence-lock-screen"
    private const val NOTIFICATION_ID = 2471
    @Volatile private var running = false
    @Volatile private var foregroundStarted = false

    fun notificationId(): Int = NOTIFICATION_ID

    fun start(context: Context) {
      if (running) {
        return
      }
      val intent = Intent(context, LockScreenService::class.java)
      if (Build.VERSION.SDK_INT >= 26) {
        context.applicationContext.startForegroundService(intent)
      } else {
        context.applicationContext.startService(intent)
      }
    }

    fun stop(context: Context) {
      context.applicationContext.stopService(Intent(context, LockScreenService::class.java))
    }
  }
}
