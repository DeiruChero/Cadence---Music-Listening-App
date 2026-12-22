import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlbumsPane, ArtistsPane, FoldersPane, PlaylistsPane, QueuesPane } from '@/features/library/LibraryPanes';
import { useLibraryStore } from '@/features/library/libraryStore';
import { isExpoGo } from '@/features/library/permissions';
import { SongsPane } from '@/features/library/SongsPane';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { NowPlayingPane } from '@/features/player/NowPlayingPane';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { EmptyState } from '@/shared/ui/EmptyState';

const SECTIONS = [
  { id: 'player', label: 'Player' },
  { id: 'queue', label: 'Queue' },
  { id: 'folders', label: 'Folders' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'songs', label: 'Songs' },
  { id: 'playlists', label: 'Playlists' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const permissionGranted = useLibraryStore((state) => state.permissionGranted);
  const scanning = useLibraryStore((state) => state.scanning);
  const error = useLibraryStore((state) => state.error);
  const tracks = useLibraryStore((state) => state.tracks);
  const requestAccess = useLibraryStore((state) => state.requestAccess);
  const rescan = useLibraryStore((state) => state.rescan);
  const [section, setSection] = useState<SectionId>('songs');

  const content = useMemo(() => {
    switch (section) {
      case 'player':
        return <NowPlayingPane />;
      case 'queue':
        return <QueuesPane />;
      case 'folders':
        return <FoldersPane />;
      case 'albums':
        return <AlbumsPane />;
      case 'artists':
        return <ArtistsPane />;
      case 'playlists':
        return <PlaylistsPane />;
      default:
        return <SongsPane />;
    }
  }, [section]);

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
          <Text style={{ color: colors.muted }}>{tracks.length} local songs</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={() => router.push('/search')} style={styles.iconBtn}>
            <Ionicons name="search" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => void rescan()} style={styles.iconBtn}>
            {scanning ? <ActivityIndicator color={colors.accent} /> : <Ionicons name="refresh" size={22} color={colors.text} />}
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} style={styles.iconBtn}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabs}>
        {SECTIONS.map((item) => {
          const active = item.id === section;
          return (
            <Pressable
              key={item.id}
              onPress={() => setSection(item.id)}
              style={[styles.tab, { backgroundColor: active ? colors.accent : colors.card }]}>
              <Text style={{ color: active ? '#1B1F24' : colors.text, fontWeight: '700' }}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <View style={styles.body}>{content}</View>
      {section !== 'player' ? <MiniPlayer onOpen={() => setSection('player')} /> : null}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 8,
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabs: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 8,
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  body: {
    flex: 1,
  },
  error: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
});
