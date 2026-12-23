import { useLocalSearchParams } from 'expo-router';

import { useLibraryStore } from '@/features/library/libraryStore';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

export default function SmartPlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tracks = useLibraryStore((state) => state.tracks);
  const favorites = useLibraryStore((state) => state.favorites);
  const recents = useLibraryStore((state) => state.recents);
  const mostPlayed = useLibraryStore((state) => state.mostPlayed);

  if (id === 'all') {
    return <TrackListScreen title="All songs" tracks={tracks} sourceType="songs" />;
  }
  if (id === 'recentlyAdded') {
    const added = [...tracks].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 100);
    return <TrackListScreen title="Recently added" tracks={added} sourceType="recentlyAdded" sourceId={id} />;
  }
  if (id === 'notPlayed') {
    const unplayed = tracks.filter((track) => track.playCount === 0);
    return <TrackListScreen title="Not played" tracks={unplayed} sourceType="notPlayed" sourceId={id} />;
  }
  if (id === 'recent') {
    return <TrackListScreen title="Recently played" tracks={recents} sourceType="recent" sourceId="recent" />;
  }
  if (id === 'mostPlayed') {
    return <TrackListScreen title="Most played" tracks={mostPlayed} sourceType="mostPlayed" sourceId="mostPlayed" />;
  }
  return <TrackListScreen title="Favourites" tracks={favorites} sourceType="favorites" sourceId="favorites" />;
}
