package expo.modules.musiclibrary

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent

object HeadsetBridge {
  const val MEDIA_BUTTON_ACTION = "expo.modules.musiclibrary.MEDIA_BUTTON"

  private val handler = Handler(Looper.getMainLooper())
  private var receiver: BroadcastReceiver? = null
  private var deviceCallback: AudioDeviceCallback? = null
  private var session: MediaSession? = null
  private var pressCount = 0
  private val actions = ArrayDeque<String>()
  private var bluetoothConnected = false
  private var wiredConnected = false
  private var outputsReady = false
  private var lastButtonDownTime = 0L
  private var environmentWatch: Runnable? = null
  @Volatile
  var onActionQueued: (() -> Unit)? = null
  private val resolvePress = Runnable { resolvePresses() }
  private val resetPress = Runnable {
    pressCount = 0
  }

  @Synchronized
  fun start(context: Context) {
    val app = context.applicationContext
    if (receiver == null) {
      val next = object : BroadcastReceiver() {
        override fun onReceive(ctx: Context, intent: Intent) {
          when (intent.action) {
            AudioManager.ACTION_AUDIO_BECOMING_NOISY -> enqueue("noisy")
            Intent.ACTION_MEDIA_BUTTON, MEDIA_BUTTON_ACTION -> {
              if (handleMediaButton(intent) && isOrderedBroadcast) {
                abortBroadcast()
              }
            }
          }
        }
      }
      val filter = IntentFilter().apply {
        addAction(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
        addAction(Intent.ACTION_MEDIA_BUTTON)
        addAction(MEDIA_BUTTON_ACTION)
        priority = IntentFilter.SYSTEM_HIGH_PRIORITY
      }
      if (Build.VERSION.SDK_INT >= 33) {
        app.registerReceiver(next, filter, Context.RECEIVER_EXPORTED)
      } else {
        app.registerReceiver(next, filter)
      }
      receiver = next
    }
    startSession(app)
    startDeviceCallback(app)
    startEnvironmentWatch(app)
  }

  fun isInCall(audio: AudioManager): Boolean {
    val mode = audio.mode
    if (mode == AudioManager.MODE_IN_CALL ||
      mode == AudioManager.MODE_IN_COMMUNICATION ||
      mode == AudioManager.MODE_RINGTONE) {
      return true
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && mode == AudioManager.MODE_CALL_SCREENING) {
      return true
    }
    return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      (mode == AudioManager.MODE_CALL_REDIRECT || mode == AudioManager.MODE_COMMUNICATION_REDIRECT)
  }

  // JS timers stop while the app is in the background, so call and volume changes are pushed from here.
  private fun startEnvironmentWatch(context: Context) {
    if (environmentWatch != null) {
      return
    }
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val watch = object : Runnable {
      private var last = ""
      override fun run() {
        val volume = audio.getStreamVolume(AudioManager.STREAM_MUSIC)
        val muted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && audio.isStreamMute(AudioManager.STREAM_MUSIC)
        val next = "${isInCall(audio)}:${muted || volume == 0}"
        if (last.isNotEmpty() && next != last) {
          enqueue("environment")
          if (last.startsWith("true") && next.startsWith("false")) {
            handler.postDelayed({ enqueue("environment") }, 1500)
          }
        }
        last = next
        handler.postDelayed(this, 400)
      }
    }
    environmentWatch = watch
    handler.post(watch)
  }

  @Synchronized
  fun handleExternalButton(context: Context, intent: Intent): Boolean {
    start(context)
    return handleMediaButton(intent)
  }

  @Synchronized
  fun consume(): String {
    return if (actions.isEmpty()) "" else actions.removeFirst()
  }

  private fun startSession(context: Context) {
    if (session != null) {
      session?.isActive = true
      return
    }
    val next = MediaSession(context, "CadenceHeadset")
    next.setCallback(object : MediaSession.Callback() {
      override fun onMediaButtonEvent(mediaButtonIntent: Intent): Boolean {
        return handleMediaButton(mediaButtonIntent) || super.onMediaButtonEvent(mediaButtonIntent)
      }
    })
    next.setFlags(
      MediaSession.FLAG_HANDLES_MEDIA_BUTTONS or MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
    )
    next.setPlaybackState(
      PlaybackState.Builder()
        .setActions(
          PlaybackState.ACTION_PLAY or
            PlaybackState.ACTION_PAUSE or
            PlaybackState.ACTION_PLAY_PAUSE or
            PlaybackState.ACTION_SKIP_TO_NEXT or
            PlaybackState.ACTION_SKIP_TO_PREVIOUS or
            PlaybackState.ACTION_FAST_FORWARD or
            PlaybackState.ACTION_REWIND
        )
        .setState(PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
        .build()
    )
    next.isActive = true
    session = next
  }

  private fun startDeviceCallback(context: Context) {
    if (deviceCallback != null) {
      return
    }
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val callback = object : AudioDeviceCallback() {
      override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>) {
        publishOutputs(audio)
      }

      override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>) {
        publishOutputs(audio)
      }
    }
    audio.registerAudioDeviceCallback(callback, handler)
    deviceCallback = callback
    publishOutputs(audio)
  }

