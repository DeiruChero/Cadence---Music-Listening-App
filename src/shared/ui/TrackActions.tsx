import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exportTracksAsM3u, shareSongFiles } from '@/features/library/playlistExport';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { addTrackToPlaylist } from '@/core/db/playlistRepo';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

type Props = {
  track: Track | null;
  onClose: () => void;
  onRemove?: (track: Track) => Promise<void>;
};

export function TrackActions({ track, onClose, onRemove }: Props) {
  const { tr } = useI18n();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const playlists = useLibraryStore((state) => state.playlists);
  const refresh = useLibraryStore((state) => state.refresh);
  const playNext = usePlayerStore((state) => state.playNext);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const toggleFavorite = useLibraryStore((state) => state.toggleTrackFavorite);

  const favorite = useLibraryStore((state) => (track ? state.favoriteIds.has(track.id) : false));

  if (!track) {
    return null;
  }

  return (
    <AppModal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
          <Text style={[styles.title, { color: colors.text }]}>{track.title}</Text>
          {onRemove ? (
            <Action label={tr('Remove from this playlist')} onPress={() => void onRemove(track).then(onClose)} />
          ) : null}
          <Action label={tr('Share')} onPress={() => { shareSongFiles([track]); onClose(); }} />
          <Action label={tr('Export as .M3U')} onPress={() => { exportTracksAsM3u([track]); onClose(); }} />
          <Action
            label={tr('Song info')}
            onPress={() => {
              onClose();
              router.push({ pathname: '/track/info', params: { id: track.id } });
            }}
          />
          <Action label={tr('Play next')} onPress={() => void playNext(track).then(onClose)} />
          <Action label={tr('Add to queue')} onPress={() => void addToQueue(track).then(onClose)} />
          <Action
            label={favorite ? tr('Remove from favorites') : tr('Add to favorites')}
            onPress={() => void toggleFavorite(track.id).then(onClose)}
          />
          {playlists.map((playlist) => (
            <Action
              key={playlist.id}
              label={tr('Add to {name}', { name: playlist.name })}
              onPress={() =>
                void addTrackToPlaylist(playlist.id, track.id)
                  .then(refresh)
                  .then(onClose)
              }
            />
          ))}
        </Pressable>
      </Pressable>
    </AppModal>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={styles.action}>
      <Text style={{ color: colors.text, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  action: {
    paddingVertical: 12,
  },
});
