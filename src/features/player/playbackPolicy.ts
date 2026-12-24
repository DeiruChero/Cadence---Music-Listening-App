import { Platform, ToastAndroid } from 'react-native';

import MusicLibrary from '../../../modules/music-library';
import { useSettingsStore } from '@/features/settings/settingsStore';

import { fadeEngineVolume, getPlaylist, setEngineVolume } from './audioEngine';

type Environment = {
  volume: number;
  muted: boolean;
  inCall: boolean;
};

let monitor: ReturnType<typeof setInterval> | null = null;
let pausedForMute = false;
let wasInCall = false;
let fading = false;

function readEnvironment(): Environment | null {
  try {
    const env = MusicLibrary?.getPlaybackEnvironment?.();
    if (!env) {
      return null;
    }
    return { volume: env.volume, muted: env.muted, inCall: env.inCall };
  } catch {
    return null;
  }
}

function targetVolume(env: Environment | null): number {
  if (!env?.inCall) {
    return 1;
  }
  return useSettingsStore.getState().audioFocusLevel / 5;
}

export function playbackBlockedByVolume(): boolean {
  const settings = useSettingsStore.getState();
  const env = readEnvironment();
  if (!settings.blockPlaybackAtZeroVolume || !env) {
    return false;
  }
  if (env.volume > 0 && !env.muted) {
    return false;
  }
  if (Platform.OS === 'android') {
    ToastAndroid.show('Playback is blocked while the volume is 0', ToastAndroid.SHORT);
  }
  return true;
}

export async function beginPlayback(): Promise<boolean> {
  if (playbackBlockedByVolume()) {
    return false;
  }
  const env = readEnvironment();
  const fadeInMs = useSettingsStore.getState().fadeInMs;
  const volume = targetVolume(env);
  if (fadeInMs > 0) {
    setEngineVolume(0);
    getPlaylist().play();
    fading = true;
    await fadeEngineVolume(0, volume, fadeInMs);
    fading = false;
  } else {
    setEngineVolume(volume);
    getPlaylist().play();
  }
  pausedForMute = false;
  return true;
}

export async function pausePlayback(): Promise<void> {
  const engine = getPlaylist();
  const fadeOutMs = useSettingsStore.getState().fadeOutMs;
  if (fadeOutMs > 0 && engine.playing) {
    fading = true;
    await fadeEngineVolume(engine.volume, 0, fadeOutMs);
    fading = false;
  }
  engine.pause();
  setEngineVolume(targetVolume(readEnvironment()));
}

export function startPlaybackMonitor(handlers: {
  isPlaying: () => boolean;
  pause: () => void;
  resume: () => void;
}): void {
  if (monitor) {
    return;
  }
  monitor = setInterval(() => {
    const settings = useSettingsStore.getState();
    const env = readEnvironment();
    if (!env) {
      return;
    }

    if (!fading) {
      setEngineVolume(targetVolume(env));
    }

    const silent = env.muted || env.volume === 0;
    if (settings.pauseWhenMuted && silent && handlers.isPlaying()) {
      pausedForMute = true;
      handlers.pause();
    } else if (settings.resumeWhenUnmuted && pausedForMute && !silent) {
      pausedForMute = false;
      handlers.resume();
    }

    if (wasInCall && !env.inCall) {
      if (settings.resumeAfterCall) {
        if (!handlers.isPlaying() && !silent) {
          handlers.resume();
        }
      } else if (handlers.isPlaying()) {
        handlers.pause();
      }
    }
    wasInCall = env.inCall;
  }, 400);
}
