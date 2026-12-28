import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, ToastAndroid, View } from 'react-native';

import { addTracksToPlaylist, createPlaylist, getPlaylistIdsWithTracks } from '@/core/db/playlistRepo';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

type Props = {
tracks: Track[];
onClose: () => void;
// Renders inside the current screen, which keeps the picker visible over the lock screen.
inline?: boolean;
};

export function PlaylistPicker({ tracks, onClose, inline = false }: Props) {
const { tr, count } = useI18n();
const { colors, onAccent } = useAppTheme();
const playlists = useLibraryStore((state) => state.playlists);
const refresh = useLibraryStore((state) => state.refresh);
const [name, setName] = useState('');
const [containing, setContaining] = useState<string[]>([]);
const [saving, setSaving] = useState(false);

const trackIds = tracks.map((track) => track.id);
const trackKey = trackIds.join(',');

useEffect(() => {
  void getPlaylistIdsWithTracks(trackKey.split(',')).then(setContaining);
}, [trackKey]);

const addTo = async (playlistId: string, playlistName: string) => {
  await addTracksToPlaylist(playlistId, trackIds);
  await refresh();
  if (Platform.OS === 'android') {
    ToastAndroid.show(tr('Added to {name}', { name: playlistName }), ToastAndroid.SHORT);
  }
  onClose();
};

const createAndAdd = async () => {
  if (saving || !name.trim()) {
    return;
  }
  setSaving(true);
  const playlist = await createPlaylist(name);
  await addTo(playlist.id, playlist.name);
};

  // The dialog sits near the top so the keyboard never covers it.
  const content = (
    <View style={[styles.backdrop, inline ? styles.inline : null, { backgroundColor: colors.overlay }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={tr('Close')} />
      <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.text }]}>{tr('Add to playlist')}</Text>
        <Text numberOfLines={1} style={{ color: colors.muted }}>
          {tracks.length === 1 ? tracks[0].title : count(tracks.length, 'song')}
        </Text>
        <View style={styles.createRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => void createAndAdd()}
            placeholder={tr('New playlist name')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
          />
          <Pressable
            onPress={() => void createAndAdd()}
            style={[styles.create, { backgroundColor: colors.accent, opacity: name.trim() ? 1 : 0.5 }]}>
            <Text style={{ color: onAccent, fontWeight: '700' }}>{tr('Create')}</Text>
          </Pressable>
        </View>
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {playlists.length === 0 ? (
            <Text style={{ color: colors.muted, paddingVertical: 12 }}>{tr('No playlists yet.')}</Text>
          ) : null}
          {playlists.map((playlist) => {
            const added = containing.includes(playlist.id);
            return (
              <Pressable
                key={playlist.id}
                disabled={added}
                onPress={() => void addTo(playlist.id, playlist.name)}
                style={styles.row}>
                <Ionicons name={added ? 'checkmark-circle' : 'add-circle-outline'} size={22} color={colors.accent} />
                <Text numberOfLines={1} style={[styles.rowName, { color: colors.text }]}>
                  {playlist.name}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {added ? tr('Added') : count(playlist.trackCount, 'song')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );

  if (inline) {
    return content;
  }

  return (
    <AppModal transparent animationType="fade" visible onRequestClose={onClose}>
      {content}
    </AppModal>
  );
}

const styles = StyleSheet.create({
  inline: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
  },
  backdrop: {
    flex: 1,
    paddingTop: 80,
    paddingHorizontal: 20,
  },
  dialog: {
    borderRadius: 20,
    padding: 20,
    gap: 8,
    maxHeight: '60%',
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
  },
  createRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  input: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  create: {
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  rowName: {
    flex: 1,
    fontSize: 16,
  },
});
