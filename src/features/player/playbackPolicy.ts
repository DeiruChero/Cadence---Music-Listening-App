import { AppState, DeviceEventEmitter, Platform, ToastAndroid } from 'react-native';

import MusicLibrary from '../../../modules/music-library';
import { translatePhrase } from '@/core/i18n';
import type { HeadsetPressAction } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';

import {
  fadeEngineVolume,
  fadePauseEngine,
  getPlaylist,
  hasNativePlayback,
  nativeAutoplayBlocked,
  onPlaylistCreated,
  setEngineVolume,
} from './audioEngine';

type Environment = {
  volume: number;
  muted: boolean;
  inCall: boolean;
};

let monitor: ReturnType<typeof setInterval> | null = null;
let pausedForMute = false;
let pausedByDisconnect = false;
let wasInCall = false;
let playingBeforeCall = false;
let lastPlayingAt = 0;
let resumeRetryUntil = 0;
let fading = false;
let lastBluetooth = false;
let lastWired = false;
let outputsReady = false;
let blockAutoplayUntil = 0;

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
  const settings = useSettingsStore.getState();
  if (!env?.inCall || settings.pauseDuringCalls) {
    return 1;
  }
  return settings.audioFocusLevel / 5;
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
    ToastAndroid.show(
      translatePhrase(useSettingsStore.getState().language, 'Playback is blocked while the volume is 0'),
      ToastAndroid.SHORT,
    );
  }
  return true;
}

export async function beginPlayback(): Promise<boolean> {
  if (playbackBlockedByVolume()) {
    return false;
  }
  const env = readEnvironment();
  blockAutoplayUntil = 0;
  if (hasNativePlayback()) {
    setEngineVolume(targetVolume(env));
    getPlaylist().play();
    pausedForMute = false;
    return true;
  }
  // Fallback fade steps rely on JS timers, which stop while the app is in the background.
  const fadeInMs = AppState.currentState === 'active' ? useSettingsStore.getState().fadeInMs : 0;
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
  lastPlayingAt = 0;
  resumeRetryUntil = 0;
  const engine = getPlaylist();
  if (fadePauseEngine(engine)) {
    return;
  }
  const fadeOutMs = AppState.currentState === 'active' ? useSettingsStore.getState().fadeOutMs : 0;
  if (fadeOutMs > 0 && engine.playing) {
    fading = true;
    await fadeEngineVolume(engine.volume, 0, fadeOutMs);
    fading = false;
  }
  engine.pause();
  setEngineVolume(targetVolume(readEnvironment()));
}

type OutputState = {
  bluetooth: boolean;
  wired: boolean;
};

function readOutputs(): OutputState | null {
  try {
    const raw = MusicLibrary?.getAudioOutputs?.();
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { outputs?: { id: string; connected: boolean }[] };
    const connected = new Set((parsed.outputs ?? []).filter((item) => item.connected).map((item) => item.id));
    return {
      bluetooth: connected.has('bluetooth'),
      wired: connected.has('headset') || connected.has('usb'),
    };
  } catch {
    return null;
  }
}

function runPressAction(action: HeadsetPressAction, handlers: { next: () => void; previous: () => void }) {
  if (action === 'next') {
    handlers.next();
  } else if (action === 'previous') {
    handlers.previous();
  }
}

// ExoPlayer may already have paused by the time the disconnect event reaches JS.
function pauseForDisconnect(handlers: { isPlaying: () => boolean }) {
  const wasPlaying = handlers.isPlaying() || Date.now() - lastPlayingAt < 2000;
  if (!useSettingsStore.getState().pauseWhenDisconnected || !wasPlaying) {
    return;
  }
  pausedByDisconnect = true;
  lastPlayingAt = 0;
  resumeRetryUntil = 0;
  getPlaylist().pause();
}

function autoplayBlocked(): boolean {
  return blockAutoplayUntil > Date.now() || nativeAutoplayBlocked();
}

function handleHeadsetAction(
  headsetAction: string,
  handlers: {
    isPlaying: () => boolean;
    pause: () => void;
    resume: () => void;
    next: () => void;
    previous: () => void;
    seekBy: (deltaMs: number) => void;
  },
) {
  const settings = useSettingsStore.getState();
  if (headsetAction === 'noisy' || headsetAction === 'btOff' || headsetAction === 'wiredOff') {
    pauseForDisconnect(handlers);
    return;
  }
  if (headsetAction === 'btOn' || headsetAction === 'wiredOn') {
    const resumeEnabled = headsetAction === 'btOn' ? settings.resumeOnBluetoothConnect : settings.resumeOnWiredConnect;
    if (shouldResume(resumeEnabled, settings.resumeOnlyIfPausedByDisconnect) && !handlers.isPlaying()) {
      pausedByDisconnect = false;
      handlers.resume();
    } else if (settings.preventUnwantedAutoplay && !handlers.isPlaying()) {
      blockAutoplayUntil = Date.now() + 2000;
    }
    return;
  }
  if (headsetAction === 'playPause') {
    if (settings.preventUnwantedAutoplay && autoplayBlocked() && !handlers.isPlaying()) {
      return;
    }
    if (handlers.isPlaying()) {
      handlers.pause();
    } else {
      handlers.resume();
    }
    return;
  }
  if (headsetAction === 'double') {
    runPressAction(settings.headsetDoublePress, handlers);
  } else if (headsetAction === 'triple') {
    runPressAction(settings.headsetTriplePress, handlers);
  } else if (headsetAction === 'next') {
    handlers.next();
  } else if (headsetAction === 'previous') {
    handlers.previous();
  } else if (headsetAction === 'fastForward') {
    handlers.seekBy(10000);
  } else if (headsetAction === 'rewind') {
    handlers.seekBy(-10000);
  }
}

