import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { SettingsRow } from '@/shared/ui/SettingsRow';

const FADE_STEPS = [0, 250, 500, 1000, 2000, 3000, 5000];

export default function FadeOutScreen() {
  const { colors } = useAppTheme();
  const fadeOutMs = useSettingsStore((state) => state.fadeOutMs);
  const setFadeOutMs = useSettingsStore((state) => state.setFadeOutMs);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {FADE_STEPS.map((ms) => (
          <SettingsRow key={ms} title={`${ms} ms`} selected={fadeOutMs === ms} onPress={() => void setFadeOutMs(ms)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
