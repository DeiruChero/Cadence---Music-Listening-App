import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';


import { formatCount } from '@/core/format';
import { createPlaylist } from '@/core/db/playlistRepo';
import { deleteQueue } from '@/core/db/queueRepo';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SongList } from '@/shared/ui/SongList';

import { albumSubtitle, CollectionList } from './CollectionList';

export function FoldersPane() {
  const folders = useLibraryStore((state) => state.folders);
  const folderView = useSettingsStore((state) => state.folderView);

  const items = useMemo(() => {
    if (folderView === 'linear') {
      return folders.map((folder) => ({
        id: folder.path,
        title: folder.name,
        subtitle: `${folder.path} · ${formatCount(folder.trackCount, 'song')}`,
        icon: 'folder' as const,
      }));
    }

    const roots = new Map<string, { path: string; name: string; trackCount: number }>();
    for (const folder of folders) {
      const root = folder.path.split('/').filter(Boolean)[0] ?? folder.name;
      const current = roots.get(root) ?? { path: root, name: root, trackCount: 0 };
      current.trackCount += folder.trackCount;
      roots.set(root, current);
    }

    return [...roots.values()].map((folder) => ({
      id: folder.path,
      title: folder.name,
      subtitle: formatCount(folder.trackCount, 'song'),
      icon: 'folder' as const,
    }));
  }, [folderView, folders]);

  if (items.length === 0) {
    return <EmptyState icon="folder-outline" title="No folders" subtitle="Scanned songs will appear here by folder." />;
  }

  return (
    <CollectionList
      data={items}
      onPress={(item) =>
        router.push({
          pathname: '/folder',
          params: { path: item.id, mode: folderView },
        })
      }
    />
  );
}

export function AlbumsPane() {
  const albums = useLibraryStore((state) => state.albums);
  if (albums.length === 0) {
    return <EmptyState icon="disc-outline" title="No albums" subtitle="Album tags from your local files will show up here." />;
  }

  return (
    <CollectionList
      data={albums.map((album) => ({
        id: album.id,
        title: album.title,
        subtitle: albumSubtitle(album.artist, album.trackCount),
        artworkUri: album.artworkUri,
      }))}
      onPress={(item) => router.push({ pathname: '/album/[id]', params: { id: item.id } })}
    />
  );
}

export function ArtistsPane() {
  const artists = useLibraryStore((state) => state.artists);
  if (artists.length === 0) {
    return <EmptyState icon="person-outline" title="No artists" subtitle="Artist tags from your local files will show up here." />;
  }

  return (
    <CollectionList
      data={artists.map((artist) => ({
        id: artist.id,
        title: artist.name,
        subtitle: `${formatCount(artist.albumCount, 'album')} · ${formatCount(artist.trackCount, 'song')}`,
        icon: 'person' as const,
      }))}
      onPress={(item) => router.push({ pathname: '/artist/[id]', params: { id: item.id } })}
    />
  );
}

export function GenresPane() {
  const genres = useLibraryStore((state) => state.genres);
  if (genres.length === 0) {
    return <EmptyState icon="musical-notes-outline" title="No genres" subtitle="Genre tags from your local files will show up here." />;
  }

  return (
    <CollectionList
      data={genres.map((genre) => ({
        id: genre.id,
        title: genre.name,
        subtitle: formatCount(genre.trackCount, 'song'),
        icon: 'musical-notes' as const,
      }))}
      onPress={(item) => router.push({ pathname: '/genre/[id]', params: { id: item.id } })}
    />
  );
}

