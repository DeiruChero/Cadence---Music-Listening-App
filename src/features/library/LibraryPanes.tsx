import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';


import { createPlaylist } from '@/core/db/playlistRepo';
import { deleteQueue } from '@/core/db/queueRepo';
import type { QueueSourceType } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SongList } from '@/shared/ui/SongList';

import { CollectionList } from './CollectionList';

const SOURCE_LABELS: Record<QueueSourceType, string> = {
  songs: 'Songs',
  album: 'Album',
  artist: 'Artist',
  genre: 'Genre',
  folder: 'Folder',
  playlist: 'Playlist',
  favorites: 'Favourites',
  recent: 'Recently played',
  mostPlayed: 'Most played',
  recentlyAdded: 'Recently added',
  notPlayed: 'Not played',
  custom: 'Custom',
};

export function FoldersPane() {
  const { tr, count, meta } = useI18n();
  const folders = useLibraryStore((state) => state.folders);
  const folderView = useSettingsStore((state) => state.folderView);

  const items = useMemo(() => {
    if (folderView === 'linear') {
      return folders.map((folder) => ({
        id: folder.path,
        title: meta(folder.name),
        subtitle: `${folder.path} · ${count(folder.trackCount, 'song')}`,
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
      title: meta(folder.name),
      subtitle: count(folder.trackCount, 'song'),
      icon: 'folder' as const,
    }));
  }, [count, folderView, folders, meta]);

  if (items.length === 0) {
    return <EmptyState icon="folder-outline" title={tr('No folders')} subtitle={tr('Scanned songs will appear here by folder.')} />;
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
  const { tr, count, meta } = useI18n();
  const albums = useLibraryStore((state) => state.albums);
  if (albums.length === 0) {
    return <EmptyState icon="disc-outline" title={tr('No albums')} subtitle={tr('Album tags from your local files will show up here.')} />;
  }

  return (
    <CollectionList
      data={albums.map((album) => ({
        id: album.id,
        title: meta(album.title),
        subtitle: `${meta(album.artist)} · ${count(album.trackCount, 'song')}`,
        artworkUri: album.artworkUri,
      }))}
      onPress={(item) => router.push({ pathname: '/album/[id]', params: { id: item.id } })}
    />
  );
}

export function ArtistsPane() {
  const { tr, count, meta } = useI18n();
  const artists = useLibraryStore((state) => state.artists);
  if (artists.length === 0) {
    return <EmptyState icon="person-outline" title={tr('No artists')} subtitle={tr('Artist tags from your local files will show up here.')} />;
  }

  return (
    <CollectionList
      data={artists.map((artist) => ({
        id: artist.id,
        title: meta(artist.name),
        subtitle: `${count(artist.albumCount, 'album')} · ${count(artist.trackCount, 'song')}`,
        icon: 'person' as const,
      }))}
      onPress={(item) => router.push({ pathname: '/artist/[id]', params: { id: item.id } })}
    />
  );
}

export function GenresPane() {
  const { tr, count, meta } = useI18n();
  const genres = useLibraryStore((state) => state.genres);
  if (genres.length === 0) {
    return <EmptyState icon="musical-notes-outline" title={tr('No genres')} subtitle={tr('Genre tags from your local files will show up here.')} />;
  }

  return (
    <CollectionList
      data={genres.map((genre) => ({
        id: genre.id,
        title: meta(genre.name),
        subtitle: count(genre.trackCount, 'song'),
        icon: 'musical-notes' as const,
      }))}
      onPress={(item) => router.push({ pathname: '/genre/[id]', params: { id: item.id } })}
    />
  );
}

export function PlaylistsPane() {
  const { tr, count } = useI18n();
  const { colors } = useAppTheme();
  const playlists = useLibraryStore((state) => state.playlists);
  const favorites = useLibraryStore((state) => state.favorites);
  const recents = useLibraryStore((state) => state.recents);
  const mostPlayed = useLibraryStore((state) => state.mostPlayed);
  const refresh = useLibraryStore((state) => state.refresh);
  const tracks = useLibraryStore((state) => state.tracks);
  const [name, setName] = useState('');

  const smart = [
    { id: 'all', title: tr('All songs'), subtitle: count(tracks.length, 'song'), icon: 'musical-notes' as const },
    { id: 'favorites', title: tr('Favourites'), subtitle: count(favorites.length, 'song'), icon: 'heart' as const },
    { id: 'recentlyAdded', title: tr('Recently added'), subtitle: count(Math.min(tracks.length, 100), 'song'), icon: 'add-circle' as const },
    { id: 'recent', title: tr('Recently played'), subtitle: count(recents.length, 'song'), icon: 'time' as const },
    { id: 'mostPlayed', title: tr('Most played'), subtitle: count(mostPlayed.length, 'song'), icon: 'flame' as const },
    { id: 'notPlayed', title: tr('Not played'), subtitle: count(tracks.filter((track) => track.playCount === 0).length, 'song'), icon: 'ellipse-outline' as const },
  ];

  return (
    <View style={styles.flex}>
      <View style={styles.createRow}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={tr('New playlist')}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
        />
        <Pressable
          onPress={() => {
            void createPlaylist(name.trim() || tr('New playlist')).then(() => {
              setName('');
              return refresh();
            });
          }}
          style={[styles.createBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.createText}>{tr('Create')}</Text>
        </Pressable>
      </View>
      <CollectionList
        data={[
          ...smart,
          ...playlists.map((playlist) => ({
            id: playlist.id,
            title: playlist.name,
            subtitle: count(playlist.trackCount, 'song'),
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
  const { tr, count, queueName } = useI18n();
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
          <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Play all')}</Text>
        </Pressable>
        {(['current', 'saved'] as const).map((item) => (
          <Pressable
            key={item}
            onPress={() => setTab(item)}
            style={[styles.sortChip, { backgroundColor: tab === item ? colors.accentSoft : colors.card }]}>
            <Text style={{ color: tab === item ? colors.accent : colors.muted, fontWeight: '700' }}>
              {item === 'current' ? tr('Current queue') : tr('Saved queues')}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'current' ? (
        tracks.length === 0 ? (
          <EmptyState icon="list-outline" title={tr('Queue is empty')} subtitle={tr('Play a folder, album, artist, or playlist to create a queue.')} />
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
        <EmptyState icon="albums-outline" title={tr('No saved queues')} subtitle={tr('Each folder, album, or playlist you play is stored as its own queue.')} />
      ) : (
        <CollectionList
          data={queues.map((queue) => ({
            id: queue.id,
            title: queueName(queue.name, queue.sourceType),
            subtitle: `${count(queue.trackIds.length, 'song')} · ${tr(SOURCE_LABELS[queue.sourceType] ?? 'Custom')}`,
            icon: 'albums' as const,
          }))}
          onPress={(item) => void restoreQueue(item.id).then(() => usePlayerStore.getState().togglePlay())}
        />
      )}
      {tab === 'saved' && queues.length > 0 ? (
        <Pressable
          onPress={() => {
            const last = queues[0];
            Alert.alert(tr('Delete queue'), tr('Remove {name}?', { name: queueName(last.name, last.sourceType) }), [
              { text: tr('Cancel'), style: 'cancel' },
              { text: tr('Delete'), style: 'destructive', onPress: () => void deleteQueue(last.id).then(refresh) },
            ]);
          }}
          style={styles.deleteHint}>
          <Text style={{ color: colors.muted }}>{tr('Remove the most recently used saved queue')}</Text>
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
    flexWrap: 'wrap',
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