function shouldResume(enabled: boolean, onlyIfDisconnectedPause: boolean): boolean {
  if (!enabled) {
    return false;
  }
  return !onlyIfDisconnectedPause || pausedByDisconnect;
}

export function startPlaybackMonitor(handlers: {
  isPlaying: () => boolean;
  pause: () => void;
  resume: () => void;
  next: () => void;
  previous: () => void;
  seekBy: (deltaMs: number) => void;
}): void {
  if (monitor) {
    return;
  }
  try {
    MusicLibrary?.startHeadsetMonitor?.();
  } catch {
    // Headset monitoring is available after the native build includes it.
  }
  const drainHeadsetActions = () => {
    for (let step = 0; step < 12; step += 1) {
      const headsetAction = MusicLibrary?.consumeHeadsetAction?.() ?? '';
      if (!headsetAction) {
        break;
      }
      if (headsetAction !== 'environment') {
        handleHeadsetAction(headsetAction, handlers);
      }
    }
  };
  const checkEnvironment = () => {
    drainHeadsetActions();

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
    } else if (settings.resumeWhenUnmuted && pausedForMute && !silent && !(env.inCall && settings.pauseDuringCalls)) {
      pausedForMute = false;
      handlers.resume();
    }

    if (env.inCall && !wasInCall) {
      // Android may already have stopped playback a moment before reporting the call.
      playingBeforeCall = handlers.isPlaying() || Date.now() - lastPlayingAt < 3000;
      if (settings.pauseDuringCalls && handlers.isPlaying()) {
        const engine = getPlaylist();
        engine.pause();
        lastPlayingAt = 0;
        setEngineVolume(targetVolume(env));
      }
    } else if (wasInCall && !env.inCall) {
      if (settings.resumeAfterCall) {
        if (playingBeforeCall && !handlers.isPlaying() && !silent) {
          handlers.resume();
          resumeRetryUntil = Date.now() + 2500;
        }
      } else if (handlers.isPlaying()) {
        handlers.pause();
      }
      playingBeforeCall = false;
    } else if (resumeRetryUntil > 0 && !env.inCall) {
      if (handlers.isPlaying() || Date.now() > resumeRetryUntil) {
        resumeRetryUntil = 0;
      } else if (settings.resumeAfterCall && !silent && resumeRetryUntil - Date.now() < 1500) {
        resumeRetryUntil = 0;
        handlers.resume();
      }
    }
    wasInCall = env.inCall;
    if (!env.inCall && handlers.isPlaying()) {
      lastPlayingAt = Date.now();
    }

    const outputs = readOutputs();
    if (outputs) {
      const settings = useSettingsStore.getState();
      if (!outputsReady) {
        lastBluetooth = outputs.bluetooth;
        lastWired = outputs.wired;
        outputsReady = true;
      } else {
        const bluetoothConnected = outputs.bluetooth && !lastBluetooth;
        const wiredConnected = outputs.wired && !lastWired;
        const disconnected =
          (lastBluetooth && !outputs.bluetooth) || (lastWired && !outputs.wired);
        if (disconnected) {
          pauseForDisconnect(handlers);
        }
        if (bluetoothConnected || wiredConnected) {
          const resumeEnabled = bluetoothConnected
            ? settings.resumeOnBluetoothConnect
            : settings.resumeOnWiredConnect;
          if (shouldResume(resumeEnabled, settings.resumeOnlyIfPausedByDisconnect) && !handlers.isPlaying()) {
            pausedByDisconnect = false;
            handlers.resume();
          } else if (settings.preventUnwantedAutoplay && !handlers.isPlaying()) {
            blockAutoplayUntil = Date.now() + 2000;
          }
        }
        lastBluetooth = outputs.bluetooth;
        lastWired = outputs.wired;
      }
      if (blockAutoplayUntil > Date.now() && handlers.isPlaying() && !pausedByDisconnect) {
        handlers.pause();
      } else if (blockAutoplayUntil <= Date.now()) {
        blockAutoplayUntil = 0;
      }
    }
  };
  DeviceEventEmitter.addListener('CadenceHeadsetAction', checkEnvironment);
  onPlaylistCreated((engine) => {
    engine.addListener('playlistStatusUpdate', (status) => {
      if (status.playing && !wasInCall) {
        lastPlayingAt = Date.now();
      }
    });
  });
  monitor = setInterval(checkEnvironment, 400);
}
