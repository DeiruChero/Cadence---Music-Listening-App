package expo.modules.audio

import android.content.Context
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi

// Playback behaviour that has to keep running while JS timers are paused in the background.
@androidx.annotation.OptIn(UnstableApi::class)
object CadencePlayback {
  private const val GAP_MS = 800L
  private const val AUTOPLAY_GUARD_MS = 3000L

  private val handler = Handler(Looper.getMainLooper())
  private var playlist: AudioPlaylist? = null
  private var listener: Player.Listener? = null
  private var watchingDevices = false
  private var connectedOutputs: Set<Int>? = null

  private var fadeInMs = 0L
  private var fadeOutMs = 0L
  private var gapless = true
  private var pauseWhenNoisy = true
  private var preventAutoplay = false
  @Volatile private var autoplayGuardUntil = 0L
  private var externalPlayAt = 0L

  private var baseVolume = 1f
  private var fade = 1f
  private var fadeRun: Runnable? = null
  private var fadingOut = false
  private var inGap = false
  private var gapRun: Runnable? = null
  private var sleepRun: Runnable? = null
  private var sleepAt = 0L
  private var internal = false

  fun attach(context: Context, next: AudioPlaylist) {
    detach()
    playlist = next
    fade = 1f
    baseVolume = next.ref.volume
    val player = next.ref
    val watcher = object : Player.Listener {
      override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
        if (internal) return
        if (!playWhenReady && reason == Player.PLAY_WHEN_READY_CHANGE_REASON_END_OF_MEDIA_ITEM && !gapless) {
          startGap(next)
          return
        }
        if (!playWhenReady) {
          cancelFade()
          fade = 1f
          applyVolume()
        }
      }

      override fun onPositionDiscontinuity(oldPosition: Player.PositionInfo, newPosition: Player.PositionInfo, reason: Int) {
        if (inGap && !internal && reason == Player.DISCONTINUITY_REASON_SEEK) {
          cancelGap()
          next.requestPlay()
        }
      }
    }
    player.addListener(watcher)
    listener = watcher
    applySettings()
    watchDevices(context.applicationContext)
    if (sleepAt > 0L) scheduleSleep(sleepAt)
  }

  fun detach(target: AudioPlaylist? = playlist) {
    if (target == null || target !== playlist) return
    cancelFade()
    cancelGap()
    sleepRun?.let(handler::removeCallbacks)
    sleepRun = null
    listener?.let { target.ref.removeListener(it) }
    listener = null
    playlist = null
  }

  fun configure(fadeIn: Int, fadeOut: Int, gaplessOn: Boolean, noisy: Boolean, blockAutoplay: Boolean) {
    fadeInMs = fadeIn.toLong().coerceAtLeast(0)
    fadeOutMs = fadeOut.toLong().coerceAtLeast(0)
    gapless = gaplessOn
    pauseWhenNoisy = noisy
    preventAutoplay = blockAutoplay
    if (!blockAutoplay) autoplayGuardUntil = 0L
    applySettings()
  }

  private fun applySettings() {
    val player = playlist?.ref ?: return
    player.pauseAtEndOfMediaItems = !gapless
    player.setHandleAudioBecomingNoisy(pauseWhenNoisy)
    if (gapless && inGap) {
      gapRun?.let {
        handler.removeCallbacks(it)
        it.run()
      }
    }
  }

  fun owns(player: Player): Boolean = playlist?.ref === player

  fun setVolume(player: Player, volume: Float) {
    if (!owns(player)) {
      player.volume = volume
      return
    }
    baseVolume = volume
    applyVolume()
  }

  fun volume(target: AudioPlaylist): Float = if (target === playlist) baseVolume else target.ref.volume

  private fun applyVolume() {
    playlist?.ref?.volume = (baseVolume * fade).coerceIn(0f, 1f)
  }

  fun holdsFocus(player: Player): Boolean = owns(player) && inGap

  fun status(player: Player, playing: Boolean): Boolean {
    if (!owns(player)) return playing
    if (fadingOut) return false
    return inGap || playing
  }

  fun play(target: AudioPlaylist) {
    if (target !== playlist) {
      target.requestPlay()
      return
    }
    autoplayGuardUntil = 0L
    externalPlayAt = 0L
    cancelGap()
    val player = target.ref
    val wasFadingOut = fadingOut
    val wasFadingIn = fadeRun != null && !fadingOut
    if (wasFadingIn && player.playWhenReady) return
    cancelFade()
    if (wasFadingOut && player.playWhenReady) {
      runFade(fade, 1f, fadeInMs) {}
      target.cadenceStatusChanged()
      return
    }
    if (fadeInMs > 0 && !player.playWhenReady) {
      fade = 0f
      applyVolume()
      target.requestPlay()
      runFade(0f, 1f, fadeInMs) {}
    } else {
      fade = 1f
      applyVolume()
      target.requestPlay()
    }
  }

  fun pause(target: AudioPlaylist, immediate: Boolean) {
    if (target !== playlist) {
      target.isPaused = false
      target.ref.pause()
      return
    }
    val player = target.ref
    if (inGap) {
      cancelGap()
      stopNow(target)
      target.onPlaybackStateChange?.invoke(false)
      target.cadenceStatusChanged()
      return
    }
    if (!immediate && fadeOutMs > 0 && player.isPlaying) {
      if (fadingOut) return
      cancelFade()
      fadingOut = true
      runFade(fade, 0f, fadeOutMs) {
        fadingOut = false
        stopNow(target)
      }
      target.cadenceStatusChanged()
      return
    }
    cancelFade()
    stopNow(target)
  }

  private fun stopNow(target: AudioPlaylist) {
    target.isPaused = false
    internal = true
    target.ref.pause()
    internal = false
    fade = 1f
    applyVolume()
  }

  private fun runFade(from: Float, to: Float, duration: Long, done: () -> Unit) {
    if (duration <= 0) {
      fade = to
      applyVolume()
      done()
      return
    }
    val started = SystemClock.uptimeMillis()
    val run = object : Runnable {
      override fun run() {
        val progress = ((SystemClock.uptimeMillis() - started).toFloat() / duration).coerceIn(0f, 1f)
        fade = from + (to - from) * progress
        applyVolume()
        if (progress < 1f) {
          handler.postDelayed(this, 30)
        } else {
          fadeRun = null
          done()
        }
      }
    }
    fadeRun = run
    handler.post(run)
  }

  private fun cancelFade() {
    fadeRun?.let(handler::removeCallbacks)
    fadeRun = null
    fadingOut = false
  }

  private fun startGap(target: AudioPlaylist) {
    val player = target.ref
    if (fadingOut) {
      cancelFade()
      fade = 1f
      applyVolume()
      return
    }
    val next = when {
      player.repeatMode == Player.REPEAT_MODE_ONE -> player.currentMediaItemIndex
      player.hasNextMediaItem() -> player.nextMediaItemIndex
      else -> -1
    }
    if (next < 0) return
    cancelGap()
    inGap = true
    val run = Runnable {
      gapRun = null
      inGap = false
      if (playlist !== target) return@Runnable
      internal = true
      player.seekToDefaultPosition(next)
      internal = false
      target.requestPlay()
    }
    gapRun = run
    handler.postDelayed(run, GAP_MS)
  }

  fun cancelGap() {
    gapRun?.let(handler::removeCallbacks)
    gapRun = null
    inGap = false
  }

  fun scheduleSleep(at: Long) {
    sleepRun?.let(handler::removeCallbacks)
    sleepRun = null
    sleepAt = at
    if (at <= 0L) return
    val run = Runnable {
      sleepRun = null
      sleepAt = 0L
      playlist?.let {
        pause(it, false)
        it.cadenceStatusChanged()
      }
    }
    sleepRun = run
    handler.postDelayed(run, (at - System.currentTimeMillis()).coerceAtLeast(0))
  }

  fun autoplayBlocked(): Boolean = preventAutoplay && SystemClock.uptimeMillis() < autoplayGuardUntil

  // Playback requested by the media session, such as a headset that sends "play" on connect.
  fun externalPlay(player: Player, onPlay: () -> Unit) {
    val target = playlist
    if (target == null || target.ref !== player) {
      onPlay()
      return
    }
    if (autoplayBlocked() && !status(player, player.isPlaying)) return
    val wasPlaying = status(player, player.isPlaying)
    play(target)
    if (!wasPlaying) externalPlayAt = SystemClock.uptimeMillis()
  }

  fun externalPause(player: Player): Boolean {
    val target = playlist
    if (target == null || target.ref !== player) return false
    pause(target, false)
    return true
  }

  private fun watchDevices(context: Context) {
    if (watchingDevices) return
    watchingDevices = true
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    audio.registerAudioDeviceCallback(object : AudioDeviceCallback() {
      override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>) = refreshOutputs(audio)
      override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>) = refreshOutputs(audio)
    }, handler)
    refreshOutputs(audio)
  }

  private fun refreshOutputs(audio: AudioManager) {
    val outputs = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
      .filter { it.type in HEADSET_TYPES }
      .map { it.id }
      .toSet()
    val previous = connectedOutputs
    connectedOutputs = outputs
    if (previous == null || !preventAutoplay || (outputs - previous).isEmpty()) return
    val target = playlist ?: return
    val now = SystemClock.uptimeMillis()
    if (externalPlayAt > 0L && now - externalPlayAt < 1500L) {
      pause(target, true)
      externalPlayAt = 0L
    }
    if (!status(target.ref, target.ref.isPlaying)) {
      autoplayGuardUntil = now + AUTOPLAY_GUARD_MS
    }
  }

  private val HEADSET_TYPES = setOf(
    AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
    AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
    26, // TYPE_BLE_HEADSET
    27, // TYPE_BLE_SPEAKER
    AudioDeviceInfo.TYPE_WIRED_HEADSET,
    AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
    AudioDeviceInfo.TYPE_USB_HEADSET,
    AudioDeviceInfo.TYPE_USB_DEVICE,
    AudioDeviceInfo.TYPE_USB_ACCESSORY
  )
}
