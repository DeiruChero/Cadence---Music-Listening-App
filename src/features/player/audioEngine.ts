import {
  createAudioPlaylist,
  setAudioModeAsync,
  type AudioMetadata,
  type AudioPlaylist,
  type AudioPlaylistLoopMode,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';

import type { RepeatMode, Track } from '@/core/types';

let playlist: AudioPlaylist | null = null;
const artworkCache = new Map<string, string>();

const playlistListeners: ((engine: AudioPlaylist) => void)[] = [];

export function getPlaylist(): AudioPlaylist {
  if (!playlist) {
    playlist = createAudioPlaylist({
      sources: [],
      loop: 'none',
      updateInterval: 250,
    });
    for (const listener of playlistListeners) {
      listener(playlist);
    }
  }
  return playlist;
}

// Runs for the current native player and for any replacement.
export function onPlaylistCreated(listener: (engine: AudioPlaylist) => void): void {
  listener(getPlaylist());
  playlistListeners.push(listener);
}

// After an error or a system stop the native player sits idle and ignores play().
export function isPlaylistStopped(engine: AudioPlaylist): boolean {
  const status = engine.currentStatus;
  return engine.trackCount > 0 && !status.isLoaded && !status.isBuffering;
}

export function resetPlaylist(): void {
  const old = playlist;
  playlist = null;
  try {
    old?.destroy();
    old?.release();
  } catch {
    // The old player may already be released.
  }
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

function isLockScreenArtworkUrl(uri: string): boolean {
  return /^(https?|file):/i.test(uri);
}

function artworkCacheName(uri: string): string {
  return `lock-art-${uri.replace(/[^a-zA-Z0-9]+/g, '_').slice(-96)}.jpg`;
}

async function resolveLockScreenArtwork(uri: string | null | undefined): Promise<string | undefined> {
  if (!uri) {
    return undefined;
  }
  if (isLockScreenArtworkUrl(uri)) {
    return uri;
  }

  const cached = artworkCache.get(uri);
  if (cached) {
    return cached;
  }

  try {
    const destination = new File(Paths.cache, artworkCacheName(uri));
    if (!destination.exists) {
      await new File(uri).copy(destination);
    }
    artworkCache.set(uri, destination.uri);
    return destination.uri;
  } catch {
    return undefined;
  }
}

function lockScreenMetadata(track: Track, artworkUrl?: string): AudioMetadata {
  return {
    title: track.title,
    artist: track.artist,
    albumTitle: track.album,
    ...(artworkUrl ? { artworkUrl } : {}),
  };
}

async function applyLockScreen(track: Track | null, playing: boolean): Promise<void> {
  const engine = getPlaylist();
  if (!track) {
    engine.clearLockScreenControls();
    return;
  }

  const artworkUrl = await resolveLockScreenArtwork(track.artworkUri);
  const metadata = lockScreenMetadata(track, artworkUrl);

  engine.setActiveForLockScreen(true, metadata, {
    showNextTrack: true,
    showPreviousTrack: true,
    showSeekForward: true,
    showSeekBackward: true,
  });

  if (!playing && !engine.playing) {
    engine.updateLockScreenMetadata(metadata);
  }
}

export function syncLockScreen(track: Track | null, playing: boolean): void {
  void applyLockScreen(track, playing).catch(() => {
    // Playback should continue even if lock-screen metadata cannot be applied.
  });
}

// Returns false when the installed build cannot change pitch yet.
export function applySpeedAndPitch(engine: AudioPlaylist, speed: number, pitch: number): boolean {
  const native = engine as unknown as { playbackRate: number; setPlaybackPitch?: (value: number) => void };
  native.playbackRate = speed;
  if (!native.setPlaybackPitch) {
    return false;
  }
  native.setPlaybackPitch(pitch);
  return true;
}
