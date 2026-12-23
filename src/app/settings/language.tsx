import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LANGUAGES } from '@/core/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function LanguageScreen() {
  const { colors } = useAppTheme();
  const language = useSettingsStore((state) => state.language);
  const setLanguage = useSettingsStore((state) => state.setLanguage);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {LANGUAGES.map((item) => (
          <SettingsRow
            key={item.id}
            title={item.label}
            selected={language === item.id}
            onPress={() => void setLanguage(item.id)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
