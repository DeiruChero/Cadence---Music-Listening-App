import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';

import { deletePlaylist, getPlaylistTracks } from '@/core/db/playlistRepo';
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

  useEffect(() => {
    if (id) {
      void getPlaylistTracks(id).then(setTracks);
    }
  }, [id]);

  return (
    <TrackListScreen
      title={playlist?.name ?? 'Playlist'}
      tracks={tracks}
      sourceType="playlist"
      sourceId={id ?? null}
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
