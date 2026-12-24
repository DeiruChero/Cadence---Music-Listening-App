package expo.modules.musiclibrary

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent

object HeadsetBridge {
  private val handler = Handler(Looper.getMainLooper())
  private var receiver: BroadcastReceiver? = null
  private var pressCount = 0
  private var pendingAction = ""
  private val resolvePress = Runnable { resolvePresses() }
  private val resetPress = Runnable {
    pressCount = 0
  }

  @Synchronized
  fun start(context: Context) {
    if (receiver != null) {
      return
    }
    val app = context.applicationContext
    val next = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context, intent: Intent) {
        when (intent.action) {
          AudioManager.ACTION_AUDIO_BECOMING_NOISY -> setAction("noisy")
          Intent.ACTION_MEDIA_BUTTON -> {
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
      priority = IntentFilter.SYSTEM_HIGH_PRIORITY
    }
    if (Build.VERSION.SDK_INT >= 33) {
      app.registerReceiver(next, filter, Context.RECEIVER_EXPORTED)
    } else {
      app.registerReceiver(next, filter)
    }
    receiver = next
  }

  @Synchronized
  fun consume(): String {
    val action = pendingAction
    pendingAction = ""
    return action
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
    return when (event.keyCode) {
      KeyEvent.KEYCODE_MEDIA_NEXT -> {
        setAction("next")
        true
      }
      KeyEvent.KEYCODE_MEDIA_PREVIOUS -> {
        setAction("previous")
        true
      }
      KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> {
        setAction("fastForward")
        true
      }
      KeyEvent.KEYCODE_MEDIA_REWIND -> {
        setAction("rewind")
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
      setAction("fastForward")
      handler.postDelayed(resetPress, 3000)
      return
    }
    handler.postDelayed(resolvePress, 700)
  }

  private fun resolvePresses() {
    val count = pressCount
    pressCount = 0
    when (count) {
      1 -> setAction("playPause")
      2 -> setAction("double")
      3 -> setAction("triple")
    }
  }

  @Synchronized
  private fun setAction(action: String) {
    pendingAction = action
  }
}
