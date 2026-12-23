import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function InterfaceScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const theme = useSettingsStore((state) => state.theme);
  const tabPosition = useSettingsStore((state) => state.tabPosition);

  const themeLabel =
    theme === 'light'
      ? t('lightTheme')
      : theme === 'dark'
        ? t('darkTheme')
        : theme === 'amoled'
          ? t('blackAmoled')
          : theme === 'dayNight'
            ? t('dayNight')
            : t('followSystem');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsRow title={t('theme')} subtitle={themeLabel} onPress={() => router.push('/settings/theme')} />
        <SettingsRow
          title={t('tabPosition')}
          subtitle={tabPosition === 'top' ? t('top') : t('bottom')}
          onPress={() => router.push('/settings/tab-position')}
        />
        <SettingsRow title={t('arrangeTabs')} onPress={() => router.push('/settings/arrange-tabs')} />
        <SettingsRow title={t('individualTabSettings')} onPress={() => router.push('/settings/tabs')} />
        <SettingsRow title={t('optionsAndMenus')} onPress={() => router.push('/settings/options')} />
      </ScrollView>
    </SafeAreaView>
  );
}
