import { useColorScheme } from 'react-native';

import { palette, type ThemeColors } from '@/core/theme';
import { useSettingsStore } from '@/features/settings/settingsStore';

export function useAppTheme(): { colors: ThemeColors; scheme: 'light' | 'dark' } {
  const system = useColorScheme();
  const preference = useSettingsStore((state) => state.theme);
  const scheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;
  return { colors: palette[scheme], scheme };
}
