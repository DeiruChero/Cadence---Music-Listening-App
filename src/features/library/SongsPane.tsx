import { useMemo } from 'react';
import { Pressable, Text } from 'react-native';

import { sortSongs } from '@/core/songSort';
import { usePlayerStore } from '@/features/player/playerStore';
import { useLibraryStore } from '@/features/library/libraryStore';
import { DEFAULT_LIST_SORT, useSortStore } from '@/features/library/sortStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { EmptyState } from '@/shared/ui/EmptyState';
import { SongList } from '@/shared/ui/SongList';

export function SongsPane() {
  const { tr } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const tracks = useLibraryStore((state) => state.tracks);
  const playCollection = usePlayerStore((state) => state.playCollection);
  const { sort, reversed, seed } = useSortStore((state) => state.lists.songs ?? DEFAULT_LIST_SORT);
  const ordered = useMemo(
    () => sortSongs(tracks, sort, reversed, seed).map((entry) => entry.track),
    [tracks, sort, reversed, seed],
  );

  if (tracks.length === 0) {
    return (
      <EmptyState
        icon="musical-notes-outline"
        title={tr('No songs found')}
        subtitle={tr('Add audio files to this device, then scan the library again.')}
      />
    );
  }

  const playAll = () =>
    void playCollection({
      tracks: ordered,
      startIndex: 0,
      name: 'All songs',
      sourceType: 'songs',
      resumeIfSameSource: false,
    });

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
      toolbar={
        <Pressable
          onPress={playAll}
          style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.accent }}>
          <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Play all')}</Text>
        </Pressable>
      }
    />
  );
}
