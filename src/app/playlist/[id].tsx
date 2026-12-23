import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { deletePlaylist, getPlaylistTracks, removeTrackFromPlaylist } from '@/core/db/playlistRepo';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function PlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlists = useLibraryStore((state) => state.playlists);
  const refresh = useLibraryStore((state) => state.refresh);
  const { colors } = useAppTheme();
  const [tracks, setTracks] = useState<Track[]>([]);
  const playlist = playlists.find((item) => item.id === id);

  // updatedAt changes whenever songs are added, from this screen or the player.
  const updatedAt = playlist?.updatedAt;

  useEffect(() => {
    if (id) {
      void getPlaylistTracks(id).then(setTracks);
    }
  }, [id, updatedAt]);

  return (
    <TrackListScreen
      title={playlist?.name ?? 'Playlist'}
      tracks={tracks}
      sourceType="playlist"
      sourceId={id ?? null}
      onRemove={async (track) => {
        if (!id) return;
        await removeTrackFromPlaylist(id, track.id);
        await refresh();
      }}
      toolbarExtra={
        <Pressable
          onPress={() => router.push({ pathname: '/playlist/add', params: { id } })}
          style={[styles.addSongs, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.accent, fontWeight: '800' }}>+ Add songs</Text>
        </Pressable>
      }
      headerRight={
        <Pressable
          onPress={() => {
            if (!id) return;
            Alert.alert('Delete playlist', `Delete ${playlist?.name ?? 'this playlist'}?`, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  void deletePlaylist(id).then(refresh).then(() => router.back());
                },
              },
            ]);
          }}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete</Text>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  addSongs: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
