import { usePlayerStore } from '@/features/player/playerStore';
import { useLibraryStore } from '@/features/library/libraryStore';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SongList } from '@/shared/ui/SongList';

export function SongsPane() {
  const tracks = useLibraryStore((state) => state.tracks);
  const playCollection = usePlayerStore((state) => state.playCollection);

  if (tracks.length === 0) {
    return (
      <EmptyState
        icon="musical-notes-outline"
        title="No songs found"
        subtitle="Add audio files to this device, then scan the library again."
      />
    );
  }

  return (
    <SongList
      listKey="songs"
      tracks={tracks}
      onPlay={(ordered, startIndex) =>
        void playCollection({
          tracks: ordered,
          startIndex,
          name: 'All songs',
          sourceType: 'songs',
          resumeIfSameSource: false,
        })
      }
    />
  );
}
