import { create } from 'zustand';

import { DEFAULT_TAB_ORDER, normalizeTabOrder } from '@/core/tabs';
import { getSetting, setSetting } from '@/core/db/libraryRepo';
import type {
  AccentColorId,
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
  minDurationMs: 15000,
  resumeOnLaunch: true,
  folderView: 'hierarchical',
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
};

async function persist(settings: AppSettings) {
  await setSetting('app', JSON.stringify(settings));
}

function mergeSettings(parsed: Partial<AppSettings> | null): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    tabOrder: normalizeTabOrder(parsed?.tabOrder),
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
          set({ ...mergeSettings(parsed), hydrated: true });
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
}));

function pickSettings(state: SettingsState): AppSettings {
  return {
    theme: state.theme,
    accentColor: state.accentColor,
    language: state.language,
    tabPosition: state.tabPosition,
    tabOrder: state.tabOrder,
    minDurationMs: state.minDurationMs,
    resumeOnLaunch: state.resumeOnLaunch,
    folderView: state.folderView,
  };
}
