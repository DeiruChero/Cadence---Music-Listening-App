import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_TAB_ORDER } from '@/core/tabs';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function IndividualTabsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {DEFAULT_TAB_ORDER.map((id) => (
          <SettingsRow
            key={id}
            title={t(id)}
            onPress={() => router.push({ pathname: '/settings/tab/[id]', params: { id } })}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
