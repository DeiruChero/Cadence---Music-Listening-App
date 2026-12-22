import {
  createAudioPlaylist,
  setAudioModeAsync,
  type AudioPlaylist,
  type AudioPlaylistLoopMode,
} from 'expo-audio';

import type { RepeatMode, Track } from '@/core/types';

let playlist: AudioPlaylist | null = null;

export function getPlaylist(): AudioPlaylist {
  if (!playlist) {
    playlist = createAudioPlaylist({
      sources: [],
      loop: 'none',
      updateInterval: 250,
    });
  }
  return playlist;
}

export async function configureAudioSession(): Promise<void> {
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });
}

export function repeatToLoop(repeatMode: RepeatMode): AudioPlaylistLoopMode {
  if (repeatMode === 'one') return 'single';
  if (repeatMode === 'all') return 'all';
  return 'none';
}

export function loadPlaylist(tracks: Track[], startIndex: number, repeatMode: RepeatMode): AudioPlaylist {
  const engine = getPlaylist();
  engine.pause();
  engine.clear();
  for (const track of tracks) {
    engine.add({ uri: track.uri, name: track.title });
  }
  engine.loop = repeatToLoop(repeatMode);
  if (tracks.length > 0) {
    engine.skipTo(Math.min(Math.max(startIndex, 0), tracks.length - 1));
  }
  return engine;
}

export function syncLockScreen(track: Track | null, playing: boolean): void {
  const engine = getPlaylist();
  if (!track) {
    engine.clearLockScreenControls();
    return;
  }

  engine.setActiveForLockScreen(
    true,
    {
      title: track.title,
      artist: track.artist,
      albumTitle: track.album,
      artworkUrl: track.artworkUri ?? undefined,
    },
    {
      showNextTrack: true,
      showPreviousTrack: true,
      showSeekForward: true,
      showSeekBackward: true,
    },
  );

  if (!playing && !engine.playing) {
    engine.updateLockScreenMetadata({
      title: track.title,
      artist: track.artist,
      albumTitle: track.album,
      artworkUrl: track.artworkUri ?? undefined,
    });
  }
}
