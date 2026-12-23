import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

export default function TabPositionScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const tabPosition = useSettingsStore((state) => state.tabPosition);
  const setTabPosition = useSettingsStore((state) => state.setTabPosition);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsRow title={t('top')} selected={tabPosition === 'top'} onPress={() => void setTabPosition('top')} />
        <SettingsRow
          title={t('bottom')}
          selected={tabPosition === 'bottom'}
          onPress={() => void setTabPosition('bottom')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
