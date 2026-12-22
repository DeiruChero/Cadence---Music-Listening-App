import { create } from 'zustand';

import { getSetting, setSetting } from '@/core/db/libraryRepo';
import type { AppSettings, ThemePreference } from '@/core/types';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  minDurationMs: 15000,
  resumeOnLaunch: true,
  folderView: 'hierarchical',
};

type SettingsState = AppSettings & {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setFolderView: (folderView: AppSettings['folderView']) => Promise<void>;
  setResumeOnLaunch: (resumeOnLaunch: boolean) => Promise<void>;
};

async function persist(settings: AppSettings) {
  await setSetting('app', JSON.stringify(settings));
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
          set({ ...DEFAULT_SETTINGS, ...parsed, hydrated: true });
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
    minDurationMs: state.minDurationMs,
    resumeOnLaunch: state.resumeOnLaunch,
    folderView: state.folderView,
  };
}