export function PlaylistsPane() {
  const { colors } = useAppTheme();
  const playlists = useLibraryStore((state) => state.playlists);
  const favorites = useLibraryStore((state) => state.favorites);
  const recents = useLibraryStore((state) => state.recents);
  const mostPlayed = useLibraryStore((state) => state.mostPlayed);
  const refresh = useLibraryStore((state) => state.refresh);
  const tracks = useLibraryStore((state) => state.tracks);
  const [name, setName] = useState('');

  const smart = [
    { id: 'all', title: 'All songs', subtitle: formatCount(tracks.length, 'song'), icon: 'musical-notes' as const },
    { id: 'favorites', title: 'Favourites', subtitle: formatCount(favorites.length, 'song'), icon: 'heart' as const },
    { id: 'recentlyAdded', title: 'Recently added', subtitle: formatCount(Math.min(tracks.length, 100), 'song'), icon: 'add-circle' as const },
    { id: 'recent', title: 'Recently played', subtitle: formatCount(recents.length, 'song'), icon: 'time' as const },
    { id: 'mostPlayed', title: 'Most played', subtitle: formatCount(mostPlayed.length, 'song'), icon: 'flame' as const },
    { id: 'notPlayed', title: 'Not played', subtitle: formatCount(tracks.filter((track) => track.playCount === 0).length, 'song'), icon: 'ellipse-outline' as const },
  ];

  return (
    <View style={styles.flex}>
      <View style={styles.createRow}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="New playlist"
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
        />
        <Pressable
          onPress={() => {
            void createPlaylist(name).then(() => {
              setName('');
              return refresh();
            });
          }}
          style={[styles.createBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.createText}>Create</Text>
        </Pressable>
      </View>
      <CollectionList
        data={[
          ...smart,
          ...playlists.map((playlist) => ({
            id: playlist.id,
            title: playlist.name,
            subtitle: formatCount(playlist.trackCount, 'song'),
            icon: 'list' as const,
          })),
        ]}
        onPress={(item) => {
          if (smart.some((entry) => entry.id === item.id)) {
            router.push({ pathname: '/smart/[id]', params: { id: item.id } });
            return;
          }
          router.push({ pathname: '/playlist/[id]', params: { id: item.id } });
        }}
      />
    </View>
  );
}

export function QueuesPane() {
  const { colors, onAccent } = useAppTheme();
  const queues = useLibraryStore((state) => state.queues);
  const libraryTracks = useLibraryStore((state) => state.tracks);
  const tracks = usePlayerStore((state) => state.tracks);
  const skipTo = usePlayerStore((state) => state.skipTo);
  const restoreQueue = usePlayerStore((state) => state.restoreQueue);
  const playCollection = usePlayerStore((state) => state.playCollection);
  const refresh = useLibraryStore((state) => state.refresh);
  const [tab, setTab] = useState<'current' | 'saved'>('current');

  return (
    <View style={styles.flex}>
      <View style={styles.sortRow}>
        <Pressable
          onPress={() =>
            void playCollection({
              tracks: libraryTracks,
              startIndex: 0,
              name: 'All songs',
              sourceType: 'songs',
              resumeIfSameSource: false,
            })
          }
          style={[styles.sortChip, { backgroundColor: colors.accent }]}>
          <Text style={{ color: onAccent, fontWeight: '800' }}>Play all</Text>
        </Pressable>
        {(['current', 'saved'] as const).map((item) => (
          <Pressable
            key={item}
            onPress={() => setTab(item)}
            style={[styles.sortChip, { backgroundColor: tab === item ? colors.accentSoft : colors.card }]}>
            <Text style={{ color: tab === item ? colors.accent : colors.muted, fontWeight: '700' }}>
              {item === 'current' ? 'Current queue' : 'Saved queues'}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'current' ? (
        tracks.length === 0 ? (
          <EmptyState icon="list-outline" title="Queue is empty" subtitle="Play a folder, album, artist, or playlist to create a queue." />
        ) : (
          <SongList
            listKey="queue"
            tracks={tracks}
            showIndex
            showActions={false}
            onPlay={(_ordered, _index, entry) => skipTo(entry.sourceIndex)}
          />
        )
      ) : queues.length === 0 ? (
        <EmptyState icon="albums-outline" title="No saved queues" subtitle="Each folder, album, or playlist you play is stored as its own queue." />
      ) : (
        <CollectionList
          data={queues.map((queue) => ({
            id: queue.id,
            title: queue.name,
            subtitle: `${formatCount(queue.trackIds.length, 'song')} · ${queue.sourceType}`,
            icon: 'albums' as const,
          }))}
          onPress={(item) => void restoreQueue(item.id).then(() => usePlayerStore.getState().togglePlay())}
        />
      )}
      {tab === 'saved' && queues.length > 0 ? (
        <Pressable
          onPress={() => {
            const last = queues[0];
            Alert.alert('Delete queue', `Remove ${last.name}?`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => void deleteQueue(last.id).then(refresh) },
            ]);
          }}
          style={styles.deleteHint}>
          <Text style={{ color: colors.muted }}>Remove the most recently used saved queue</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  createRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 16,
  },
  input: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  createBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  createText: {
    color: '#1B1F24',
    fontWeight: '700',
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  deleteHint: {
    padding: 16,
  },
});
