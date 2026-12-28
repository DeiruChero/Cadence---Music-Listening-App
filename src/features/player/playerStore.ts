import { create } from 'zustand';

import { getSetting, getTracksByIds, markTrackPlayed, setSetting } from '@/core/db/libraryRepo';
import { findQueueBySource, getQueue, saveQueue } from '@/core/db/queueRepo';
import { shuffleArray } from '@/core/format';
import type { QueueSourceType, RepeatMode, Track } from '@/core/types';

import { useLibraryStore } from '@/features/library/libraryStore';
import { useSettingsStore } from '@/features/settings/settingsStore';

import { useEqualizerStore } from './equalizerStore';

import {
  applyPlaybackSettings,
  applySpeedAndPitch,
  configureAudioSession,
  getPlaylist,
  isPlaylistStopped,
  loadPlaylist,
  onPlaylistCreated,
  repeatToLoop,
  resetPlaylist,
  setNativeSleepAt,
  syncLockScreen,
} from './audioEngine';
import { beginPlayback, pausePlayback, playbackBlockedByVolume, startPlaybackMonitor } from './playbackPolicy';

type PlayerState = {
  ready: boolean;
  queueId: string | null;
  queueName: string;
  sourceType: QueueSourceType;
  sourceId: string | null;
  tracks: Track[];
  originalTracks: Track[];
  currentIndex: number;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  sleepAt: number | null;
  sleepSongsLeft: number | null;
  playbackSpeed: number;
  playbackPitch: number;
  setSpeedAndPitch: (speed: number, pitch: number) => boolean;
  removeTracks: (trackIds: string[]) => void;
  replaceTrack: (track: Track) => void;
  initialize: () => Promise<void>;
  playCollection: (input: {
    tracks: Track[];
    startIndex?: number;
    name: string;
    sourceType: QueueSourceType;
    sourceId?: string | null;
    resumeIfSameSource?: boolean;
    shuffle?: boolean;
  }) => Promise<void>;
  restoreQueue: (queueId: string) => Promise<void>;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seekTo: (positionMs: number) => Promise<void>;
  seekBy: (deltaMs: number) => Promise<void>;
  skipTo: (index: number) => void;
  toggleShuffle: () => Promise<void>;
  cycleRepeat: () => void;
  playNext: (track: Track) => Promise<void>;
  addToQueue: (track: Track) => Promise<void>;
  removeFromQueue: (index: number) => Promise<void>;
  setSleepTimer: (minutes: number | null) => void;
  setSleepAfterSongs: (count: number | null) => void;
  syncFromEngine: () => void;
};

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let sleepTimer: ReturnType<typeof setInterval> | null = null;
let lastCountedTrackId: string | null = null;

function currentTrack(state: Pick<PlayerState, 'tracks' | 'currentIndex'>): Track | null {
  return state.tracks[state.currentIndex] ?? null;
}

async function persistQueue(state: PlayerState) {
  if (!state.queueId || state.tracks.length === 0) {
    return;
  }

  await saveQueue({
    id: state.queueId,
    name: state.queueName,
    sourceType: state.sourceType,
    sourceId: state.sourceId,
    currentIndex: state.currentIndex,
    positionMs: state.positionMs,
    shuffle: state.shuffle,
    repeatMode: state.repeatMode,
    trackIds: state.originalTracks.map((track) => track.id),
  });
  await setSetting('activeQueueId', state.queueId);
  const library = useLibraryStore.getState();
  await (library.refreshPlaybackStats ?? library.refresh)();
}

// Replaces a stopped native player with a fresh one holding the same queue.
function rebuildPlaylist(tracks: Track[], index: number, repeatMode: RepeatMode, positionMs: number) {
  resetPlaylist();
  const engine = loadPlaylist(tracks, index, repeatMode);
  if (positionMs > 0) {
    void engine.seekTo(positionMs / 1000);
  }
  return engine;
}

let errorStreak = 0;
let equalizerArmed = false;

