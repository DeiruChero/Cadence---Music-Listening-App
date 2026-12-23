import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_ICONS } from '@/core/tabs';
import type { TabId } from '@/core/types';
import {
  AlbumsPane,
  ArtistsPane,
  FoldersPane,
  GenresPane,
  PlaylistsPane,
  QueuesPane,
} from '@/features/library/LibraryPanes';
import { useLibraryStore } from '@/features/library/libraryStore';
import { isExpoGo } from '@/features/library/permissions';
import { SongsPane } from '@/features/library/SongsPane';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { NowPlayingPane } from '@/features/player/NowPlayingPane';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { EmptyState } from '@/shared/ui/EmptyState';
import { KeyboardArea } from '@/shared/ui/KeyboardArea';
import { OverflowMenu } from '@/shared/ui/OverflowMenu';

export default function HomeScreen() {
  const { colors, onAccent } = useAppTheme();
  const { t } = useI18n();
  const permissionGranted = useLibraryStore((state) => state.permissionGranted);
  const error = useLibraryStore((state) => state.error);
  const tracks = useLibraryStore((state) => state.tracks);
  const requestAccess = useLibraryStore((state) => state.requestAccess);
  const tabOrder = useSettingsStore((state) => state.tabOrder);
  const tabPosition = useSettingsStore((state) => state.tabPosition);
  const [section, setSection] = useState<TabId>('songs');
  const history = useRef<TabId[]>([]);
  const lastBackPress = useRef(0);

  const openTab = useCallback(
    (next: TabId) => {
      if (next !== section) {
        history.current = [...history.current.slice(-30), section];
        setSection(next);
      }
    },
    [section],
  );

  // Back walks through visited tabs, then asks for a second press before leaving.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        const previous = history.current.pop();
        if (previous) {
          setSection(previous);
          return true;
        }
        if (Date.now() - lastBackPress.current < 2000) {
          return false;
        }
        lastBackPress.current = Date.now();
        ToastAndroid.show('Press BACK button again to exit', ToastAndroid.SHORT);
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const content = useMemo(() => {
    switch (section) {
      case 'nowPlaying':
        return <NowPlayingPane />;
      case 'queues':
        return <QueuesPane />;
      case 'folders':
        return <FoldersPane />;
      case 'albums':
        return <AlbumsPane />;
      case 'artists':
        return <ArtistsPane />;
      case 'genres':
        return <GenresPane />;
      case 'playlists':
        return <PlaylistsPane />;
      default:
        return <SongsPane />;
    }
  }, [section]);

  const tabs = (
    <View style={styles.tabs}>
      {tabOrder.map((id) => {
        const active = id === section;
        return (
          <Pressable key={id} onPress={() => openTab(id)} accessibilityLabel={t(id)} style={styles.tabSlot}>
            <View style={[styles.tab, { backgroundColor: active ? colors.accent : colors.card }]}>
              <Ionicons name={TAB_ICONS[id]} size={20} color={active ? onAccent : colors.text} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  if (!permissionGranted) {
    const expoGo = isExpoGo();
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <EmptyState
          icon="folder-open-outline"
          title={
            Platform.OS === 'web'
              ? 'Open Cadence on Android'
              : expoGo
                ? 'Use the Cadence app build'
                : 'Allow music access'
          }
          subtitle={
            Platform.OS === 'web'
              ? 'Cadence is an offline Android music player. Run it on a device or emulator to scan local songs.'
              : expoGo
                ? 'Expo Go cannot access local music. From the project folder run npx expo run:android, then open Cadence.'
                : 'Cadence plays songs already stored on this device. It never streams or downloads music.'
          }
          actionLabel={Platform.OS === 'web' || expoGo ? undefined : 'Grant access'}
          onAction={Platform.OS === 'web' || expoGo ? undefined : () => void requestAccess()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardArea>
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: colors.text }]}>Cadence</Text>
            <Text style={{ color: colors.muted }}>
              {tracks.length} {t('localSongs')}
            </Text>
          </View>
          <OverflowMenu />
        </View>

        {tabPosition === 'top' ? tabs : null}
        {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        <View style={styles.body}>{content}</View>
        {section !== 'nowPlaying' ? <MiniPlayer onOpen={() => openTab('nowPlaying')} /> : null}
        {tabPosition === 'bottom' ? tabs : null}
      </KeyboardArea>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
  },
  tab: {
    width: '92%',
    maxWidth: 48,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
