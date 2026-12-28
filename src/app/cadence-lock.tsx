import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AppState,
  BackHandler,
  DeviceEventEmitter,
  FlatList,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MusicLibrary from '../../modules/music-library';
import { sortSongs } from '@/core/songSort';
import type { Track } from '@/core/types';
import { loadTrackArtwork } from '@/features/library/artwork';
import { loadTrackDetails } from '@/features/library/trackDetails';
import { useLibraryStore } from '@/features/library/libraryStore';
import { DEFAULT_LIST_SORT, useSortStore } from '@/features/library/sortStore';
import { leaveLockScreenUi, setLockScreenShowing } from '@/features/lockscreen/lockScreenSync';
import { SeekBar } from '@/features/player/SeekBar';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useI18n } from '@/shared/hooks/useI18n';
import { PlaylistPicker } from '@/shared/ui/PlaylistPicker';

const QUEUE_ROW_HEIGHT = 58;

function formatLockDate(now: Date, locale: string) {
  if (locale !== 'en-US') {
    return now.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
  }
  const month = now.toLocaleString('en-US', { month: 'short' });
  const weekday = now.toLocaleString('en-US', { weekday: 'short' });
  return `${month} ${now.getDate()}, ${weekday}`;
}

function LockPress({
  onPress,
  children,
  style,
  label,
}: {
  onPress: () => void;
  children: ReactNode;
  style?: object;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [styles.press, style, pressed ? styles.pressed : null]}>
      {children}
    </Pressable>
  );
}

const QueueRow = memo(function QueueRow({
  track,
  active,
  onPress,
}: {
  track: Track;
  active: boolean;
  onPress: () => void;
}) {
  const { meta } = useI18n();
  return (
    <LockPress label={track.title} onPress={onPress} style={[styles.queueRow, active ? styles.queueRowActive : null]}>
      <Text style={[styles.queueTitle, active ? styles.queueTitleActive : null]} numberOfLines={1}>
        {track.title}
      </Text>
      <Text style={styles.queueMeta} numberOfLines={1}>
        {meta(track.artist)}
      </Text>
    </LockPress>
  );
});

const LockQueuePanel = memo(function LockQueuePanel({
  tracks,
  currentIndex,
  onBack,
  onPick,
  onPlayAll,
}: {
  tracks: Track[];
  currentIndex: number;
  onBack: () => void;
  onPick: (index: number) => void;
  onPlayAll: () => void;
}) {
  const { t, isRTL } = useI18n();
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = useMemo(() => {
    const rows = tracks.map((track, index) => ({ track, index }));
    if (!needle) {
      return rows;
    }
    return rows.filter(({ track }) =>
      [track.title, track.artist, track.album].some((value) => value.toLowerCase().includes(needle)),
    );
  }, [needle, tracks]);

  const renderItem = useCallback(
    ({ item }: { item: { track: Track; index: number } }) => (
      <QueueRow track={item.track} active={item.index === currentIndex} onPress={() => onPick(item.index)} />
    ),
    [currentIndex, onPick],
  );

  return (
    <SafeAreaView style={styles.queueSafe}>
      <View style={styles.queueTop}>
        <LockPress label={t('lockScreenBack')} onPress={onBack} style={styles.topButton}>
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={24} color="#F4F1EA" />
        </LockPress>
        <Text style={styles.queueHeading}>{t('lockScreenQueue')}</Text>
        <LockPress label={t('lockScreenPlayAll')} onPress={onPlayAll} style={styles.topButton}>
          <Ionicons name="play" size={24} color="#F4F1EA" />
        </LockPress>
      </View>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="rgba(244,241,234,0.7)" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('lockScreenSearchQueue')}
          placeholderTextColor="rgba(244,241,234,0.5)"
          style={styles.searchInput}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel={t('lockScreenClose')}>
            <Ionicons name="close-circle" size={20} color="rgba(244,241,234,0.7)" />
          </Pressable>
        ) : null}
      </View>
      <FlatList
        style={styles.queueList}
        data={visible}
        keyExtractor={(item) => `${item.track.id}-${item.index}`}
        renderItem={renderItem}
        extraData={currentIndex}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={14}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        getItemLayout={(_, index) => ({ length: QUEUE_ROW_HEIGHT, offset: QUEUE_ROW_HEIGHT * index, index })}
      />
    </SafeAreaView>
  );
});

