import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDuration } from '@/core/format';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

import { Artwork } from './Artwork';

type Props = {
  track: Track;
  index?: number;
  onPress: () => void;
  onMore?: () => void;
  onLongPress?: () => void;
  // Set only while choosing several songs.
  selected?: boolean;
};

export const TRACK_ROW_HEIGHT = 68;

export const TrackRow = memo(function TrackRow({ track, index, onPress, onMore, onLongPress, selected }: Props) {
  const { meta } = useI18n();
  const { colors } = useAppTheme();
  const activeId = usePlayerStore((state) => state.tracks[state.currentIndex]?.id);
  const toggleFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const favorite = useLibraryStore((state) => state.favoriteIds.has(track.id));
  const active = activeId === track.id;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      accessibilityState={{ selected }}
      style={[styles.row, { borderBottomColor: colors.border }, selected && { backgroundColor: colors.accentSoft }]}>
      {typeof index === 'number' ? (
        <Text style={[styles.index, { color: active ? colors.accent : colors.muted }]}>{index + 1}</Text>
      ) : null}
      <Artwork uri={track.artworkUri} trackId={track.id} size={48} />
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.title, { color: active ? colors.accent : colors.text }]}>
          {track.title}
        </Text>
        <Text numberOfLines={1} style={[styles.subtitle, { color: colors.muted }]}>
          {meta(track.artist)} · {meta(track.album)}
        </Text>
      </View>
      <Text style={[styles.duration, { color: colors.muted }]}>{formatDuration(track.durationMs)}</Text>
      {selected === undefined ? (
        <>
          <Pressable onPress={() => void toggleFavorite(track.id)} hitSlop={8} style={styles.iconBtn}>
            <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={18} color={favorite ? colors.accent : colors.muted} />
          </Pressable>
          {onMore ? (
            <Pressable onPress={onMore} hitSlop={8} style={styles.iconBtn}>
              <Ionicons name="ellipsis-vertical" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </>
      ) : (
        <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={22} color={colors.accent} />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    height: TRACK_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  index: {
    width: 28,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
  },
  duration: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  iconBtn: {
    padding: 4,
  },
});