  private fun publishOutputs(audio: AudioManager) {
    var bluetooth = false
    var wired = false
    for (device in audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
      when (device.type) {
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
        AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
        AudioDeviceInfo.TYPE_BLE_HEADSET,
        AudioDeviceInfo.TYPE_BLE_SPEAKER -> bluetooth = true
        AudioDeviceInfo.TYPE_WIRED_HEADSET,
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
        AudioDeviceInfo.TYPE_USB_HEADSET,
        AudioDeviceInfo.TYPE_USB_DEVICE,
        AudioDeviceInfo.TYPE_USB_ACCESSORY -> wired = true
      }
    }
    if (!outputsReady) {
      bluetoothConnected = bluetooth
      wiredConnected = wired
      outputsReady = true
      return
    }
    if (bluetooth && !bluetoothConnected) enqueue("btOn")
    if (!bluetooth && bluetoothConnected) enqueue("btOff")
    if (wired && !wiredConnected) enqueue("wiredOn")
    if (!wired && wiredConnected) enqueue("wiredOff")
    bluetoothConnected = bluetooth
    wiredConnected = wired
  }

  private fun handleMediaButton(intent: Intent): Boolean {
    val event = if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT, KeyEvent::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT)
    } ?: return false
    if (event.action != KeyEvent.ACTION_DOWN || event.repeatCount > 0) {
      return event.keyCode == KeyEvent.KEYCODE_HEADSETHOOK ||
        event.keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
    }
    if (event.downTime == lastButtonDownTime) {
      return true
    }
    lastButtonDownTime = event.downTime
    return when (event.keyCode) {
      KeyEvent.KEYCODE_MEDIA_NEXT -> {
        enqueue("next")
        true
      }
      KeyEvent.KEYCODE_MEDIA_PREVIOUS -> {
        enqueue("previous")
        true
      }
      KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> {
        enqueue("fastForward")
        true
      }
      KeyEvent.KEYCODE_MEDIA_REWIND -> {
        enqueue("rewind")
        true
      }
      KeyEvent.KEYCODE_HEADSETHOOK,
      KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
      KeyEvent.KEYCODE_MEDIA_PLAY,
      KeyEvent.KEYCODE_MEDIA_PAUSE -> {
        countPress()
        true
      }
      else -> false
    }
  }

  private fun countPress() {
    handler.removeCallbacks(resolvePress)
    handler.removeCallbacks(resetPress)
    pressCount += 1
    if (pressCount >= 4) {
      enqueue("fastForward")
      handler.postDelayed(resetPress, 3000)
      return
    }
    handler.postDelayed(resolvePress, 700)
  }

  private fun resolvePresses() {
    val count = pressCount
    pressCount = 0
    when (count) {
      1 -> enqueue("playPause")
      2 -> enqueue("double")
      3 -> enqueue("triple")
    }
  }

  @Synchronized
  private fun enqueue(action: String) {
    if (actions.size > 12) {
      actions.removeFirst()
    }
    actions.addLast(action)
    onActionQueued?.invoke()
  }
}
