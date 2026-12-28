import { Platform } from 'react-native';

import { translatePhrase } from '@/core/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';

import MusicLibrary from '../../../modules/music-library';

let started = false;

function publish() {
  const language = useSettingsStore.getState().language;
  try {
    MusicLibrary?.setAppShortcuts?.(
      translatePhrase(language, 'Search'),
      translatePhrase(language, 'Shuffle all'),
      translatePhrase(language, 'Resume playback'),
    );
  } catch {
    // App shortcuts are available after the native build includes them.
  }
}

// Launcher shortcuts follow the language chosen inside Cadence.
export function startShortcutSync(): void {
  if (started || Platform.OS !== 'android') {
    return;
  }
  started = true;
  publish();
  useSettingsStore.subscribe((state, previous) => {
    if (state.language !== previous.language) {
      publish();
    }
  });
}
