import { create } from 'zustand';

import { DEFAULT_TAB_ORDER, TAB_ORDER_REVISION, normalizeTabOrder, swapNowPlayingAndQueues } from '@/core/tabs';
import { getSetting, setSetting } from '@/core/db/libraryRepo';
import type {
  AccentColorId,
  AlbumArtTapAction,
  AppSettings,
  HeadsetPressAction,
  LanguageId,
  LockScreenBackground,
  TabId,
  TabPosition,
  ThemePreference,
  WidgetControls,
  WidgetThemePreference,
} from '@/core/types';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'amoled',
  accentColor: 'golden',
  language: 'en',
  tabPosition: 'bottom',
  tabOrder: DEFAULT_TAB_ORDER,
  tabOrderRevision: TAB_ORDER_REVISION,
  minDurationMs: 15000,
  resumeOnLaunch: true,
  folderView: 'hierarchical',
  pauseDuringCalls: true,
  resumeAfterCall: true,
  audioFocusLevel: 3,
  gaplessPlayback: true,
  fadeInMs: 0,
  fadeOutMs: 0,
  blockPlaybackAtZeroVolume: false,
  pauseWhenMuted: true,
  resumeWhenUnmuted: true,
  albumArtTap: 'nothing',
  pauseWhenDisconnected: true,
  resumeOnlyIfPausedByDisconnect: false,
  resumeOnBluetoothConnect: false,
  resumeOnWiredConnect: false,
  preventUnwantedAutoplay: false,
  headsetDoublePress: 'next',
  headsetTriplePress: 'previous',
  widgetTheme: 'system',
  widgetTransparency: 10,
  widgetSimple: { albumArt: true, addToPlaylists: false, favorite: false, seekButtons: false },
  widgetAdvanced: { albumArt: true, addToPlaylists: true, favorite: true, seekButtons: false },
  widgetQueue: { albumArt: true, addToPlaylists: true, favorite: true, seekButtons: false },
  lockScreenEnabled: false,
  lockScreenBackground: 'album',
  lockScreenWallpaperUri: null,
  lockScreenSwipeTracks: false,
  lockScreenShowQueueLyrics: true,
  lockScreenSeekButtons: true,
  lockScreenPlaylistInsteadOfClose: true,
  lockScreenHideIfPaused: true,
  lockScreenHideIfUnlocked: true,
  lockScreenKeepAwake: false,
  lockScreenLyricsKeepAwake: true,
};

type SettingsState = AppSettings & {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setAccentColor: (accentColor: AccentColorId) => Promise<void>;
  setLanguage: (language: LanguageId) => Promise<void>;
  setTabPosition: (tabPosition: TabPosition) => Promise<void>;
  setTabOrder: (tabOrder: TabId[]) => Promise<void>;
  setFolderView: (folderView: AppSettings['folderView']) => Promise<void>;
  setResumeOnLaunch: (resumeOnLaunch: boolean) => Promise<void>;
  setPauseDuringCalls: (pauseDuringCalls: boolean) => Promise<void>;
  setResumeAfterCall: (resumeAfterCall: boolean) => Promise<void>;
  setAudioFocusLevel: (audioFocusLevel: number) => Promise<void>;
  setGaplessPlayback: (gaplessPlayback: boolean) => Promise<void>;
  setFadeInMs: (fadeInMs: number) => Promise<void>;
  setFadeOutMs: (fadeOutMs: number) => Promise<void>;
  setBlockPlaybackAtZeroVolume: (blockPlaybackAtZeroVolume: boolean) => Promise<void>;
  setPauseWhenMuted: (pauseWhenMuted: boolean) => Promise<void>;
  setResumeWhenUnmuted: (resumeWhenUnmuted: boolean) => Promise<void>;
  setAlbumArtTap: (albumArtTap: AlbumArtTapAction) => Promise<void>;
  setPauseWhenDisconnected: (value: boolean) => Promise<void>;
  setResumeOnlyIfPausedByDisconnect: (value: boolean) => Promise<void>;
  setResumeOnBluetoothConnect: (value: boolean) => Promise<void>;
  setResumeOnWiredConnect: (value: boolean) => Promise<void>;
  setPreventUnwantedAutoplay: (value: boolean) => Promise<void>;
  setHeadsetDoublePress: (value: HeadsetPressAction) => Promise<void>;
  setHeadsetTriplePress: (value: HeadsetPressAction) => Promise<void>;
  setWidgetTheme: (value: WidgetThemePreference) => Promise<void>;
  setWidgetTransparency: (value: number) => Promise<void>;
  setWidgetControls: (kind: 'widgetSimple' | 'widgetAdvanced' | 'widgetQueue', value: WidgetControls) => Promise<void>;
  setLockScreen: (patch: Partial<Pick<AppSettings,
    | 'lockScreenEnabled'
    | 'lockScreenBackground'
    | 'lockScreenWallpaperUri'
    | 'lockScreenSwipeTracks'
    | 'lockScreenShowQueueLyrics'
    | 'lockScreenSeekButtons'
    | 'lockScreenPlaylistInsteadOfClose'
    | 'lockScreenHideIfPaused'
    | 'lockScreenHideIfUnlocked'
    | 'lockScreenKeepAwake'
    | 'lockScreenLyricsKeepAwake'
  >>) => Promise<void>;
};

