import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { Artwork } from '@/shared/ui/Artwork';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PlaylistPicker } from '@/shared/ui/PlaylistPicker';

import { SeekBar } from './SeekBar';

export function NowPlayingPane() {
  const { colors, onAccent } = useAppTheme();
  const player = usePlayerStore();
  const toggleFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const track = player.tracks[player.currentIndex];
  const favorite = useLibraryStore((state) => (track ? state.favoriteIds.has(track.id) : false));
  const [artSize, setArtSize] = useState(0);
  const [pickerTrack, setPickerTrack] = useState<Track | null>(null);

  if (!track) {
    return (
      <EmptyState
        icon="headset-outline"
        title="Nothing playing"
        subtitle="Pick a song from your library, folder, album, or playlist."
      />
    );
  }

  return (
    <View style={styles.wrap}>
      <Text numberOfLines={1} style={[styles.queueName, { color: colors.muted }]}>{player.queueName}</Text>
      <View
        style={styles.artArea}
        onLayout={({ nativeEvent: { layout } }) => setArtSize(Math.floor(Math.min(layout.width, layout.height, 360)))}>
        {artSize > 40 ? <Artwork uri={track.artworkUri} trackId={track.id} size={artSize} radius={24} /> : null}
      </View>
      <View style={styles.meta}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{track.title}</Text>
        <Text numberOfLines={1} style={[styles.subtitle, { color: colors.muted }]}>
          {track.artist} · {track.album}
        </Text>
      </View>
      <SeekBar positionMs={player.positionMs} durationMs={player.durationMs} onSeek={(value) => void player.seekTo(value)} />
      <View style={styles.controls}>
        <Pressable onPress={() => void player.toggleShuffle()} hitSlop={8} accessibilityLabel="Shuffle">
          <Ionicons name="shuffle" size={22} color={player.shuffle ? colors.accent : colors.muted} />
        </Pressable>
        <Pressable onPress={player.previous} hitSlop={8} accessibilityLabel="Previous song">
          <Ionicons name="play-skip-back" size={28} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => void player.seekBy(-10000)} hitSlop={8} accessibilityLabel="Back 10 seconds">
          <MaterialIcons name="replay-10" size={32} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={player.togglePlay}
          accessibilityLabel={player.isPlaying ? 'Pause' : 'Play'}
          style={[styles.play, { backgroundColor: colors.accent }]}>
          <Ionicons name={player.isPlaying ? 'pause' : 'play'} size={30} color={onAccent} />
        </Pressable>
        <Pressable onPress={() => void player.seekBy(10000)} hitSlop={8} accessibilityLabel="Forward 10 seconds">
          <MaterialIcons name="forward-10" size={32} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.next} hitSlop={8} accessibilityLabel="Next song">
          <Ionicons name="play-skip-forward" size={28} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.cycleRepeat} hitSlop={8} accessibilityLabel="Repeat">
          <MaterialIcons
            name={player.repeatMode === 'one' ? 'repeat-one' : 'repeat'}
            size={24}
            color={player.repeatMode === 'off' ? colors.muted : colors.accent}
          />
        </Pressable>
      </View>
      <View style={styles.footer}>
        <Pressable onPress={() => void toggleFavorite(track.id)} style={styles.footerBtn}>
          <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={22} color={favorite ? colors.accent : colors.text} />
          <Text style={{ color: colors.text }}>Favorite</Text>
        </Pressable>
        <View style={styles.footerRight}>
          <Pressable onPress={() => setPickerTrack(track)} hitSlop={10} accessibilityLabel="Add to playlist">
            <MaterialIcons name="playlist-add" size={28} color={colors.text} />
          </Pressable>
          <Text style={{ color: colors.muted }}>
            {player.repeatMode === 'one' ? 'Repeat one' : player.repeatMode === 'all' ? 'Repeat all' : 'Repeat off'}
          </Text>
        </View>
      </View>
      {pickerTrack ? <PlaylistPicker tracks={[pickerTrack]} onClose={() => setPickerTrack(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 8,
    gap: 8,
    overflow: 'hidden',
  },
  artArea: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueName: {
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  meta: {
    alignItems: 'center',
    gap: 4,
    width: '100%',
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    height: 52,
    textAlignVertical: 'center',
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  controls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
