import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { getGenreTracks } from '@/core/db/libraryRepo';
import type { Track } from '@/core/types';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function GenreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const genre = decodeURIComponent(id ?? '');
  const [tracks, setTracks] = useState<Track[]>([]);

  useEffect(() => {
    if (genre) {
      void getGenreTracks(genre).then(setTracks);
    }
  }, [genre]);

  return <TrackListScreen title={genre || 'Genre'} tracks={tracks} sourceType="genre" sourceId={genre} />;
}
