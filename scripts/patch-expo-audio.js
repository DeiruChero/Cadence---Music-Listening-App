// Patches expo-audio so Cadence can control pitch, gapless playback, and phone-call focus.
const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  '..',
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt'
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
