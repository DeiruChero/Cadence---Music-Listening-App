import { Stack } from 'expo-router';

import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function HelpLayout() {
  const { colors } = useAppTheme();
  const { t, tr, isRTL } = useI18n();

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg, direction: isRTL ? 'rtl' : 'ltr' },
        animation: isRTL ? 'slide_from_left' : 'slide_from_right',
      }}>
      <Stack.Screen name="index" options={{ title: t('helpAndInfo') }} />
      <Stack.Screen name="whats-new" options={{ title: tr("What's new") }} />
      <Stack.Screen name="faq" options={{ title: tr('Frequently asked questions') }} />
      <Stack.Screen name="community" options={{ title: tr('Our Community') }} />
      <Stack.Screen name="license" options={{ title: tr('Open source license') }} />
      <Stack.Screen name="privacy" options={{ title: tr('Privacy Policy') }} />
    </Stack>
  );
}
