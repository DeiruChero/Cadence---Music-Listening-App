import { router } from 'expo-router';
import { AppState, DeviceEventEmitter } from 'react-native';

import MusicLibrary from '../../../modules/music-library';
import { translatePhrase } from '@/core/i18n';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';

let started = false;
let pausedAt = 0;
let showing = false;

function publishState() {
  const settings = useSettingsStore.getState();
  const player = usePlayerStore.getState();
  if (player.isPlaying) {
    pausedAt = 0;
  } else if (pausedAt === 0 && player.tracks.length > 0) {
    pausedAt = Date.now();
  }
  MusicLibrary?.updateLockScreenState?.(
    JSON.stringify({
      enabled: settings.lockScreenEnabled,
      hideIfPaused: settings.lockScreenHideIfPaused,
      hideIfUnlocked: settings.lockScreenHideIfUnlocked,
      playing: player.isPlaying,
      pausedAt,
      hasTrack: player.tracks.length > 0,
      title: translatePhrase(settings.language, 'Cadence Lock-Screen'),
      launchText: translatePhrase(settings.language, 'Music controls above the lock screen'),
      serviceText: translatePhrase(settings.language, 'Music controls can appear above the lock screen.'),
    }),
  );
}

export function leaveLockScreenUi() {
  showing = false;
  MusicLibrary?.leaveLockScreen?.() ?? MusicLibrary?.setLockScreenWindow?.(false, false);
  try {
    router.dismissTo('/');
  } catch {
    router.replace('/');
  }
}

function deviceIsLocked() {
  return MusicLibrary?.isKeyguardLocked?.() ?? true;
}

function leaveIfUnlocked() {
  if (!useSettingsStore.getState().lockScreenHideIfUnlocked) {
    return;
  }
  if (deviceIsLocked()) {
    return;
  }
  if (!showing) {
    return;
  }
  leaveLockScreenUi();
}

function openLockScreen() {
  if (!MusicLibrary?.consumeLockScreenLaunch?.()) {
    return;
  }
  if (showing || !useSettingsStore.getState().lockScreenEnabled) {
    return;
  }
  if (useSettingsStore.getState().lockScreenHideIfUnlocked && !deviceIsLocked()) {
    return;
  }
  showing = true;
  MusicLibrary.setLockScreenWindow?.(useSettingsStore.getState().lockScreenKeepAwake, true);
  router.push('/cadence-lock');
}

export function setLockScreenShowing(value: boolean) {
  showing = value;
}

export function isLockScreenShowing() {
  return showing;
}

export function startLockScreenSync() {
  if (started) {
    return;
  }
  started = true;
  MusicLibrary?.setLockScreenWindow?.(false, false);
  publishState();
  useSettingsStore.subscribe(() => publishState());
  usePlayerStore.subscribe(() => publishState());
  DeviceEventEmitter.addListener('CadenceLockScreenLaunch', () => openLockScreen());
  DeviceEventEmitter.addListener('CadenceDeviceUnlocked', () => leaveIfUnlocked());
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      leaveIfUnlocked();
      openLockScreen();
    }
  });
  setInterval(() => {
    publishState();
    leaveIfUnlocked();
    openLockScreen();
  }, 400);
}
