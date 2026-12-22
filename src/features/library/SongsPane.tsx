import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TrackActions } from '@/shared/ui/TrackActions';
import { TrackRow } from '@/shared/ui/TrackRow';

const SORTS = [
  { key: 'title', label: 'Title' },
  { key: 'artist', label: 'Artist' },
  { key: 'album', label: 'Album' },
  { key: 'dateAdded', label: 'Added' },
] as const;

export function SongsPane() {
  const { colors } = useAppTheme();
  const tracks = useLibraryStore((state) => state.tracks);
  const sort = useLibraryStore((state) => state.sort);
  const setSort = useLibraryStore((state) => state.setSort);
  const playCollection = usePlayerStore((state) => state.playCollection);
  const [selected, setSelected] = useState<Track | null>(null);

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
    <View style={styles.wrap}>
      <View style={styles.sortRow}>
        {SORTS.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => void setSort(item.key)}
            style={[
              styles.sortChip,
              { backgroundColor: sort === item.key ? colors.accentSoft : colors.card },
            ]}>
            <Text style={{ color: sort === item.key ? colors.accent : colors.muted, fontWeight: '600' }}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={tracks}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <TrackRow
            track={item}
            onPress={() =>
              void playCollection({
                tracks,
                startIndex: index,
                name: 'All songs',
                sourceType: 'songs',
              })
            }
            onMore={() => setSelected(item)}
          />
        )}
      />
      <TrackActions track={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
});
