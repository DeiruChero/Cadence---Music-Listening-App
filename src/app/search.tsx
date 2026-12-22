import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TrackRow } from '@/shared/ui/TrackRow';

export default function SearchScreen() {
  const { colors } = useAppTheme();
  const search = useLibraryStore((state) => state.search);
  const playCollection = usePlayerStore((state) => state.playCollection);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Track[]>([]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void search(query).then(setResults);
    }, 180);
    return () => clearTimeout(handle);
  }, [query, search]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <View style={styles.searchWrap}>
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder="Search songs, artists, albums"
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
        />
      </View>
      {query && results.length === 0 ? (
        <EmptyState icon="search-outline" title="No matches" subtitle="Try a different song, artist, or album name." />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <TrackRow
              track={item}
              onPress={() =>
                void playCollection({
                  tracks: results,
                  startIndex: index,
                  name: `Search · ${query}`,
                  sourceType: 'custom',
                })
              }
            />
          )}
        />
      )}
      <MiniPlayer onOpen={() => router.push('/now-playing')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  searchWrap: { padding: 16 },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
});
