import { create } from 'zustand';

import { DEFAULT_TAB_ORDER, TAB_ORDER_REVISION, normalizeTabOrder, swapNowPlayingAndQueues } from '@/core/tabs';
import { getSetting, setSetting } from '@/core/db/libraryRepo';
import type {
  AccentColorId,
  AlbumArtTapAction,
  AppSettings,
  LanguageId,
  TabId,
  TabPosition,
  ThemePreference,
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
  resumeAfterCall: true,
  audioFocusLevel: 3,
  gaplessPlayback: true,
  fadeInMs: 0,
  fadeOutMs: 0,
  blockPlaybackAtZeroVolume: false,
  pauseWhenMuted: true,
  resumeWhenUnmuted: true,
  albumArtTap: 'nothing',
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
  setResumeAfterCall: (resumeAfterCall: boolean) => Promise<void>;
  setAudioFocusLevel: (audioFocusLevel: number) => Promise<void>;
  setGaplessPlayback: (gaplessPlayback: boolean) => Promise<void>;
  setFadeInMs: (fadeInMs: number) => Promise<void>;
  setFadeOutMs: (fadeOutMs: number) => Promise<void>;
  setBlockPlaybackAtZeroVolume: (blockPlaybackAtZeroVolume: boolean) => Promise<void>;
  setPauseWhenMuted: (pauseWhenMuted: boolean) => Promise<void>;
  setResumeWhenUnmuted: (resumeWhenUnmuted: boolean) => Promise<void>;
  setAlbumArtTap: (albumArtTap: AlbumArtTapAction) => Promise<void>;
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
}));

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
    resumeAfterCall: state.resumeAfterCall,
    audioFocusLevel: state.audioFocusLevel,
    gaplessPlayback: state.gaplessPlayback,
    fadeInMs: state.fadeInMs,
    fadeOutMs: state.fadeOutMs,
    blockPlaybackAtZeroVolume: state.blockPlaybackAtZeroVolume,
    pauseWhenMuted: state.pauseWhenMuted,
    resumeWhenUnmuted: state.resumeWhenUnmuted,
    albumArtTap: state.albumArtTap ?? 'nothing',
  };
}
