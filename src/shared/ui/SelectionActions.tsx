import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library/legacy';
import { useState } from 'react';
import { Alert, Modal, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteTracks } from '@/core/db/libraryRepo';
import { exportTracksAsM3u, shareSongFiles } from '@/features/library/playlistExport';
import { formatCount } from '@/core/format';
import { sortSongs } from '@/core/songSort';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

import { PlaylistPicker } from './PlaylistPicker';
import { SpeedPitchDialog } from './SpeedPitchDialog';

type Props = {
  tracks: Track[];
  onRemove?: (track: Track) => Promise<void>;
  // Closes the menu but keeps the songs selected.
  onClose: () => void;
  // Closes the menu and leaves selection mode.
  onDone: () => void;
};

type IconName = keyof typeof Ionicons.glyphMap;

function toast(message: string) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  }
}

function play(tracks: Track[], shuffle: boolean) {
  void usePlayerStore.getState().playCollection({
    tracks,
    startIndex: shuffle ? Math.floor(Math.random() * tracks.length) : 0,
    name: 'Selected songs',
    sourceType: 'custom',
    resumeIfSameSource: false,
    shuffle,
  });
}

function advancedShuffle(tracks: Track[]) {
  play(
    sortSongs(tracks, 'advancedShuffle', false, Date.now()).map((entry) => entry.track),
    false,
  );
}

async function deletePermanently(tracks: Track[]) {
  const ids = tracks.map((track) => track.id);
  try {
    if (Platform.OS === 'android' && Number(Platform.Version) < 30) {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
    }
    // Android 11 and newer show a second, system-owned confirmation here.
    await MediaLibrary.deleteAssetsAsync(ids);
  } catch {
    toast('Nothing was deleted');
    return false;
  }
  usePlayerStore.getState().removeTracks(ids);
  await deleteTracks(ids);
  await useLibraryStore.getState().refresh();
  toast(`Deleted ${formatCount(ids.length, 'song')}`);
  return true;
}

export function SelectionActions({ tracks, onRemove, onClose, onDone }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const setTracksFavorite = useLibraryStore((state) => state.setTracksFavorite);
  const [dialog, setDialog] = useState<'menu' | 'playlist' | 'speed'>('menu');
  const count = formatCount(tracks.length, 'song');

  if (dialog === 'playlist') {
    return <PlaylistPicker tracks={tracks} onClose={onDone} />;
  }
  if (dialog === 'speed') {
    return (
      <SpeedPitchDialog
        onPlay={() => {
          play(tracks, false);
          onDone();
        }}
        onClose={onClose}
      />
    );
  }

  const favorite = (value: boolean) => {
    void setTracksFavorite(tracks.map((track) => track.id), value).then(() =>
      toast(`${value ? 'Added' : 'Removed'} ${count} ${value ? 'to' : 'from'} favourites`),
    );
    onDone();
  };

  const actions: { label: string; icon: IconName; danger?: boolean; onPress: () => void }[] = [
    { label: 'Play', icon: 'play', onPress: () => { play(tracks, false); onDone(); } },
    { label: 'Shuffle & play', icon: 'shuffle', onPress: () => { play(tracks, true); onDone(); } },
    { label: 'Advanced shuffle', icon: 'sparkles', onPress: () => { advancedShuffle(tracks); onDone(); } },
    { label: 'Add to playlist', icon: 'add-circle-outline', onPress: () => setDialog('playlist') },
    { label: 'Add to favourites', icon: 'heart', onPress: () => favorite(true) },
    { label: 'Remove from favourites', icon: 'heart-dislike-outline', onPress: () => favorite(false) },
    { label: 'Play speed & pitch', icon: 'speedometer-outline', onPress: () => setDialog('speed') },
    {
      label: 'Share',
      icon: 'share-social-outline',
      onPress: () => {
        if (!shareSongFiles(tracks)) {
          toast('Rebuild the app to enable sharing');
          return;
        }
        onDone();
      },
    },
    {
      label: 'Export as .M3U',
      icon: 'document-outline',
      onPress: () => {
        if (!exportTracksAsM3u(tracks)) {
          toast('Rebuild the app to export a playlist');
          return;
        }
        onDone();
      },
    },
    ...(onRemove
      ? [
          {
            label: 'Remove from this playlist',
            icon: 'remove-circle-outline' as const,
            onPress: () => {
              void (async () => {
                for (const track of tracks) {
                  await onRemove(track);
                }
              })();
              onDone();
            },
          },
        ]
      : []),
    {
      label: 'Delete permanently',
      icon: 'trash',
      danger: true,
      onPress: () =>
        Alert.alert(
          'Delete permanently?',
          `Do you really want to delete ${count} from this device? This cannot be undone.`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => void deletePermanently(tracks).then((deleted) => (deleted ? onDone() : onClose())),
            },
          ],
        ),
    },
  ];

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={styles.dismiss} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 8 }]}>
          <Text style={[styles.title, { color: colors.text }]}>{count} selected</Text>
          <ScrollView>
            {actions.map((action) => {
              const color = action.danger ? colors.danger : colors.text;
              return (
                <Pressable key={action.label} onPress={action.onPress} style={styles.action}>
                  <Ionicons name={action.icon} size={20} color={color} />
                  <Text style={{ color, fontSize: 16 }}>{action.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  dismiss: { flex: 1 },
  sheet: {
    maxHeight: '80%',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
});
