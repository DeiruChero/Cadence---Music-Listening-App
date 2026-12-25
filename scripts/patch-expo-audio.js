// Patches expo-audio so Cadence can control pitch, gapless playback, and phone-call focus.
const fs = require('fs');
const path = require('path');

const audioDir = path.join(
  __dirname,
  '..',
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio'
);
const file = path.join(audioDir, 'AudioModule.kt');
const playlistFile = path.join(audioDir, 'AudioPlaylist.kt');
const mixFile = path.join(audioDir, 'CadenceChannelMix.kt');
const sessionCallbackFile = path.join(audioDir, 'service', 'AudioMediaSessionCallback.kt');

fs.writeFileSync(
  mixFile,
  `package expo.modules.audio

import android.content.Context
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.ChannelMixingAudioProcessor
import androidx.media3.common.audio.ChannelMixingMatrix
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink

@UnstableApi
object CadenceChannelMix {
  private val mixer = ChannelMixingAudioProcessor()

  init {
    apply(false, false, 0)
  }

  @Synchronized
  fun apply(enabled: Boolean, mono: Boolean, balance: Int) {
    val shift = balance.coerceIn(-10, 10)
    val left = if (!enabled) 1f else if (shift > 0) (10 - shift) / 10f else 1f
    val right = if (!enabled) 1f else if (shift < 0) (10 + shift) / 10f else 1f
    val coefficients = if (enabled && mono) {
      floatArrayOf(0.5f * left, 0.5f * left, 0.5f * right, 0.5f * right)
    } else {
      floatArrayOf(left, 0f, 0f, right)
    }
    mixer.putChannelMixingMatrix(ChannelMixingMatrix(2, 2, coefficients))
  }

  fun renderersFactory(context: Context): DefaultRenderersFactory {
    return object : DefaultRenderersFactory(context) {
      override fun buildAudioSink(
        context: Context,
        enableFloatOutput: Boolean,
        enableAudioTrackPlaybackParams: Boolean,
      ): AudioSink {
        return DefaultAudioSink.Builder(context)
          .setEnableFloatOutput(enableFloatOutput)
          .setEnableAudioTrackPlaybackParams(enableAudioTrackPlaybackParams)
          .setAudioProcessors(arrayOf<AudioProcessor>(mixer))
          .build()
      }
    }
  }
}
`
);

let playlistSource = fs.readFileSync(playlistFile, 'utf8');
if (!playlistSource.includes('CadenceChannelMix.renderersFactory')) {
  const playlistAnchor = `  player = ExoPlayer.Builder(context)
    .setLooper(context.mainLooper)`;
  if (!playlistSource.includes(playlistAnchor)) {
    throw new Error('patch-expo-audio: could not find the playlist player builder.');
  }
  playlistSource = playlistSource.replace(
    playlistAnchor,
    `  player = ExoPlayer.Builder(context, CadenceChannelMix.renderersFactory(context))
    .setLooper(context.mainLooper)`
  );
  fs.writeFileSync(playlistFile, playlistSource);
}

let source = fs.readFileSync(file, 'utf8');

function insertBefore(marker, anchor, addition) {
  if (source.includes(marker)) {
    return;
  }
  if (!source.includes(anchor)) {
    throw new Error(`patch-expo-audio: expo-audio changed, missing anchor for ${marker}.`);
  }
  source = source.replace(anchor, addition + anchor);
}

insertBefore(
  'Function("setPlaybackPitch")',
  '      Function("clear") { playlist: AudioPlaylist ->',
  `      Function("setPlaybackPitch") { playlist: AudioPlaylist, pitch: Float ->
        runOnMain {
          playlist.ref.playbackParameters = androidx.media3.common.PlaybackParameters(
            playlist.ref.playbackParameters.speed,
            pitch.coerceIn(0.5f, 2.0f)
          )
        }
      }

`
);

insertBefore(
  'Function("setChannelMix")',
  '    AsyncFunction("setAudioModeAsync")',
  `    Function("setChannelMix") { enabled: Boolean, mono: Boolean, balance: Int ->
      CadenceChannelMix.apply(enabled, mono, balance)
    }

`
);

