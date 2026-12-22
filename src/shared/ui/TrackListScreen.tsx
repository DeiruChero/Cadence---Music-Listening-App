import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { QueueSourceType, Track } from '@/core/types';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { EmptyState } from '@/shared/ui/EmptyState';
import { TrackActions } from '@/shared/ui/TrackActions';
import { TrackRow } from '@/shared/ui/TrackRow';

type Props = {
  title: string;
  tracks: Track[];
  sourceType: QueueSourceType;
  sourceId?: string | null;
  emptyTitle?: string;
  headerRight?: React.ReactNode;
};

export function TrackListScreen({
  title,
  tracks,
  sourceType,
  sourceId = null,
  emptyTitle = 'No songs',
  headerRight,
}: Props) {
  const { colors } = useAppTheme();
  const playCollection = usePlayerStore((state) => state.playCollection);
  const [selected, setSelected] = useState<Track | null>(null);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <Stack.Screen
        options={{
          title,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerRight: () => headerRight ?? null,
        }}
      />
      <View style={styles.toolbar}>
        <Pressable
          onPress={() =>
            void playCollection({
              tracks,
              name: title,
              sourceType,
              sourceId,
              resumeIfSameSource: false,
            })
          }
          style={[styles.playAll, { backgroundColor: colors.accent }]}>
          <Text style={styles.playAllText}>Play all</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            void playCollection({
              tracks: [...tracks].sort(() => Math.random() - 0.5),
              name: title,
              sourceType,
              sourceId,
              resumeIfSameSource: false,
            })
          }
          style={[styles.shuffle, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>Shuffle</Text>
        </Pressable>
      </View>
      {tracks.length === 0 ? (
        <EmptyState icon="musical-notes-outline" title={emptyTitle} subtitle="This collection has no local songs." />
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <TrackRow
              track={item}
              index={index}
              onPress={() =>
                void playCollection({
                  tracks,
                  startIndex: index,
                  name: title,
                  sourceType,
                  sourceId,
                })
              }
              onMore={() => setSelected(item)}
            />
          )}
        />
      )}
      <MiniPlayer onOpen={() => router.push('/now-playing')} />
      <TrackActions track={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
  },
  playAll: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  playAllText: {
    color: '#1B1F24',
    fontWeight: '800',
  },
  shuffle: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