async function persist(settings: AppSettings) {
  await setSetting('app', JSON.stringify(settings));
}

function clampLevel(value: number | undefined): number {
  if (!value || Number.isNaN(value)) {
    return 3;
  }
  return Math.min(5, Math.max(1, Math.round(value)));
}

function mergeSettings(parsed: Partial<AppSettings> | null): AppSettings {
  const savedOrder = normalizeTabOrder(parsed?.tabOrder);
  const queuesFirst = savedOrder.indexOf('queues') < savedOrder.indexOf('nowPlaying');
  const needsSwap = (parsed?.tabOrderRevision ?? 0) < TAB_ORDER_REVISION && queuesFirst;
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    tabOrder: needsSwap ? swapNowPlayingAndQueues(savedOrder) : savedOrder,
    tabOrderRevision: TAB_ORDER_REVISION,
    audioFocusLevel: clampLevel(parsed?.audioFocusLevel),
    fadeInMs: Math.max(0, parsed?.fadeInMs ?? 0),
    fadeOutMs: Math.max(0, parsed?.fadeOutMs ?? 0),
    albumArtTap: parsed?.albumArtTap ?? 'nothing',
    pauseWhenDisconnected: parsed?.pauseWhenDisconnected ?? true,
    resumeOnlyIfPausedByDisconnect: parsed?.resumeOnlyIfPausedByDisconnect ?? false,
    resumeOnBluetoothConnect: parsed?.resumeOnBluetoothConnect ?? false,
    resumeOnWiredConnect: parsed?.resumeOnWiredConnect ?? false,
    preventUnwantedAutoplay: parsed?.preventUnwantedAutoplay ?? false,
    headsetDoublePress: pressAction(parsed?.headsetDoublePress, 'next'),
    headsetTriplePress: pressAction(parsed?.headsetTriplePress, 'previous'),
    widgetTheme: widgetTheme(parsed?.widgetTheme),
    widgetTransparency: clampTransparency(parsed?.widgetTransparency),
    widgetSimple: widgetControls(parsed?.widgetSimple, DEFAULT_SETTINGS.widgetSimple),
    widgetAdvanced: widgetControls(parsed?.widgetAdvanced, DEFAULT_SETTINGS.widgetAdvanced),
    widgetQueue: widgetControls(parsed?.widgetQueue, DEFAULT_SETTINGS.widgetQueue),
    lockScreenEnabled: parsed?.lockScreenEnabled ?? false,
    lockScreenBackground: lockScreenBackground(parsed?.lockScreenBackground),
    lockScreenWallpaperUri: parsed?.lockScreenWallpaperUri ?? null,
    lockScreenSwipeTracks: parsed?.lockScreenSwipeTracks ?? false,
    lockScreenShowQueueLyrics: parsed?.lockScreenShowQueueLyrics ?? true,
    lockScreenSeekButtons: parsed?.lockScreenSeekButtons ?? true,
    lockScreenPlaylistInsteadOfClose: parsed?.lockScreenPlaylistInsteadOfClose ?? true,
    lockScreenHideIfPaused: parsed?.lockScreenHideIfPaused ?? true,
    lockScreenHideIfUnlocked: parsed?.lockScreenHideIfUnlocked ?? true,
    lockScreenKeepAwake: parsed?.lockScreenKeepAwake ?? false,
    lockScreenLyricsKeepAwake: parsed?.lockScreenLyricsKeepAwake ?? true,
  };
}

function lockScreenBackground(value: LockScreenBackground | undefined): LockScreenBackground {
  return value === 'album' || value === 'amoled' || value === 'wallpaper' ? value : 'album';
}