insertBefore(
  'Function("getAudioSessionId")',
  '      Function("clear") { playlist: AudioPlaylist ->',
  `      Function("getAudioSessionId") { playlist: AudioPlaylist ->
        playlist.ref.audioSessionId
      }

`
);

insertBefore(
  'Function("setGaplessPlayback")',
  '      Function("clear") { playlist: AudioPlaylist ->',
  `      Function("setGaplessPlayback") { playlist: AudioPlaylist, enabled: Boolean ->
        runOnMain {
          playlist.ref.pauseAtEndOfMediaItems = !enabled
        }
      }

`
);

insertBefore(
  'Function("setIgnoreTransientAudioFocusLoss")',
  '    AsyncFunction("setAudioModeAsync")',
  `    Function("setIgnoreTransientAudioFocusLoss") { ignore: Boolean ->
      ignoreTransientAudioFocusLoss = ignore
    }

`
);

if (!source.includes('var ignoreTransientAudioFocusLoss')) {
  const fieldAnchor = '  private val audioFocusChangeListener';
  if (!source.includes(fieldAnchor)) {
    throw new Error('patch-expo-audio: could not find the audio focus listener.');
  }
  source = source.replace(
    fieldAnchor,
    '  @Volatile private var ignoreTransientAudioFocusLoss = true\n  private val audioFocusChangeListener'
  );
}

const focusGuard = `      if (ignoreTransientAudioFocusLoss &&
        (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT ||
          focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK)) {
        return@launch
      }
`;
if (!source.includes('if (ignoreTransientAudioFocusLoss &&')) {
  const listenerAnchor = `      if (!focusRequestRegistered) {
        return@launch
      }
      when (focusChange) {`;
  if (!source.includes(listenerAnchor)) {
    throw new Error('patch-expo-audio: could not find the audio focus change handler.');
  }
  source = source.replace(
    listenerAnchor,
    `      if (!focusRequestRegistered) {
        return@launch
      }
${focusGuard}      when (focusChange) {`
  );
}

fs.writeFileSync(file, source);

let callbackSource = fs.readFileSync(sessionCallbackFile, 'utf8');
if (!callbackSource.includes('fun onMediaButtonEvent')) {
  if (!callbackSource.includes('import android.content.Intent')) {
    callbackSource = callbackSource.replace(
      'import android.os.Bundle',
      'import android.content.Intent\nimport android.os.Bundle\nimport android.view.KeyEvent'
    );
  }
  const callbackAnchor = 'class AudioMediaSessionCallback(\n  private val service: AudioControlsService\n) : MediaSession.Callback {';
  if (!callbackSource.includes(callbackAnchor)) {
    throw new Error('patch-expo-audio: could not find the media session callback.');
  }
  callbackSource = callbackSource.replace(
    callbackAnchor,
    `${callbackAnchor}
  override fun onMediaButtonEvent(
    session: MediaSession,
    controller: MediaSession.ControllerInfo,
    intent: Intent
  ): Boolean {
    val event = intent.getParcelableExtra<KeyEvent>(Intent.EXTRA_KEY_EVENT)
    val hook = event?.keyCode == KeyEvent.KEYCODE_HEADSETHOOK ||
      event?.keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE ||
      event?.keyCode == KeyEvent.KEYCODE_MEDIA_PLAY ||
      event?.keyCode == KeyEvent.KEYCODE_MEDIA_PAUSE
    if (!hook) {
      return super.onMediaButtonEvent(session, controller, intent)
    }
    return try {
      val bridge = Class.forName("expo.modules.musiclibrary.HeadsetBridge")
      val instance = bridge.getField("INSTANCE").get(null)
      bridge.getMethod("handleExternalButton", android.content.Context::class.java, Intent::class.java)
        .invoke(instance, service, intent) as Boolean
    } catch (_: Exception) {
      super.onMediaButtonEvent(session, controller, intent)
    }
  }
`
  );
  fs.writeFileSync(sessionCallbackFile, callbackSource);
}
