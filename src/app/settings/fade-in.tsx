import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { SettingsRow } from '@/shared/ui/SettingsRow';

const FADE_STEPS = [0, 250, 500, 1000, 2000, 3000, 5000];

export default function FadeInScreen() {
  const { colors } = useAppTheme();
  const fadeInMs = useSettingsStore((state) => state.fadeInMs);
  const setFadeInMs = useSettingsStore((state) => state.setFadeInMs);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {FADE_STEPS.map((ms) => (
          <SettingsRow key={ms} title={`${ms} ms`} selected={fadeInMs === ms} onPress={() => void setFadeInMs(ms)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
