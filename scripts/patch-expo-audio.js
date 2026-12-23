// Adds pitch control to expo-audio's playlist player, which only exposes speed.
const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  '..',
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt'
);
const marker = 'Function("setPlaybackPitch")';
const anchor = '      Function("clear") { playlist: AudioPlaylist ->';
const addition = `      Function("setPlaybackPitch") { playlist: AudioPlaylist, pitch: Float ->
        runOnMain {
          playlist.ref.playbackParameters = androidx.media3.common.PlaybackParameters(
            playlist.ref.playbackParameters.speed,
            pitch.coerceIn(0.5f, 2.0f)
          )
        }
      }

`;

const source = fs.readFileSync(file, 'utf8');
if (!source.includes(marker)) {
  if (!source.includes(anchor)) {
    throw new Error('patch-expo-audio: expo-audio changed, update the anchor in this script.');
  }
  fs.writeFileSync(file, source.replace(anchor, addition + anchor));
}
