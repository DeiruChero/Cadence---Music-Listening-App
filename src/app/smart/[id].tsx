import { useLocalSearchParams } from 'expo-router';

import { useLibraryStore } from '@/features/library/libraryStore';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function SmartPlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const favorites = useLibraryStore((state) => state.favorites);
  const recents = useLibraryStore((state) => state.recents);
  const mostPlayed = useLibraryStore((state) => state.mostPlayed);

  if (id === 'recent') {
    return <TrackListScreen title="Recently played" tracks={recents} sourceType="recent" sourceId="recent" />;
  }
  if (id === 'mostPlayed') {
    return <TrackListScreen title="Most played" tracks={mostPlayed} sourceType="mostPlayed" sourceId="mostPlayed" />;
  }
  return <TrackListScreen title="Favorites" tracks={favorites} sourceType="favorites" sourceId="favorites" />;
}
