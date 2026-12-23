import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LANGUAGES } from '@/core/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const language = useSettingsStore((state) => state.language);
  const languageLabel = LANGUAGES.find((item) => item.id === language)?.label ?? 'English';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsRow title={t('language')} subtitle={languageLabel} onPress={() => router.push('/settings/language')} />
        <SettingsRow title={t('interface')} onPress={() => router.push('/settings/interface')} />
      </ScrollView>
    </SafeAreaView>
  );
}
