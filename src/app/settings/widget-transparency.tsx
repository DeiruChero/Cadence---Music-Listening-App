import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { SettingsRow } from '@/shared/ui/SettingsRow';

const STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export default function WidgetTransparencyScreen() {
  const { colors } = useAppTheme();
  const transparency = useSettingsStore((state) => state.widgetTransparency);
  const setWidgetTransparency = useSettingsStore((state) => state.setWidgetTransparency);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {STEPS.map((step) => (
          <SettingsRow
            key={step}
            title={`${step}%`}
            selected={transparency === step}
            onPress={() => void setWidgetTransparency(step)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
