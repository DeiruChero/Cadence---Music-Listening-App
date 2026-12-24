import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { HeadsetPressAction } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';

const OPTIONS: HeadsetPressAction[] = ['nothing', 'next', 'previous'];

export default function HeadsetDoublePressScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const value = useSettingsStore((state) => state.headsetDoublePress);
  const setValue = useSettingsStore((state) => state.setHeadsetDoublePress);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {OPTIONS.map((option) => (
          <SettingsRow
            key={option}
            title={option === 'next' ? t('nextSong') : option === 'previous' ? t('previousSong') : t('doNothing')}
            selected={value === option}
            onPress={() => void setValue(option)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