function schedulePersist(get: () => PlayerState) {
  if (persistTimer) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    void persistQueue(get());
  }, 400);
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  ready: false,
  queueId: null,
  queueName: 'Now playing',
  sourceType: 'custom',
  sourceId: null,
  tracks: [],
  originalTracks: [],
  currentIndex: 0,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  shuffle: false,
  repeatMode: 'off',
  sleepAt: null,
  sleepSongsLeft: null,
  playbackSpeed: 1,
  playbackPitch: 1,
  setSpeedAndPitch: (speed, pitch) => {
    set({ playbackSpeed: speed, playbackPitch: pitch });
    void setSetting('playbackTuning', JSON.stringify({ speed, pitch }));
    return applySpeedAndPitch(getPlaylist(), speed, pitch);
  },
  removeTracks: (trackIds) => {
    const state = get();
    const removed = new Set(trackIds);
    if (!state.tracks.some((track) => removed.has(track.id))) {
      return;
    }
    const current = currentTrack(state);
    const tracks = state.tracks.filter((track) => !removed.has(track.id));
    const originalTracks = state.originalTracks.filter((track) => !removed.has(track.id));
    const currentKept = current !== null && !removed.has(current.id);
    const before = state.tracks.slice(0, state.currentIndex).filter((track) => !removed.has(track.id)).length;
    const currentIndex = Math.max(0, Math.min(before, tracks.length - 1));

    if (tracks.length === 0) {
      getPlaylist().clear();
      getPlaylist().clearLockScreenControls();
      set({ tracks, originalTracks, currentIndex: 0, isPlaying: false, positionMs: 0, durationMs: 0 });
      return;
    }

    set({ tracks, originalTracks, currentIndex, positionMs: currentKept ? state.positionMs : 0 });
    const engine = loadPlaylist(tracks, currentIndex, state.repeatMode);
    if (currentKept && state.positionMs > 0) {
      void engine.seekTo(state.positionMs / 1000);
    }
    if (state.isPlaying) {
      engine.play();
    }
    syncLockScreen(tracks[currentIndex], state.isPlaying);
    schedulePersist(get);
  },
  initialize: async () => {
    try {
      await configureAudioSession();
      const tuning = await getSetting('playbackTuning');
      if (tuning) {
        const { speed, pitch } = JSON.parse(tuning) as { speed: number; pitch: number };
        set({ playbackSpeed: speed, playbackPitch: pitch });
      }
      onPlaylistCreated((playlist) => {
        applySpeedAndPitch(playlist, get().playbackSpeed, get().playbackPitch);
        applyPlaybackSettings(playlist);
        playlist.addListener('playlistStatusUpdate', (status) => {
          const error = (status as { error?: { message?: string } }).error;
          if (!error) {
            if (status.playing) {
              errorStreak = 0;
              if (!equalizerArmed) {
                equalizerArmed = true;
                useEqualizerStore.getState().syncEngine();
              }
            } else {
              equalizerArmed = false;
            }
            get().syncFromEngine();
            return;
          }
          const { tracks, currentIndex, repeatMode } = get();
          console.warn(`Could not play "${tracks[currentIndex]?.title}": ${error.message}`);
          errorStreak += 1;
          if (errorStreak > 3 || currentIndex + 1 >= tracks.length) {
            set({ isPlaying: false });
            return;
          }
          // Skip the broken file instead of leaving playback stuck.
          void Promise.resolve().then(() => {
            rebuildPlaylist(tracks, currentIndex + 1, repeatMode, 0).play();
            set({ currentIndex: currentIndex + 1, positionMs: 0 });
          });
        });
        playlist.addListener('trackChanged', ({ currentIndex }) => {
          const state = get();
          const track = state.tracks[currentIndex];
          set({ currentIndex, positionMs: 0, durationMs: track?.durationMs ?? 0 });
          useEqualizerStore.getState().syncEngine();
          if (track && track.id !== lastCountedTrackId) {
            lastCountedTrackId = track.id;
            void markTrackPlayed(track.id).then(() => {
              const library = useLibraryStore.getState();
              return (library.refreshPlaybackStats ?? library.refresh)();
            });
            const remaining = get().sleepSongsLeft;
            if (remaining != null) {
              if (remaining <= 1) {
                playlist.pause();
                set({ isPlaying: false, sleepSongsLeft: null, sleepAt: null });
              } else {
                set({ sleepSongsLeft: remaining - 1 });
              }
            }
          }
          syncLockScreen(track ?? null, playlist.playing);
          schedulePersist(get);
        });
      });
      setInterval(() => {
        get().syncFromEngine();
      }, 500);
      startPlaybackMonitor({
        isPlaying: () => getPlaylist().playing,
        pause: () => {
          if (getPlaylist().playing) {
            get().togglePlay();
          }
        },
        resume: () => {
          if (!getPlaylist().playing) {
            get().togglePlay();
          }
        },
        next: () => get().next(),
        previous: () => get().previous(),
        seekBy: (deltaMs) => {
          void get().seekBy(deltaMs);
        },
      });
      useSettingsStore.subscribe((state, previous) => {
        if (
          state.gaplessPlayback !== previous.gaplessPlayback ||
          state.fadeInMs !== previous.fadeInMs ||
          state.fadeOutMs !== previous.fadeOutMs ||
          state.pauseWhenDisconnected !== previous.pauseWhenDisconnected ||
          state.preventUnwantedAutoplay !== previous.preventUnwantedAutoplay
        ) {
          applyPlaybackSettings();
        }
      });

      const resume = useSettingsStore.getState().resumeOnLaunch;
      const activeQueueId = await getSetting('activeQueueId');
      if (resume && activeQueueId) {
        await get().restoreQueue(activeQueueId);
      }
    } catch {
      // Playback can initialize later from the UI if the audio session is unavailable.
    } finally {
      set({ ready: true });
    }
  },
  playCollection: async ({
    tracks,
    startIndex = 0,
    name,
    sourceType,
    sourceId = null,
    resumeIfSameSource = true,
    shuffle: shuffleOverride,
  }) => {
    if (tracks.length === 0 || playbackBlockedByVolume()) {
      return;
    }

    const existing = await findQueueBySource(sourceType, sourceId);
    const resumable =
      resumeIfSameSource &&
      existing &&
      existing.trackIds.length === tracks.length &&
      existing.trackIds.every((id, index) => id === tracks[index]?.id)
        ? existing
        : null;

    const nextIndex = resumable ? resumable.currentIndex : startIndex;
    const nextPosition = resumable ? resumable.positionMs : 0;
    const shuffle = shuffleOverride ?? (resumable ? resumable.shuffle : get().shuffle);
    const repeatMode = resumable ? resumable.repeatMode : get().repeatMode;
    const ordered = shuffle ? shuffleArray(tracks, nextIndex) : tracks;
    const playIndex = shuffle ? 0 : nextIndex;

    const saved = await saveQueue({
      id: existing?.id,
      name,
      sourceType,
      sourceId,
      currentIndex: playIndex,
      positionMs: nextPosition,
      shuffle,
      repeatMode,
      trackIds: tracks.map((track) => track.id),
    });

    if (isPlaylistStopped(getPlaylist())) {
      resetPlaylist();
    }
    errorStreak = 0;
    loadPlaylist(ordered, playIndex, repeatMode);
    const engine = getPlaylist();
    if (nextPosition > 0) {
      await engine.seekTo(nextPosition / 1000);
    }
    void beginPlayback();

    const track = ordered[playIndex] ?? null;
    lastCountedTrackId = track?.id ?? null;
    if (track) {
      void markTrackPlayed(track.id);
    }

    set({
      queueId: saved.id,
      queueName: name,
      sourceType,
      sourceId,
      tracks: ordered,
      originalTracks: tracks,
      currentIndex: playIndex,
      isPlaying: true,
      positionMs: nextPosition,
      durationMs: track?.durationMs ?? 0,
      shuffle,
      repeatMode,
    });
    syncLockScreen(track, true);
    await setSetting('activeQueueId', saved.id);
    await useLibraryStore.getState().refresh();
  },
  restoreQueue: async (queueId) => {
    const queue = await getQueue(queueId);
    if (!queue) {
      return;
    }
    const originalTracks = await getTracksByIds(queue.trackIds);
    if (originalTracks.length === 0) {
      return;
    }
    const ordered = queue.shuffle
      ? shuffleArray(originalTracks, queue.currentIndex)
      : originalTracks;
    const index = Math.min(queue.currentIndex, ordered.length - 1);
    loadPlaylist(ordered, index, queue.repeatMode);
    const engine = getPlaylist();
    if (queue.positionMs > 0) {
      await engine.seekTo(queue.positionMs / 1000);
    }
    const track = ordered[index] ?? null;
    set({
      queueId: queue.id,
      queueName: queue.name,
      sourceType: queue.sourceType,
      sourceId: queue.sourceId,
      tracks: ordered,
      originalTracks,
      currentIndex: index,
      isPlaying: false,
      positionMs: queue.positionMs,
      durationMs: track?.durationMs ?? 0,
      shuffle: queue.shuffle,
      repeatMode: queue.repeatMode,
    });
    syncLockScreen(track, false);
  },
  togglePlay: () => {
    let engine = getPlaylist();
    const state = get();
    if (state.tracks.length === 0) {
      return;
    }
    if (engine.playing) {
      void pausePlayback();
      set({ isPlaying: false });
    } else {
      if (playbackBlockedByVolume()) {
        return;
      }
      errorStreak = 0;
      if (isPlaylistStopped(engine)) {
        engine = rebuildPlaylist(state.tracks, state.currentIndex, state.repeatMode, state.positionMs);
      } else if (engine.duration > 0 && engine.currentTime >= engine.duration - 0.5) {
        // The queue has finished; play() alone would do nothing.
        engine.skipTo(engine.currentIndex >= engine.trackCount - 1 ? 0 : engine.currentIndex);
      }
      void beginPlayback();
      set({ isPlaying: true });
    }
    syncLockScreen(currentTrack(get()), engine.playing);
    schedulePersist(get);
  },
  next: () => {
    getPlaylist().next();
  },
  previous: () => {
    const engine = getPlaylist();
    if (engine.currentTime > 3) {
      void engine.seekTo(0);
      return;
    }
    engine.previous();
  },
  seekTo: async (positionMs) => {
    const durationMs = get().durationMs;
    const nextPosition = Math.min(Math.max(positionMs, 0), durationMs > 0 ? durationMs : positionMs);
    set({ positionMs: nextPosition });
    await getPlaylist().seekTo(nextPosition / 1000);
    schedulePersist(get);
  },
  seekBy: async (deltaMs) => {
    await get().seekTo(get().positionMs + deltaMs);
  },
  skipTo: (index) => {
    const state = get();
    if (index < 0 || index >= state.tracks.length) {
      return;
    }
    const engine = getPlaylist();
    const track = state.tracks[index] ?? null;
    engine.skipTo(index);
    set({
      currentIndex: index,
      positionMs: 0,
      durationMs: track?.durationMs ?? 0,
    });
    if (!playbackBlockedByVolume()) {
      void beginPlayback();
      set({ isPlaying: true });
    }
    syncLockScreen(track, true);
    schedulePersist(get);
  },
  toggleShuffle: async () => {
    const state = get();
    const current = currentTrack(state);
    const shuffle = !state.shuffle;
    const tracks = shuffle ? shuffleArray(state.originalTracks, state.originalTracks.findIndex((track) => track.id === current?.id)) : state.originalTracks;
    const index = Math.max(0, tracks.findIndex((track) => track.id === current?.id));
    const wasPlaying = state.isPlaying;
    const position = state.positionMs;
    loadPlaylist(tracks, index, state.repeatMode);
    const engine = getPlaylist();
    if (position > 0) {
      await engine.seekTo(position / 1000);
    }
    if (wasPlaying) {
      engine.play();
    }
    set({ shuffle, tracks, currentIndex: index });
    schedulePersist(get);
  },
  cycleRepeat: () => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const next = order[(order.indexOf(get().repeatMode) + 1) % order.length];
    getPlaylist().loop = repeatToLoop(next);
    set({ repeatMode: next });
    schedulePersist(get);
  },
  playNext: async (track) => {
    const state = get();
    if (state.tracks.length === 0) {
      await get().playCollection({
        tracks: [track],
        name: track.title,
        sourceType: 'custom',
      });
      return;
    }
    const tracks = [...state.tracks];
    const originalTracks = [...state.originalTracks];
    tracks.splice(state.currentIndex + 1, 0, track);
    originalTracks.splice(Math.min(state.currentIndex + 1, originalTracks.length), 0, track);
    getPlaylist().insert({ uri: track.uri, name: track.title }, state.currentIndex + 1);
    set({ tracks, originalTracks });
    schedulePersist(get);
  },
  addToQueue: async (track) => {
    const state = get();
    if (state.tracks.length === 0) {
      await get().playCollection({
        tracks: [track],
        name: track.title,
        sourceType: 'custom',
      });
      return;
    }
    getPlaylist().add({ uri: track.uri, name: track.title });
    set({
      tracks: [...state.tracks, track],
      originalTracks: [...state.originalTracks, track],
    });
    schedulePersist(get);
  },
  removeFromQueue: async (index) => {
    const state = get();
    if (index < 0 || index >= state.tracks.length) {
      return;
    }
    const removed = state.tracks[index];
    const tracks = state.tracks.filter((_, itemIndex) => itemIndex !== index);
    const originalTracks = state.originalTracks.filter((track) => track.id !== removed.id);
    getPlaylist().remove(index);
    const currentIndex = Math.min(state.currentIndex, Math.max(tracks.length - 1, 0));
    set({ tracks, originalTracks, currentIndex });
    schedulePersist(get);
  },
  replaceTrack: (track) => {
    const state = get();
    const swap = (item: Track) => (item.id === track.id ? { ...item, ...track } : item);
    set({
      tracks: state.tracks.map(swap),
      originalTracks: state.originalTracks.map(swap),
    });
    schedulePersist(get);
  },
  setSleepTimer: (minutes) => {
    if (sleepTimer) {
      clearInterval(sleepTimer);
      sleepTimer = null;
    }
    if (!minutes) {
      setNativeSleepAt(null);
      set({ sleepAt: null });
      return;
    }
    const sleepAt = Date.now() + minutes * 60_000;
    set({ sleepAt, sleepSongsLeft: null });
    setNativeSleepAt(sleepAt);
    sleepTimer = setInterval(() => {
      if (Date.now() >= sleepAt) {
        get().syncFromEngine();
      }
    }, 1000);
  },
  setSleepAfterSongs: (count) => {
    if (sleepTimer) {
      clearInterval(sleepTimer);
      sleepTimer = null;
    }
    setNativeSleepAt(null);
    set({ sleepSongsLeft: count && count > 0 ? count : null, sleepAt: null });
  },
  syncFromEngine: () => {
    const engine = getPlaylist();
    const sleepAt = get().sleepAt;
    if (sleepAt != null && Date.now() >= sleepAt) {
      if (sleepTimer) {
        clearInterval(sleepTimer);
        sleepTimer = null;
      }
      set({ sleepAt: null, sleepSongsLeft: null });
      setNativeSleepAt(null);
      if (engine.playing) {
        void pausePlayback();
      }
    }
    const state = get();
    const track = state.tracks[engine.currentIndex] ?? currentTrack(state);
    set({
      currentIndex: engine.trackCount > 0 ? engine.currentIndex : state.currentIndex,
      isPlaying: engine.playing,
      positionMs: Math.round(engine.currentTime * 1000),
      durationMs: Math.round((engine.duration || (track?.durationMs ?? 0) / 1000) * 1000),
    });
  },
}));
