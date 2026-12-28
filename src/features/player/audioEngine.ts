import {
  createAudioPlaylist,
  setAudioModeAsync,
  type AudioMetadata,
  type AudioPlaylist,
  type AudioPlaylistLoopMode,
} from 'expo-audio';
import { requireNativeModule } from 'expo';
import { File, Paths } from 'expo-file-system';

import type { RepeatMode, Track } from '@/core/types';
import { loadTrackArtwork } from '@/features/library/artwork';
import { useSettingsStore } from '@/features/settings/settingsStore';

type AudioNative = {
  setIgnoreTransientAudioFocusLoss?: (ignore: boolean) => void;
  setChannelMix?: (enabled: boolean, mono: boolean, balance: number) => void;
  configureCadencePlayback?: (
    fadeInMs: number,
    fadeOutMs: number,
    gapless: boolean,
    pauseWhenNoisy: boolean,
    preventAutoplay: boolean,
  ) => void;
  setCadenceSleepAt?: (at: number) => void;
  isCadenceAutoplayBlocked?: () => boolean;
};

function audioNative(): AudioNative | null {
  try {
    return requireNativeModule<AudioNative>('ExpoAudio');
  } catch {
    return null;
  }
}

export function hasNativePlayback(): boolean {
  return typeof audioNative()?.configureCadencePlayback === 'function';
}

export function setNativeSleepAt(at: number | null): void {
  audioNative()?.setCadenceSleepAt?.(at ?? 0);
}

export function nativeAutoplayBlocked(): boolean {
  return audioNative()?.isCadenceAutoplayBlocked?.() ?? false;
}

export function setChannelMix(enabled: boolean, mono: boolean, balance: number): void {
  try {
    requireNativeModule<AudioNative>('ExpoAudio').setChannelMix?.(enabled, mono, balance);
  } catch {
    // Channel mixing is available after the native audio patch is rebuilt.
  }
}

type GaplessPlaylist = AudioPlaylist & {
  setGaplessPlayback?: (enabled: boolean) => void;
  getAudioSessionId?: () => number;
  fadePause?: () => void;
};

export function fadePauseEngine(engine: AudioPlaylist): boolean {
  const native = engine as GaplessPlaylist;
  if (!native.fadePause) {
    return false;
  }
  native.fadePause();
  return true;
}

let outputGain = 1;
let lastVolume = 1;

export function setOutputGain(gain: number): void {
  outputGain = Math.min(Math.max(gain, 0), 1);
  setEngineVolume(lastVolume);
}

export function getAudioSessionId(): number {
  try {
    return (getPlaylist() as GaplessPlaylist).getAudioSessionId?.() ?? 0;
  } catch {
    return 0;
  }
}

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
  // Cadence handles phone calls itself so pausing and resuming follow the user's settings.
  try {
    requireNativeModule<AudioNative>('ExpoAudio').setIgnoreTransientAudioFocusLoss?.(true);
  } catch {
    // Older builds pause on focus loss until the app is rebuilt.
  }
}

export function applyPlaybackSettings(engine: AudioPlaylist = getPlaylist()): void {
  const settings = useSettingsStore.getState();
  const native = audioNative();
  if (native?.configureCadencePlayback) {
    native.configureCadencePlayback(
      Math.round(settings.fadeInMs),
      Math.round(settings.fadeOutMs),
      settings.gaplessPlayback,
      settings.pauseWhenDisconnected,
      settings.preventUnwantedAutoplay,
    );
    return;
  }
  (engine as GaplessPlaylist).setGaplessPlayback?.(settings.gaplessPlayback);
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
  applyPlaybackSettings(engine);
  if (tracks.length > 0) {
    engine.skipTo(Math.min(Math.max(startIndex, 0), tracks.length - 1));
  }
  return engine;
}

export function setEngineVolume(volume: number): void {
  lastVolume = Math.min(Math.max(volume, 0), 1);
  getPlaylist().volume = lastVolume * outputGain;
}

export async function fadeEngineVolume(from: number, to: number, durationMs: number): Promise<void> {
  if (durationMs <= 0) {
    setEngineVolume(to);
    return;
  }
  const steps = Math.max(1, Math.round(durationMs / 40));
  for (let step = 1; step <= steps; step += 1) {
    setEngineVolume(from + ((to - from) * step) / steps);
    await new Promise((resolve) => setTimeout(resolve, durationMs / steps));
  }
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

  const artworkUri = await loadTrackArtwork(track.id, track.artworkUri);
  const artworkUrl = await resolveLockScreenArtwork(artworkUri);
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