function pressAction(value: HeadsetPressAction | undefined, fallback: HeadsetPressAction): HeadsetPressAction {
  return value === 'nothing' || value === 'next' || value === 'previous' ? value : fallback;
}

function widgetTheme(value: WidgetThemePreference | undefined): WidgetThemePreference {
  return value === 'light' || value === 'dark' || value === 'system' || value === 'album' ? value : 'system';
}

function clampTransparency(value: number | undefined): number {
  if (value == null || Number.isNaN(value)) {
    return 10;
  }
  return Math.min(100, Math.max(0, Math.round(value)));
}

function widgetControls(value: Partial<WidgetControls> | undefined, fallback: WidgetControls): WidgetControls {
  return {
    albumArt: value?.albumArt ?? fallback.albumArt,
    addToPlaylists: value?.addToPlaylists ?? fallback.addToPlaylists,
    favorite: value?.favorite ?? fallback.favorite,
    seekButtons: value?.seekButtons ?? fallback.seekButtons,
  };
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,
  hydrate: async () => {
    try {
      const raw = await getSetting('app');
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<AppSettings>;
          const merged = mergeSettings(parsed);
          set({ ...merged, hydrated: true });
          if ((parsed.tabOrderRevision ?? 0) < TAB_ORDER_REVISION) {
            await persist(merged);
          }
          return;
        } catch {
          // Keep defaults if stored settings are invalid.
        }
      }
    } catch {
      // Keep defaults if settings storage is unavailable.
    }
    set({ hydrated: true });
  },
  setTheme: async (theme) => {
    const next = { ...pickSettings(get()), theme };
    set({ theme });
    await persist(next);
  },
  setAccentColor: async (accentColor) => {
    const next = { ...pickSettings(get()), accentColor };
    set({ accentColor });
    await persist(next);
  },
  setLanguage: async (language) => {
    const next = { ...pickSettings(get()), language };
    set({ language });
    await persist(next);
  },
  setTabPosition: async (tabPosition) => {
    const next = { ...pickSettings(get()), tabPosition };
    set({ tabPosition });
    await persist(next);
  },
  setTabOrder: async (tabOrder) => {
    const nextOrder = normalizeTabOrder(tabOrder);
    const next = { ...pickSettings(get()), tabOrder: nextOrder };
    set({ tabOrder: nextOrder });
    await persist(next);
  },
  setFolderView: async (folderView) => {
    const next = { ...pickSettings(get()), folderView };
    set({ folderView });
    await persist(next);
  },
  setResumeOnLaunch: async (resumeOnLaunch) => {
    const next = { ...pickSettings(get()), resumeOnLaunch };
    set({ resumeOnLaunch });
    await persist(next);
  },
  setPauseDuringCalls: async (pauseDuringCalls) => {
    await savePatch(get, set, { pauseDuringCalls });
  },
  setResumeAfterCall: async (resumeAfterCall) => {
    const next = { ...pickSettings(get()), resumeAfterCall };
    set({ resumeAfterCall });
    await persist(next);
  },
  setAudioFocusLevel: async (audioFocusLevel) => {
    const level = clampLevel(audioFocusLevel);
    const next = { ...pickSettings(get()), audioFocusLevel: level };
    set({ audioFocusLevel: level });
    await persist(next);
  },
  setGaplessPlayback: async (gaplessPlayback) => {
    const next = { ...pickSettings(get()), gaplessPlayback };
    set({ gaplessPlayback });
    await persist(next);
  },
  setFadeInMs: async (fadeInMs) => {
    const next = { ...pickSettings(get()), fadeInMs };
    set({ fadeInMs });
    await persist(next);
  },
  setFadeOutMs: async (fadeOutMs) => {
    const next = { ...pickSettings(get()), fadeOutMs };
    set({ fadeOutMs });
    await persist(next);
  },
  setBlockPlaybackAtZeroVolume: async (blockPlaybackAtZeroVolume) => {
    const next = { ...pickSettings(get()), blockPlaybackAtZeroVolume };
    set({ blockPlaybackAtZeroVolume });
    await persist(next);
  },
  setPauseWhenMuted: async (pauseWhenMuted) => {
    const next = { ...pickSettings(get()), pauseWhenMuted };
    set({ pauseWhenMuted });
    await persist(next);
  },
  setResumeWhenUnmuted: async (resumeWhenUnmuted) => {
    const next = { ...pickSettings(get()), resumeWhenUnmuted };
    set({ resumeWhenUnmuted });
    await persist(next);
  },
  setAlbumArtTap: async (albumArtTap) => {
    const next = { ...pickSettings(get()), albumArtTap };
    set({ albumArtTap });
    await persist(next);
  },
  setPauseWhenDisconnected: async (pauseWhenDisconnected) => {
    await savePatch(get, set, { pauseWhenDisconnected });
  },
  setResumeOnlyIfPausedByDisconnect: async (resumeOnlyIfPausedByDisconnect) => {
    await savePatch(get, set, { resumeOnlyIfPausedByDisconnect });
  },
  setResumeOnBluetoothConnect: async (resumeOnBluetoothConnect) => {
    await savePatch(get, set, { resumeOnBluetoothConnect });
  },
  setResumeOnWiredConnect: async (resumeOnWiredConnect) => {
    await savePatch(get, set, { resumeOnWiredConnect });
  },
  setPreventUnwantedAutoplay: async (preventUnwantedAutoplay) => {
    await savePatch(get, set, { preventUnwantedAutoplay });
  },
  setHeadsetDoublePress: async (headsetDoublePress) => {
    await savePatch(get, set, { headsetDoublePress });
  },
  setHeadsetTriplePress: async (headsetTriplePress) => {
    await savePatch(get, set, { headsetTriplePress });
  },
  setWidgetTheme: async (widgetTheme) => {
    await savePatch(get, set, { widgetTheme });
  },
  setWidgetTransparency: async (widgetTransparency) => {
    await savePatch(get, set, { widgetTransparency: clampTransparency(widgetTransparency) });
  },
  setWidgetControls: async (kind, value) => {
    await savePatch(get, set, { [kind]: value });
  },
  setLockScreen: async (patch) => {
    await savePatch(get, set, patch);
  },
}));

