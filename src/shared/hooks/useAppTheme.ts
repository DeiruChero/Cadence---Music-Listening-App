import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { ACCENTS, palette, resolveScheme, type ThemeColors } from '@/core/theme';
import { useSettingsStore } from '@/features/settings/settingsStore';

export function useAppTheme(): {
  colors: ThemeColors;
  scheme: 'light' | 'dark';
  onAccent: string;
} {
  const system = useColorScheme();
  const preference = useSettingsStore((state) => state.theme);
  const accentColor = useSettingsStore((state) => state.accentColor);
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    if (preference !== 'dayNight') {
      return;
    }
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(timer);
  }, [preference]);

  const resolved = resolveScheme(preference, system, hour);
  const accent = ACCENTS[accentColor] ?? ACCENTS.golden;
  const base = palette[resolved];

  return {
    colors: {
      ...base,
      accent: accent.color,
      accentSoft: accent.soft[resolved],
    },
    scheme: resolved === 'light' ? 'light' : 'dark',
    onAccent: accent.onAccent,
  };
}
