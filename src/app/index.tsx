import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.tabsScroll}
      contentContainerStyle={styles.tabs}>
      {tabOrder.map((id) => {
        const active = id === section;
        return (
          <Pressable
            key={id}
            onPress={() => setSection(id)}
            accessibilityLabel={t(id)}
            style={[styles.tab, { backgroundColor: active ? colors.accent : colors.card }]}>
            <Ionicons name={TAB_ICONS[id]} size={20} color={active ? onAccent : colors.text} />
          </Pressable>
        );
      })}
    </ScrollView>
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
      {section !== 'nowPlaying' ? <MiniPlayer onOpen={() => setSection('nowPlaying')} /> : null}
      {tabPosition === 'bottom' ? tabs : null}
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
  tabsScroll: {
    flexGrow: 0,
  },
  tabs: {
    paddingHorizontal: 12,
    gap: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
