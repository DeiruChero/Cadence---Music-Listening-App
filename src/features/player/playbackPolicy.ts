import { DeviceEventEmitter, Platform, ToastAndroid } from 'react-native';

import MusicLibrary from '../../../modules/music-library';
import type { HeadsetPressAction } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';

import { fadeEngineVolume, getPlaylist, setEngineVolume } from './audioEngine';

type Environment = {
  volume: number;
  muted: boolean;
  inCall: boolean;
};

let monitor: ReturnType<typeof setInterval> | null = null;
let pausedForMute = false;
let pausedByDisconnect = false;
let wasInCall = false;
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
    if (settings.pauseWhenDisconnected && handlers.isPlaying()) {
      pausedByDisconnect = true;
      handlers.pause();
    }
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
    if (settings.preventUnwantedAutoplay && blockAutoplayUntil > Date.now() && !handlers.isPlaying()) {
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
    for (let step = 0; step < 8; step += 1) {
      const headsetAction = MusicLibrary?.consumeHeadsetAction?.() ?? '';
      if (!headsetAction) {
        break;
      }
      handleHeadsetAction(headsetAction, handlers);
    }
  };
  DeviceEventEmitter.addListener('CadenceHeadsetAction', drainHeadsetActions);
  monitor = setInterval(() => {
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
        if (disconnected && settings.pauseWhenDisconnected && handlers.isPlaying()) {
          pausedByDisconnect = true;
          handlers.pause();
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
  }, 400);
}
