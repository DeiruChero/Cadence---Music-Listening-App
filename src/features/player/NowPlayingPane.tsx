import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AlbumArtTapAction, Track } from '@/core/types';
import { forgetTrackArtwork, loadTrackArtwork } from '@/features/library/artwork';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from '@/shared/ui/AppModal';
import { Artwork } from '@/shared/ui/Artwork';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PlaylistPicker } from '@/shared/ui/PlaylistPicker';
import MusicLibrary from '../../../modules/music-library';

import { SeekBar } from './SeekBar';

const TAP_OPTIONS: { id: AlbumArtTapAction; label: string }[] = [
  { id: 'nothing', label: 'Do nothing' },
  { id: 'lyrics', label: 'Show lyrics' },
  { id: 'viewArt', label: 'View album art' },
  { id: 'playPause', label: 'Play or Pause' },
];

export function NowPlayingPane() {
  const { tr, meta, queueName } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const viewerSize = Math.floor(Math.min(width - 32, height - 160));
  const player = usePlayerStore();
  const toggleFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const albumArtTap = useSettingsStore((state) => state.albumArtTap);
  const setAlbumArtTap = useSettingsStore((state) => state.setAlbumArtTap);
  const track = player.tracks[player.currentIndex];
  const favorite = useLibraryStore((state) => (track ? state.favoriteIds.has(track.id) : false));
  const [artBounds, setArtBounds] = useState({ width: 0, height: 0 });
  const artSize = Math.min(artBounds.width, artBounds.height);
  const [pickerTrack, setPickerTrack] = useState<Track | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tapMenuOpen, setTapMenuOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [lyrics, setLyrics] = useState<string | null>(null);

  if (!track) {
    return (
      <EmptyState
        icon="headset-outline"
        title={tr('Nothing playing')}
        subtitle={tr('Pick a song from your library, folder, album, or playlist.')}
      />
    );
  }

  const showLyrics = async () => {
    const text = (await MusicLibrary?.getTrackLyrics?.(track.id)) ?? null;
    setLyrics(text?.trim() ? text : '');
  };

  const onArtTap = () => {
    if (albumArtTap === 'lyrics') void showLyrics();
    if (albumArtTap === 'viewArt') setViewerOpen(true);
    if (albumArtTap === 'playPause') player.togglePlay();
  };

  const changeArt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (!uri) return;
    const saved = await MusicLibrary?.setCustomArtwork?.(track.id, uri);
    if (!saved) {
      Alert.alert(tr('Could not change album art'));
      return;
    }
    forgetTrackArtwork(track.id);
  };

  const saveArt = async () => {
    const uri = await loadTrackArtwork(track.id, track.artworkUri);
    if (!uri) {
      Alert.alert(tr('No album art to save'));
      return;
    }
    const saved = await MusicLibrary?.saveImageToGallery?.(uri);
    Alert.alert(saved ? tr('Saved to gallery') : tr('Could not save album art'));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <Text numberOfLines={1} style={[styles.queueName, { color: colors.muted }]}>{queueName(player.queueName, player.sourceType)}</Text>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => router.push({ pathname: '/track/info', params: { id: track.id } })}
            hitSlop={8}
            accessibilityLabel={tr('Song info')}>
            <Ionicons name="information-circle-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/track/edit', params: { id: track.id } })}
            hitSlop={8}
            accessibilityLabel={tr('Edit tags')}>
            <Ionicons name="create-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/equalizer')} hitSlop={8} accessibilityLabel={tr('Equalizer')}>
            <Ionicons name="options-outline" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View
        style={styles.artArea}
        onLayout={({ nativeEvent: { layout } }) =>
          setArtBounds({ width: Math.floor(Math.min(layout.width, 360)), height: Math.floor(Math.min(layout.height, 360)) })
        }>
        {artSize > 40 ? (
          <Pressable onPress={onArtTap} onLongPress={() => setMenuOpen(true)} delayLongPress={280}>
            <Artwork uri={track.artworkUri} trackId={track.id} size={artSize} radius={24} fit={artBounds} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.meta}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{track.title}</Text>
        <Text numberOfLines={1} style={[styles.subtitle, { color: colors.muted }]}>
          {meta(track.artist)} · {meta(track.album)}
        </Text>
      </View>
      <SeekBar positionMs={player.positionMs} durationMs={player.durationMs} onSeek={(value) => void player.seekTo(value)} />
      <View style={styles.controls}>
        <Pressable onPress={() => void player.toggleShuffle()} hitSlop={8} accessibilityLabel={tr('Shuffle')}>
          <Ionicons name="shuffle" size={22} color={player.shuffle ? colors.accent : colors.muted} />
        </Pressable>
        <Pressable onPress={player.previous} hitSlop={8} accessibilityLabel={tr('Previous song')}>
          <Ionicons name="play-skip-back" size={28} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => void player.seekBy(-10000)} hitSlop={8} accessibilityLabel={tr('Back 10 seconds')}>
          <MaterialIcons name="replay-10" size={32} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={player.togglePlay}
          accessibilityLabel={player.isPlaying ? tr('Pause') : tr('Play')}
          style={[styles.play, { backgroundColor: colors.accent }]}>
          <Ionicons name={player.isPlaying ? 'pause' : 'play'} size={30} color={onAccent} />
        </Pressable>
        <Pressable onPress={() => void player.seekBy(10000)} hitSlop={8} accessibilityLabel={tr('Forward 10 seconds')}>
          <MaterialIcons name="forward-10" size={32} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.next} hitSlop={8} accessibilityLabel={tr('Next song')}>
          <Ionicons name="play-skip-forward" size={28} color={colors.text} />
        </Pressable>
        <Pressable onPress={player.cycleRepeat} hitSlop={8} accessibilityLabel={tr('Repeat')}>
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
          <Text style={{ color: colors.text }}>{tr('Favorite')}</Text>
        </Pressable>
        <View style={styles.footerRight}>
          <Pressable onPress={() => setPickerTrack(track)} hitSlop={10} accessibilityLabel={tr('Add to playlist')}>
            <MaterialIcons name="playlist-add" size={28} color={colors.text} />
          </Pressable>
          <Text style={{ color: colors.muted }}>
            {player.repeatMode === 'one' ? tr('Repeat one') : player.repeatMode === 'all' ? tr('Repeat all') : tr('Repeat off')}
          </Text>
        </View>
      </View>
      {pickerTrack ? <PlaylistPicker tracks={[pickerTrack]} onClose={() => setPickerTrack(null)} /> : null}

      <AppModal transparent animationType="fade" visible={menuOpen} onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setMenuOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setViewerOpen(true);
              }}
              style={styles.sheetRow}>
              <Text style={{ color: colors.text, fontSize: 16 }}>{tr('View album art')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                void changeArt();
              }}
              style={styles.sheetRow}>
              <Text style={{ color: colors.text, fontSize: 16 }}>{tr('Change album art')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                MusicLibrary?.hideTrackArtwork?.(track.id);
                forgetTrackArtwork(track.id);
              }}
              style={styles.sheetRow}>
              <Text style={{ color: colors.text, fontSize: 16 }}>{tr('Delete album art')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                setTapMenuOpen(true);
              }}
              style={styles.sheetRow}>
              <Text style={{ color: colors.text, fontSize: 16 }}>{tr('When I tap on Album art...')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </AppModal>

      <AppModal transparent animationType="fade" visible={tapMenuOpen} onRequestClose={() => setTapMenuOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setTapMenuOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            {TAP_OPTIONS.map((option) => (
              <Pressable
                key={option.id}
                onPress={() => {
                  void setAlbumArtTap(option.id);
                  setTapMenuOpen(false);
                }}
                style={styles.sheetRow}>
                <Text style={{ color: albumArtTap === option.id ? colors.accent : colors.text, fontSize: 16 }}>{tr(option.label)}</Text>
                {albumArtTap === option.id ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </AppModal>

      <AppModal visible={viewerOpen} animationType="fade" onRequestClose={() => setViewerOpen(false)}>
        <View style={[styles.viewer, { backgroundColor: '#000' }]}>
          <Artwork
            uri={track.artworkUri}
            trackId={track.id}
            size={viewerSize}
            radius={0}
            fit={{ width: width - 32, height: height - 200 }}
          />
          <View style={styles.viewerActions}>
            <Pressable onPress={() => void saveArt()} style={[styles.chip, { backgroundColor: colors.accent }]}>
              <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Save to gallery')}</Text>
            </Pressable>
            <Pressable onPress={() => setViewerOpen(false)} style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Close')}</Text>
            </Pressable>
          </View>
        </View>
      </AppModal>

      <AppModal transparent animationType="fade" visible={lyrics != null} onRequestClose={() => setLyrics(null)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setLyrics(null)}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, maxHeight: '70%', paddingBottom: insets.bottom + 20 }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{tr('Lyrics')}</Text>
            <ScrollView>
              <Text style={{ color: colors.text, lineHeight: 22 }}>{lyrics || tr('No lyrics found in this song.')}</Text>
            </ScrollView>
          </View>
        </Pressable>
      </AppModal>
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
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  artArea: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueName: {
    flex: 1,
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
    direction: 'ltr',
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
    flexWrap: 'wrap',
    gap: 8,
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
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 4 },
  sheetRow: { paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  viewer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  viewerActions: { flexDirection: 'row', gap: 12 },
  chip: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
});
