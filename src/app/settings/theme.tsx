import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ACCENT_LABELS } from '@/core/theme';
import type { ThemePreference } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function ThemeScreen() {
  const { colors } = useAppTheme();
  const { t, tr } = useI18n();
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const accentColor = useSettingsStore((state) => state.accentColor);

  const options: { id: ThemePreference; label: string }[] = [
    { id: 'light', label: t('lightTheme') },
    { id: 'dark', label: t('darkTheme') },
    { id: 'amoled', label: t('blackAmoled') },
    { id: 'dayNight', label: t('dayNight') },
    { id: 'system', label: t('followSystem') },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {options.map((item) => (
          <SettingsRow
            key={item.id}
            title={item.label}
            selected={theme === item.id}
            onPress={() => void setTheme(item.id)}
          />
        ))}
        <SettingsRow
          title={t('accentColor')}
          subtitle={tr(ACCENT_LABELS[accentColor] ?? ACCENT_LABELS.golden)}
          onPress={() => router.push('/settings/accent')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
