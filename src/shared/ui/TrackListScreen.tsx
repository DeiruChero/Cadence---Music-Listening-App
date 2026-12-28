import { Stack, router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { QueueSourceType, Track } from '@/core/types';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { KeyboardArea } from '@/shared/ui/KeyboardArea';
import { SongList } from '@/shared/ui/SongList';

type Props = {
  title: string;
  tracks: Track[];
  sourceType: QueueSourceType;
  sourceId?: string | null;
  headerRight?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  onRemove?: (track: Track) => Promise<void>;
};

export function TrackListScreen({ title, tracks: loaded, sourceType, sourceId = null, headerRight, toolbarExtra, onRemove }: Props) {
  const { tr, queueName } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const playCollection = usePlayerStore((state) => state.playCollection);

  const library = useLibraryStore((state) => state.tracks);
  const tracks = useMemo(() => {
    const ids = new Set(library.map((track) => track.id));
    return loaded.filter((track) => ids.has(track.id));
  }, [library, loaded]);

  const play = (list: Track[], startIndex = 0) =>
    void playCollection({
      tracks: list,
      startIndex,
      name: title,
      sourceType,
      sourceId,
      resumeIfSameSource: false,
    });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: queueName(title, sourceType),
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerRight: () => headerRight ?? null,
        }}
      />
      <KeyboardArea>
        <SongList
          listKey={`${sourceType}:${sourceId ?? ''}`}
          tracks={tracks}
          showIndex
          onRemove={onRemove}
          onPlay={play}
          toolbar={
            <>
              <Pressable onPress={() => play(tracks)} style={[styles.button, { backgroundColor: colors.accent }]}>
                <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Play all')}</Text>
              </Pressable>
              <Pressable
                onPress={() => play([...tracks].sort(() => Math.random() - 0.5))}
                style={[styles.button, { backgroundColor: colors.card }]}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Shuffle')}</Text>
              </Pressable>
              {toolbarExtra}
            </>
          }
        />
        <MiniPlayer onOpen={() => router.push('/now-playing')} />
      </KeyboardArea>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  button: {
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
