import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { getArtistTracks } from '@/core/db/libraryRepo';
import type { Track } from '@/core/types';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const artist = decodeURIComponent(id ?? '');
  const [tracks, setTracks] = useState<Track[]>([]);

  useEffect(() => {
    if (artist) {
      void getArtistTracks(artist).then(setTracks);
    }
  }, [artist]);

  return <TrackListScreen title={artist || 'Artist'} tracks={tracks} sourceType="artist" sourceId={artist} />;
}
