import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { getAlbumTracks } from '@/core/db/libraryRepo';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const albums = useLibraryStore((state) => state.albums);
  const [tracks, setTracks] = useState<Track[]>([]);
  const album = albums.find((item) => item.id === id);

  useEffect(() => {
    if (id) {
      void getAlbumTracks(id).then(setTracks);
    }
  }, [id]);

  return (
    <TrackListScreen
      title={album?.title ?? 'Album'}
      tracks={tracks}
      sourceType="album"
      sourceId={id ?? null}
    />
  );
}
