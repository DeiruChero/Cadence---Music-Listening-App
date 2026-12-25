import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, BackHandler, DeviceEventEmitter, FlatList, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MusicLibrary from '../../modules/music-library';
import { loadTrackArtwork } from '@/features/library/artwork';
import { loadTrackDetails } from '@/features/library/trackDetails';
import { useLibraryStore } from '@/features/library/libraryStore';
import { leaveLockScreenUi, setLockScreenShowing } from '@/features/lockscreen/lockScreenSync';
import { SeekBar } from '@/features/player/SeekBar';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useI18n } from '@/shared/hooks/useI18n';

function formatLockDate(now: Date) {
  const month = now.toLocaleString('en-US', { month: 'short' });
  const weekday = now.toLocaleString('en-US', { weekday: 'short' });
  return `(${month} ${now.getDate()}, ${weekday})`;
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

export default function CadenceLockScreen() {
  const { t } = useI18n();
  const player = usePlayerStore();
  const settings = useSettingsStore();
  const favoriteIds = useLibraryStore((state) => state.favoriteIds);
  const toggleTrackFavorite = useLibraryStore((state) => state.toggleTrackFavorite);
  const track = player.tracks[player.currentIndex] ?? null;
  const [loaded, setLoaded] = useState<{ id: string; artworkUri: string | null; lyrics: string | null } | null>(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const artworkUri = track && loaded?.id === track.id ? loaded.artworkUri : null;
  const lyrics = track && loaded?.id === track.id ? loaded.lyrics : null;
  const favorite = track ? favoriteIds.has(track.id) : false;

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
  }, [settings.lockScreenHideIfUnlocked]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          settings.lockScreenSwipeTracks && Math.abs(gesture.dy) > 24 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_, gesture) => {
          if (!settings.lockScreenSwipeTracks) return;
          if (gesture.dy < -60) player.next();
          if (gesture.dy > 60) player.previous();
        },
      }),
    [player, settings.lockScreenSwipeTracks],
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
      <View style={[styles.scrim, { backgroundColor: background ? 'rgba(0,0,0,0.55)' : '#000000' }]} />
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
            <Text style={styles.time}>
              {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </Text>
            <Text style={styles.date}>{formatLockDate(now)}</Text>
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
              <Text style={styles.lyricsText}>{lyrics ?? 'No lyrics found in this song.'}</Text>
            </ScrollView>
          ) : (
            <>
              <Text style={styles.title}>{track?.title ?? 'Nothing playing'}</Text>
              <Text style={styles.meta}>{track?.artist ?? 'Cadence'}</Text>
              <Text style={styles.meta}>{track?.album ?? ''}</Text>
            </>
          )}
        </View>

        <SeekBar
          positionMs={player.positionMs}
          durationMs={player.durationMs}
          onSeek={(value) => void player.seekTo(value)}
        />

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
            <LockPress label="Rewind" onPress={() => void player.seekBy(-10000)} style={styles.control}>
              <Ionicons name="play-back" size={26} color="#F4F1EA" />
            </LockPress>
          ) : null}
          <LockPress label="Previous" onPress={() => player.previous()} style={styles.control}>
            <Ionicons name="play-skip-back" size={28} color="#F4F1EA" />
          </LockPress>
          <LockPress label={player.isPlaying ? 'Pause' : 'Play'} onPress={() => player.togglePlay()} style={styles.play}>
            <Ionicons name={player.isPlaying ? 'pause' : 'play'} size={32} color="#101418" />
          </LockPress>
          <LockPress label="Next" onPress={() => player.next()} style={styles.control}>
            <Ionicons name="play-skip-forward" size={28} color="#F4F1EA" />
          </LockPress>
          {settings.lockScreenSeekButtons ? (
            <LockPress label="Fast forward" onPress={() => void player.seekBy(10000)} style={styles.control}>
              <Ionicons name="play-forward" size={26} color="#F4F1EA" />
            </LockPress>
          ) : null}
          <LockPress label={t('lockScreenCloseHint')} onPress={closeLockScreen} style={styles.control}>
            <Ionicons name="close" size={28} color="#F4F1EA" />
          </LockPress>
        </View>

        <View style={styles.brand}>
          <Image source={require('../../assets/images/icon.png')} style={styles.brandIcon} contentFit="cover" />
          <Text style={styles.brandText}>#Cadence</Text>
        </View>
      </SafeAreaView>

      <Modal visible={queueOpen} transparent animationType="fade" onRequestClose={() => setQueueOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setQueueOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>{t('lockScreenQueue')}</Text>
            <FlatList
              data={player.tracks}
              keyExtractor={(item, index) => `${item.id}-${index}`}
              renderItem={({ item, index }) => (
                <LockPress
                  label={item.title}
                  onPress={() => {
                    player.skipTo(index);
                    setQueueOpen(false);
                  }}
                  style={[styles.queueRow, index === player.currentIndex ? styles.queueRowActive : null]}>
                  <Text style={styles.queueTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.queueMeta} numberOfLines={1}>
                    {item.artist}
                  </Text>
                </LockPress>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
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
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '62%', backgroundColor: '#161B20', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16 },
  modalTitle: { color: '#E2A14A', fontWeight: '800', marginBottom: 10 },
  queueRow: { paddingVertical: 10, alignItems: 'flex-start' },
  queueRowActive: { opacity: 1 },
  queueTitle: { color: '#F4F1EA', fontWeight: '700' },
  queueMeta: { color: '#C9C2B6', marginTop: 2 },
});
