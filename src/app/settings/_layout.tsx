import { Stack } from 'expo-router';

import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function SettingsLayout() {
  const { colors } = useAppTheme();
  const { t, isRTL } = useI18n();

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
      <Stack.Screen name="index" options={{ title: t('settings') }} />
      <Stack.Screen name="language" options={{ title: t('language') }} />
      <Stack.Screen name="interface" options={{ title: t('interface') }} />
      <Stack.Screen name="theme" options={{ title: t('theme') }} />
      <Stack.Screen name="accent" options={{ title: t('accentColor') }} />
      <Stack.Screen name="tab-position" options={{ title: t('tabPosition') }} />
      <Stack.Screen name="arrange-tabs" options={{ title: t('arrangeTabs') }} />
      <Stack.Screen name="audio" options={{ title: t('audio') }} />
      <Stack.Screen name="headset" options={{ title: t('headsetBluetoothSpeakers') }} />
      <Stack.Screen name="headset-double" options={{ title: t('headsetDoublePress') }} />
      <Stack.Screen name="headset-triple" options={{ title: t('headsetTriplePress') }} />
      <Stack.Screen name="widgets" options={{ title: t('homeScreenWidgets') }} />
      <Stack.Screen name="widget-transparency" options={{ title: t('transparency') }} />
      <Stack.Screen name="lock-screen" options={{ title: t('cadenceLockScreen') }} />
      <Stack.Screen name="audio-focus" options={{ title: t('audioFocus') }} />
      <Stack.Screen name="speed-pitch" options={{ title: t('playSpeedAndPitch') }} />
      <Stack.Screen name="fade-in" options={{ title: t('fadeIn') }} />
      <Stack.Screen name="fade-out" options={{ title: t('fadeOut') }} />
      <Stack.Screen name="volume" options={{ title: t('volume') }} />
    </Stack>
  );
}