async function savePatch(
  get: () => SettingsState,
  set: (partial: Partial<SettingsState>) => void,
  patch: Partial<AppSettings>,
) {
  const next = { ...pickSettings(get()), ...patch };
  set(patch);
  await persist(next);
}

function pickSettings(state: SettingsState): AppSettings {
  return {
    theme: state.theme,
    accentColor: state.accentColor,
    language: state.language,
    tabPosition: state.tabPosition,
    tabOrder: state.tabOrder,
    tabOrderRevision: state.tabOrderRevision,
    minDurationMs: state.minDurationMs,
    resumeOnLaunch: state.resumeOnLaunch,
    folderView: state.folderView,
    pauseDuringCalls: state.pauseDuringCalls,
    resumeAfterCall: state.resumeAfterCall,
    audioFocusLevel: state.audioFocusLevel,
    gaplessPlayback: state.gaplessPlayback,
    fadeInMs: state.fadeInMs,
    fadeOutMs: state.fadeOutMs,
    blockPlaybackAtZeroVolume: state.blockPlaybackAtZeroVolume,
    pauseWhenMuted: state.pauseWhenMuted,
    resumeWhenUnmuted: state.resumeWhenUnmuted,
    albumArtTap: state.albumArtTap ?? 'nothing',
    pauseWhenDisconnected: state.pauseWhenDisconnected,
    resumeOnlyIfPausedByDisconnect: state.resumeOnlyIfPausedByDisconnect,
    resumeOnBluetoothConnect: state.resumeOnBluetoothConnect,
    resumeOnWiredConnect: state.resumeOnWiredConnect,
    preventUnwantedAutoplay: state.preventUnwantedAutoplay,
    headsetDoublePress: state.headsetDoublePress,
    headsetTriplePress: state.headsetTriplePress,
    widgetTheme: state.widgetTheme,
    widgetTransparency: state.widgetTransparency,
    widgetSimple: state.widgetSimple,
    widgetAdvanced: state.widgetAdvanced,
    widgetQueue: state.widgetQueue,
    lockScreenEnabled: state.lockScreenEnabled,
    lockScreenBackground: state.lockScreenBackground,
    lockScreenWallpaperUri: state.lockScreenWallpaperUri,
    lockScreenSwipeTracks: state.lockScreenSwipeTracks,
    lockScreenShowQueueLyrics: state.lockScreenShowQueueLyrics,
    lockScreenSeekButtons: state.lockScreenSeekButtons,
    lockScreenPlaylistInsteadOfClose: state.lockScreenPlaylistInsteadOfClose,
    lockScreenHideIfPaused: state.lockScreenHideIfPaused,
    lockScreenHideIfUnlocked: state.lockScreenHideIfUnlocked,
    lockScreenKeepAwake: state.lockScreenKeepAwake,
    lockScreenLyricsKeepAwake: state.lockScreenLyricsKeepAwake,
  };
}
