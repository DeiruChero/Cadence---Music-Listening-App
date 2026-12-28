import { LocaleProvider, Stack } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getDatabase } from '@/core/db/client';
import { useLibraryStore } from '@/features/library/libraryStore';
import { useEqualizerStore } from '@/features/player/equalizerStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { startLockScreenSync } from '@/features/lockscreen/lockScreenSync';
import { startShortcutSync } from '@/features/shortcuts/shortcutSync';
import { startWidgetSync } from '@/features/widgets/widgetSync';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export const unstable_settings = {
  anchor: 'index',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrateSettings = useSettingsStore((state) => state.hydrate);
  const settingsHydrated = useSettingsStore((state) => state.hydrated);
  const bootstrapLibrary = useLibraryStore((state) => state.bootstrap);
  const libraryReady = useLibraryStore((state) => state.ready);
  const initializePlayer = usePlayerStore((state) => state.initialize);
  const hydrateEqualizer = useEqualizerStore((state) => state.hydrate);
  const { colors, scheme } = useAppTheme();
  const { t, tr, isRTL } = useI18n();
  const direction = isRTL ? 'rtl' : 'ltr';

  useEffect(() => {
    void (async () => {
      try {
        await getDatabase();
      } catch {
        // Settings hydration still completes so the loading screen cannot hang.
      }
      await hydrateSettings();
    })();
  }, [hydrateSettings]);

  useEffect(() => {
    if (!settingsHydrated) {
      return;
    }
    void (async () => {
      try {
        await bootstrapLibrary();
        await initializePlayer();
        await hydrateEqualizer();
        startWidgetSync();
        startShortcutSync();
        startLockScreenSync();
      } finally {
        await SplashScreen.hideAsync();
      }
    })();
  }, [bootstrapLibrary, hydrateEqualizer, initializePlayer, settingsHydrated]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg);
    if (Platform.OS === 'android') {
      try {
        NavigationBar.setStyle(scheme === 'dark' ? 'light' : 'dark');
      } catch {
        // Older development builds may not include the navigation bar module yet.
      }
    }
  }, [colors.bg, scheme]);

  if (!settingsHydrated || !libraryReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 }}>
        <ActivityIndicator color={colors.accent} />
        <Text style={{ color: colors.muted }}>{tr('Loading Cadence…')}</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg, direction }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {Platform.OS === 'android' ? <NavigationBar style={scheme === 'dark' ? 'light' : 'dark'} /> : null}
      <LocaleProvider direction={direction}>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            headerTitleStyle: { color: colors.text },
            contentStyle: { backgroundColor: colors.bg, direction },
            animation: isRTL ? 'slide_from_left' : 'slide_from_right',
          }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="search" options={{ title: t('search') }} />
          <Stack.Screen name="settings" options={{ title: t('settings'), headerShown: false }} />
          <Stack.Screen name="now-playing" options={{ title: t('nowPlaying') }} />
          <Stack.Screen name="track/edit" options={{ title: tr('Edit tags') }} />
          <Stack.Screen name="track/info" options={{ title: tr('Song info') }} />
          <Stack.Screen name="equalizer" options={{ title: t('equalizer') }} />
          <Stack.Screen name="sleep-timer" options={{ title: t('sleepTimer') }} />
          <Stack.Screen name="scan" options={{ title: t('scan') }} />
          <Stack.Screen name="help" options={{ headerShown: false }} />
          <Stack.Screen name="widget-playlist" options={{ title: tr('Add to playlists'), headerShown: false }} />
          <Stack.Screen name="cadence-lock" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="shuffle" options={{ headerShown: false }} />
          <Stack.Screen name="resume" options={{ headerShown: false }} />
        </Stack>
      </LocaleProvider>
    </GestureHandlerRootView>
  );
}
