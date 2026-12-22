import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getDatabase } from '@/core/db/client';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrateSettings = useSettingsStore((state) => state.hydrate);
  const settingsHydrated = useSettingsStore((state) => state.hydrated);
  const bootstrapLibrary = useLibraryStore((state) => state.bootstrap);
  const libraryReady = useLibraryStore((state) => state.ready);
  const initializePlayer = usePlayerStore((state) => state.initialize);
  const { colors, scheme } = useAppTheme();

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
      } finally {
        await SplashScreen.hideAsync();
      }
    })();
  }, [bootstrapLibrary, initializePlayer, settingsHydrated]);

  if (!settingsHydrated || !libraryReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 }}>
        <ActivityIndicator color={colors.accent} />
        <Text style={{ color: colors.muted }}>Loading Cadence…</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ title: 'Search' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="now-playing" options={{ title: 'Now playing' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
