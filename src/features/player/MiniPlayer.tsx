import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { Artwork } from '@/shared/ui/Artwork';

type Props = {
  onOpen: () => void;
};

export function MiniPlayer({ onOpen }: Props) {
  const { meta } = useI18n();
  const { colors } = useAppTheme();
  const tracks = usePlayerStore((state) => state.tracks);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const positionMs = usePlayerStore((state) => state.positionMs);
  const durationMs = usePlayerStore((state) => state.durationMs);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const next = usePlayerStore((state) => state.next);
  const track = tracks[currentIndex];

  if (!track) {
    return null;
  }

  const progress = durationMs > 0 ? Math.min(positionMs / durationMs, 1) : 0;

  return (
    <Pressable onPress={onOpen} style={[styles.wrap, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={[styles.progress, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]} />
      </View>
      <View style={styles.row}>
        <Artwork uri={track.artworkUri} trackId={track.id} size={46} radius={8} />
        <View style={styles.meta}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {track.title}
          </Text>
          <Text numberOfLines={1} style={[styles.subtitle, { color: colors.muted }]}>
            {meta(track.artist)}
          </Text>
        </View>
        <Pressable onPress={togglePlay} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={24} color={colors.text} />
        </Pressable>
        <Pressable onPress={next} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="play-skip-forward" size={22} color={colors.text} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  progress: {
    direction: 'ltr',
    height: 2,
  },
  progressFill: {
    height: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  meta: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
  },
  iconBtn: {
    padding: 6,
  },
});
