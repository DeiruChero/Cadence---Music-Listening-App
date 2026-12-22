import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDuration } from '@/core/format';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { Artwork } from '@/shared/ui/Artwork';
import { EmptyState } from '@/shared/ui/EmptyState';

import { SeekBar } from './SeekBar';

export function NowPlayingPane() {
  const { colors } = useAppTheme();
  const player = usePlayerStore();
  const toggleFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const track = player.tracks[player.currentIndex];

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
      <Text style={[styles.queueName, { color: colors.muted }]}>{player.queueName}</Text>
      <Artwork uri={track.artworkUri} size={260} radius={24} />
      <View style={styles.meta}>
        <Text style={[styles.title, { color: colors.text }]}>{track.title}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {track.artist} · {track.album}
        </Text>
      </View>
      <SeekBar positionMs={player.positionMs} durationMs={player.durationMs} onSeek={(value) => void player.seekTo(value)} />
      <View style={styles.times}>
        <Text style={{ color: colors.muted }}>{formatDuration(player.positionMs)}</Text>
        <Text style={{ color: colors.muted }}>{formatDuration(player.durationMs)}</Text>
      </View>
      <View style={styles.skipRow}>
        <Pressable onPress={() => void player.seekBy(-10000)} style={styles.skipBtn}>
          <Ionicons name="play-back" size={26} color={colors.text} />
          <Text style={{ color: colors.muted, fontSize: 11 }}>10s</Text>
        </Pressable>
        <Pressable onPress={() => void player.seekBy(10000)} style={styles.skipBtn}>
          <Ionicons name="play-forward" size={26} color={colors.text} />
          <Text style={{ color: colors.muted, fontSize: 11 }}>10s</Text>
        </Pressable>
      </View>
      <View style={styles.controls}>
        <Pressable onPress={() => void player.toggleShuffle()}>
          <Ionicons name="shuffle" size={24} color={player.shuffle ? colors.accent : colors.muted} />
        </Pressable>
        <Pressable onPress={player.previous}>
          <Ionicons name="play-skip-back" size={30} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.togglePlay} style={[styles.play, { backgroundColor: colors.accent }]}>
          <Ionicons name={player.isPlaying ? 'pause' : 'play'} size={32} color="#1B1F24" />
        </Pressable>
        <Pressable onPress={player.next}>
          <Ionicons name="play-skip-forward" size={30} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.cycleRepeat}>
          <Ionicons
            name={player.repeatMode === 'one' ? 'repeat' : 'repeat'}
            size={24}
            color={player.repeatMode === 'off' ? colors.muted : colors.accent}
          />
        </Pressable>
      </View>
      <View style={styles.footer}>
        <Pressable onPress={() => void toggleFavorite(track.id)} style={styles.footerBtn}>
          <Ionicons name={track.favorite ? 'heart' : 'heart-outline'} size={22} color={track.favorite ? colors.accent : colors.text} />
          <Text style={{ color: colors.text }}>Favorite</Text>
        </Pressable>
        <Text style={{ color: colors.muted }}>
          {player.repeatMode === 'one' ? 'Repeat one' : player.repeatMode === 'all' ? 'Repeat all' : 'Repeat off'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 14,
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
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  times: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  skipRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  skipBtn: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  controls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  play: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    width: '100%',
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