export default function CadenceLockScreen() {
  const { t, tr, meta, locale } = useI18n();
  const tracks = usePlayerStore((state) => state.tracks);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const positionMs = usePlayerStore((state) => state.positionMs);
  const durationMs = usePlayerStore((state) => state.durationMs);
  const seekTo = usePlayerStore((state) => state.seekTo);
  const seekBy = usePlayerStore((state) => state.seekBy);
  const skipTo = usePlayerStore((state) => state.skipTo);
  const playCollection = usePlayerStore((state) => state.playCollection);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const settings = useSettingsStore();
  const libraryTracks = useLibraryStore((state) => state.tracks);
  const favoriteIds = useLibraryStore((state) => state.favoriteIds);
  const toggleTrackFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const hydrateSort = useSortStore((state) => state.hydrate);
  const songSort = useSortStore((state) => state.lists.songs ?? DEFAULT_LIST_SORT);
  const track = tracks[currentIndex] ?? null;
  const [loaded, setLoaded] = useState<{ id: string; artworkUri: string | null; lyrics: string | null } | null>(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [playlistTrack, setPlaylistTrack] = useState<Track | null>(null);
  const pickerOpen = playlistTrack !== null;
  const [now, setNow] = useState(() => new Date());
  const artworkUri = track && loaded?.id === track.id ? loaded.artworkUri : null;
  const lyrics = track && loaded?.id === track.id ? loaded.lyrics : null;
  const favorite = track ? favoriteIds.has(track.id) : false;

  useEffect(() => {
    void hydrateSort();
  }, [hydrateSort]);

  useEffect(() => {
    setLockScreenShowing(true);
    MusicLibrary?.setLockScreenWindow?.(settings.lockScreenKeepAwake, true);
    if (settings.lockScreenHideIfUnlocked && MusicLibrary?.isKeyguardLocked?.() === false) {
      leaveLockScreenUi();
    }
    return () => {
      setLockScreenShowing(false);
      MusicLibrary?.setLockScreenWindow?.(false, false);
    };
  }, [settings.lockScreenHideIfUnlocked, settings.lockScreenKeepAwake]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!track) {
      return;
    }
    let alive = true;
    void Promise.all([loadTrackArtwork(track.id, track.artworkUri), loadTrackDetails(track.id)]).then(
      ([nextArtwork, details]) => {
        if (alive) {
          setLoaded({
            id: track.id,
            artworkUri: nextArtwork,
            lyrics: details.lyrics.trim() || details.syncedLyrics.trim() || null,
          });
        }
      },
    );
    return () => {
      alive = false;
    };
  }, [track]);

  useEffect(() => {
    if (settings.lockScreenKeepAwake) {
      void activateKeepAwakeAsync('cadence-lock');
    } else {
      void deactivateKeepAwake('cadence-lock').catch(() => undefined);
    }
    return () => {
      void deactivateKeepAwake('cadence-lock').catch(() => undefined);
    };
  }, [settings.lockScreenKeepAwake]);

  useEffect(() => {
    const keepLyrics = showLyrics && settings.lockScreenLyricsKeepAwake;
    if (keepLyrics) {
      void activateKeepAwakeAsync('cadence-lock-lyrics');
    } else {
      void deactivateKeepAwake('cadence-lock-lyrics').catch(() => undefined);
    }
    return () => {
      void deactivateKeepAwake('cadence-lock-lyrics').catch(() => undefined);
    };
  }, [settings.lockScreenLyricsKeepAwake, showLyrics]);

  const closeLockScreen = () => {
    const locked = MusicLibrary?.isKeyguardLocked?.() ?? true;
    leaveLockScreenUi();
    if (locked) {
      setTimeout(() => {
        MusicLibrary?.dismissLockScreen?.();
      }, 80);
    }
  };

  const closeQueue = useCallback(() => setQueueOpen(false), []);
  const pickQueueTrack = useCallback(
    (index: number) => {
      skipTo(index);
    },
    [skipTo],
  );
  const playAllQueue = useCallback(() => {
    const ordered = sortSongs(libraryTracks, songSort.sort, songSort.reversed, songSort.seed).map((entry) => entry.track);
    if (ordered.length === 0) {
      return;
    }
    void playCollection({
      tracks: ordered,
      startIndex: 0,
      name: 'All songs',
      sourceType: 'songs',
      resumeIfSameSource: false,
    });
  }, [libraryTracks, playCollection, songSort.reversed, songSort.seed, songSort.sort]);

  useEffect(() => {
    const leaveIfDeviceUnlocked = () => {
      if (!settings.lockScreenHideIfUnlocked) {
        return;
      }
      if (MusicLibrary?.isKeyguardLocked?.() === false) {
        leaveLockScreenUi();
      }
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pickerOpen) {
        setPlaylistTrack(null);
        return true;
      }
      if (queueOpen) {
        setQueueOpen(false);
        return true;
      }
      const locked = MusicLibrary?.isKeyguardLocked?.() ?? true;
      leaveLockScreenUi();
      if (locked) {
        setTimeout(() => {
          MusicLibrary?.dismissLockScreen?.();
        }, 80);
      }
      return true;
    });
    const unlock = DeviceEventEmitter.addListener('CadenceDeviceUnlocked', leaveIfDeviceUnlocked);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        leaveIfDeviceUnlocked();
      }
    });
    return () => {
      subscription.remove();
      unlock.remove();
      appState.remove();
    };
  }, [pickerOpen, queueOpen, settings.lockScreenHideIfUnlocked]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          !queueOpen &&
          !pickerOpen &&
          settings.lockScreenSwipeTracks &&
          Math.abs(gesture.dy) > 24 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_, gesture) => {
          if (!settings.lockScreenSwipeTracks) return;
          if (gesture.dy < -60) next();
          if (gesture.dy > 60) previous();
        },
      }),
    [next, pickerOpen, previous, queueOpen, settings.lockScreenSwipeTracks],
  );

  const background =
    settings.lockScreenBackground === 'wallpaper' && settings.lockScreenWallpaperUri
      ? settings.lockScreenWallpaperUri
      : settings.lockScreenBackground === 'album'
        ? artworkUri
        : null;

  return (
    <View style={styles.root} {...pan.panHandlers}>
      {background ? <Image source={{ uri: background }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      <View style={[styles.scrim, { backgroundColor: background ? 'rgba(0,0,0,0.42)' : '#000000' }]} />
      {queueOpen ? (
        <KeyboardAvoidingView style={styles.queueOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <LockQueuePanel
            tracks={tracks}
            currentIndex={currentIndex}
            onBack={closeQueue}
            onPick={pickQueueTrack}
            onPlayAll={playAllQueue}
          />
        </KeyboardAvoidingView>
      ) : (
        <SafeAreaView style={styles.safe}>
          <View style={styles.top}>
            {settings.lockScreenShowQueueLyrics ? (
              <LockPress label={t('lockScreenQueue')} onPress={() => setQueueOpen(true)} style={styles.topButton}>
                <Ionicons name="list" size={24} color="#F4F1EA" />
              </LockPress>
            ) : (
              <View style={styles.topButton} />
            )}
            <View style={styles.clock}>
              <Text style={styles.time}>{now.toLocaleTimeString(locale === 'en-US' ? [] : locale, { hour: 'numeric', minute: '2-digit' })}</Text>
              <Text style={styles.date}>{formatLockDate(now, locale)}</Text>
            </View>
            {settings.lockScreenShowQueueLyrics ? (
              <LockPress label={t('lockScreenLyrics')} onPress={() => setShowLyrics((value) => !value)} style={styles.topButton}>
                <Ionicons name="musical-notes" size={24} color="#F4F1EA" />
              </LockPress>
            ) : (
              <View style={styles.topButton} />
            )}
          </View>

          <View style={styles.center}>
            {showLyrics && settings.lockScreenShowQueueLyrics ? (
              <ScrollView style={styles.lyrics}>
                <Text style={styles.lyricsText}>{lyrics ?? tr('No lyrics found in this song.')}</Text>
              </ScrollView>
            ) : (
              <>
                <Text style={styles.title}>{track?.title ?? tr('Nothing playing')}</Text>
                <Text style={styles.meta}>{track ? meta(track.artist) : 'Cadence'}</Text>
                <Text style={styles.meta}>{track ? meta(track.album) : ''}</Text>
              </>
            )}
          </View>

          <SeekBar positionMs={positionMs} durationMs={durationMs} onSeek={(value) => void seekTo(value)} />

          <View style={styles.controls}>
            <LockPress
              label={t('addRemoveFavourite')}
              onPress={() => {
                if (track) void toggleTrackFavorite(track.id);
              }}
              style={styles.control}>
              <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={26} color={favorite ? '#E2A14A' : '#F4F1EA'} />
            </LockPress>
            {settings.lockScreenSeekButtons ? (
              <LockPress label={tr('Rewind')} onPress={() => void seekBy(-10000)} style={styles.control}>
                <Ionicons name="play-back" size={26} color="#F4F1EA" />
              </LockPress>
            ) : null}
            <LockPress label={tr('Previous')} onPress={() => previous()} style={styles.control}>
              <Ionicons name="play-skip-back" size={28} color="#F4F1EA" />
            </LockPress>
            <LockPress label={isPlaying ? tr('Pause') : tr('Play')} onPress={() => togglePlay()} style={styles.play}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#101418" />
            </LockPress>
            <LockPress label={tr('Next')} onPress={() => next()} style={styles.control}>
              <Ionicons name="play-skip-forward" size={28} color="#F4F1EA" />
            </LockPress>
            {settings.lockScreenSeekButtons ? (
              <LockPress label={tr('Fast forward')} onPress={() => void seekBy(10000)} style={styles.control}>
                <Ionicons name="play-forward" size={26} color="#F4F1EA" />
              </LockPress>
            ) : null}
            {settings.lockScreenPlaylistInsteadOfClose && isPlaying && track ? (
              <LockPress label={tr('Add to playlist')} onPress={() => setPlaylistTrack(track)} style={styles.control}>
                <Ionicons name="add-circle-outline" size={28} color="#F4F1EA" />
              </LockPress>
            ) : (
              <LockPress label={t('lockScreenCloseHint')} onPress={closeLockScreen} style={styles.control}>
                <Ionicons name="close" size={28} color="#F4F1EA" />
              </LockPress>
            )}
          </View>

          <View style={styles.brand}>
            <Image source={require('../../assets/images/icon.png')} style={styles.brandIcon} contentFit="cover" />
            <Text style={styles.brandText}>#Cadence</Text>
          </View>
        </SafeAreaView>
      )}
      {playlistTrack ? (
        <PlaylistPicker inline tracks={[playlistTrack]} onClose={() => setPlaylistTrack(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  scrim: { ...StyleSheet.absoluteFill },
  safe: { flex: 1, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 10 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  clock: { flex: 1, alignItems: 'center' },
  time: { color: '#F4F1EA', fontSize: 28, fontWeight: '800' },
  date: { color: 'rgba(244,241,234,0.55)', fontSize: 13, marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', paddingVertical: 12 },
  title: { color: '#F4F1EA', fontSize: 30, fontWeight: '800', textAlign: 'center' },
  meta: { color: '#C9C2B6', fontSize: 15, fontWeight: '400', textAlign: 'center', marginTop: 4 },
  lyrics: { maxHeight: 220 },
  lyricsText: { color: '#F4F1EA', lineHeight: 22, textAlign: 'center' },
  controls: { direction: 'ltr', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  control: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  play: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#E2A14A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 },
  brandIcon: { width: 22, height: 22, borderRadius: 6 },
  brandText: { color: '#F4F1EA', fontWeight: '700', fontSize: 14 },
  press: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.55, transform: [{ scale: 0.9 }] },
  queueOverlay: { flex: 1, backgroundColor: 'transparent' },
  queueSafe: { flex: 1, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, backgroundColor: 'transparent' },
  queueList: { flex: 1, backgroundColor: 'transparent' },
  queueTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  queueHeading: { color: '#F4F1EA', fontSize: 18, fontWeight: '800' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(16,20,24,0.45)',
  },
  searchInput: { flex: 1, color: '#F4F1EA', paddingVertical: 10, fontSize: 15 },
  queueRow: { height: QUEUE_ROW_HEIGHT, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'flex-start' },
  queueRowActive: { backgroundColor: 'rgba(226,161,74,0.18)', borderRadius: 12 },
  queueTitle: { color: '#F4F1EA', fontWeight: '700' },
  queueTitleActive: { color: '#E2A14A' },
  queueMeta: { color: '#C9C2B6', marginTop: 2 },
});
