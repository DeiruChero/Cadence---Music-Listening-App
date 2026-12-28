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

fs.copyFileSync(path.join(__dirname, 'native', 'CadencePlayback.kt'), path.join(audioDir, 'CadencePlayback.kt'));

function patchFile(target, marker, anchor, replacement) {
  const current = fs.readFileSync(target, 'utf8');
  if (current.includes(marker)) {
    return;
  }
  if (!current.includes(anchor)) {
    throw new Error(`patch-expo-audio: expo-audio changed, missing anchor for ${marker}.`);
  }
  fs.writeFileSync(target, current.replace(anchor, replacement));
}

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

patchFile(
  playlistFile,
  'fun cadenceStatusChanged',
  '  override fun releasePlayer() {',
  `  fun cadenceStatusChanged() {
    sendStatusUpdate()
  }

  override fun releasePlayer() {
    CadencePlayback.detach(this)`
);

patchFile(
  playlistFile,
  'CadencePlayback.cancelGap()',
  '  fun clear() {',
  `  fun clear() {
    CadencePlayback.cancelGap()`
);

patchFile(
  playlistFile,
  'CadencePlayback.status',
  '      "playing" to playingStatus,',
  '      "playing" to CadencePlayback.status(ref, playingStatus),'
);

patchFile(
  playlistFile,
  'CadencePlayback.volume',
  '      "volume" to ref.volume,',
  '      "volume" to CadencePlayback.volume(this),'
);

patchFile(
  path.join(audioDir, 'BaseAudioPlayer.kt'),
  'CadencePlayback.status',
  '        sendStatusUpdate(mapOf("playing" to isPlaying))',
  '        sendStatusUpdate(mapOf("playing" to CadencePlayback.status(ref, isPlaying)))'
);

const playableFile = path.join(audioDir, 'Playable.kt');
patchFile(
  playableFile,
  'CadencePlayback.setVolume(player, 0f)',
  '      player.volume = 0f',
  '      CadencePlayback.setVolume(player, 0f)'
);
patchFile(
  playableFile,
  'CadencePlayback.setVolume(player, boundedVolume)',
  '      player.volume = boundedVolume',
  '      CadencePlayback.setVolume(player, boundedVolume)'
);

const controlsFile = path.join(audioDir, 'service', 'AudioControlsService.kt');
patchFile(
  controlsFile,
  'CadencePlayback.externalPlay',
  `        ACTION_PLAY -> {
          if (shouldPlayInSilentMode()) {
            playable.requestPlay()
          }
        }
        ACTION_PAUSE -> currentPlayer.pause()
        ACTION_TOGGLE ->
          if (currentPlayer.isPlaying) {
            currentPlayer.pause()
          } else if (shouldPlayInSilentMode()) {
            playable.requestPlay()
          }`,
  `        ACTION_PLAY -> {
          if (shouldPlayInSilentMode()) {
            expo.modules.audio.CadencePlayback.externalPlay(currentPlayer) { playable.requestPlay() }
          }
        }
        ACTION_PAUSE -> {
          if (!expo.modules.audio.CadencePlayback.externalPause(currentPlayer)) currentPlayer.pause()
        }
        ACTION_TOGGLE ->
          if (expo.modules.audio.CadencePlayback.status(currentPlayer, currentPlayer.isPlaying)) {
            if (!expo.modules.audio.CadencePlayback.externalPause(currentPlayer)) currentPlayer.pause()
          } else if (shouldPlayInSilentMode()) {
            expo.modules.audio.CadencePlayback.externalPlay(currentPlayer) { playable.requestPlay() }
          }`
);

const requestingFile = path.join(audioDir, 'PlayRequestingPlayer.kt');
patchFile(
  requestingFile,
  'CadencePlayback.externalPlay',
  `  override fun play() = onPlay()

  override fun setPlayWhenReady(playWhenReady: Boolean) {
    if (playWhenReady) {
      onPlay()
    } else {
      super.setPlayWhenReady(false)
    }
  }`,
  `  override fun play() = CadencePlayback.externalPlay(wrappedPlayer, onPlay)

  override fun pause() {
    if (!CadencePlayback.externalPause(wrappedPlayer)) {
      super.pause()
    }
  }

  override fun setPlayWhenReady(playWhenReady: Boolean) {
    if (playWhenReady) {
      play()
    } else {
      pause()
    }
  }`
);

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

function replaceInModule(marker, anchor, replacement) {
  if (source.includes(marker)) {
    return;
  }
  if (!source.includes(anchor)) {
    throw new Error(`patch-expo-audio: expo-audio changed, missing anchor for ${marker}.`);
  }
  source = source.replace(anchor, replacement);
}

replaceInModule(
  'CadencePlayback.attach',
  '          playlists[playlist.id] = playlist',
  `          CadencePlayback.attach(context, playlist)
          playlists[playlist.id] = playlist`
);
replaceInModule(
  'CadencePlayback.status',
  '          playlist.ref.isPlaying',
  '          CadencePlayback.status(playlist.ref, playlist.ref.isPlaying)'
);
replaceInModule(
  'CadencePlayback.volume',
  '          playlist.ref.volume',
  '          CadencePlayback.volume(playlist)'
);
replaceInModule(
  'CadencePlayback.play(playlist)',
  '          playWithAudioFocus(playlist)\n        }',
  '          CadencePlayback.play(playlist)\n        }'
);
replaceInModule(
  'CadencePlayback.pause(playlist, true)',
  `          playlist.isPaused = false
          playlist.ref.pause()`,
  '          CadencePlayback.pause(playlist, true)'
);
replaceInModule(
  'CadencePlayback.holdsFocus',
  '      allPlayables.any { it.isPlaying || it.hasActivePlaybackIntent() }',
  '      allPlayables.any { it.isPlaying || it.hasActivePlaybackIntent() || CadencePlayback.holdsFocus(it.player) }'
);
replaceInModule(
  'CadencePlayback.detach(playlist)',
  '          playlist.clearLockScreenControls()\n          playlists.remove(playlist.id)',
  '          CadencePlayback.detach(playlist)\n          playlist.clearLockScreenControls()\n          playlists.remove(playlist.id)'
);

insertBefore(
  'Function("fadePause")',
  '      Function("clear") { playlist: AudioPlaylist ->',
  `      Function("fadePause") { playlist: AudioPlaylist ->
        runOnMain {
          CadencePlayback.pause(playlist, false)
          releaseAudioFocusIfUnused()
        }
      }

`
);

insertBefore(
  'Function("configureCadencePlayback")',
  '    AsyncFunction("setAudioModeAsync")',
  `    Function("configureCadencePlayback") { fadeIn: Int, fadeOut: Int, gapless: Boolean, pauseWhenNoisy: Boolean, preventAutoplay: Boolean ->
      runOnMain {
        CadencePlayback.configure(fadeIn, fadeOut, gapless, pauseWhenNoisy, preventAutoplay)
      }
    }

    Function("setCadenceSleepAt") { at: Double ->
      runOnMain {
        CadencePlayback.scheduleSleep(at.toLong())
      }
    }

    Function("isCadenceAutoplayBlocked") {
      CadencePlayback.autoplayBlocked()
    }

`
);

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
