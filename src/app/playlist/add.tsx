import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addTracksToPlaylist, getPlaylistTracks } from '@/core/db/playlistRepo';
import { useLibraryStore } from '@/features/library/libraryStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { Artwork } from '@/shared/ui/Artwork';
import { EmptyState } from '@/shared/ui/EmptyState';
import { KeyboardArea } from '@/shared/ui/KeyboardArea';

export default function AddSongsScreen() {
  const { tr, count, meta } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, onAccent } = useAppTheme();
  const tracks = useLibraryStore((state) => state.tracks);
  const refresh = useLibraryStore((state) => state.refresh);
  const [existing, setExisting] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      void getPlaylistTracks(id).then((current) => setExisting(new Set(current.map((track) => track.id))));
    }
  }, [id]);

  const needle = query.trim().toLowerCase();
  const visible = needle
    ? tracks.filter((track) =>
        [track.title, track.artist, track.album, track.filename].some((value) => value.toLowerCase().includes(needle)),
      )
    : tracks;
  const selectable = visible.filter((track) => !existing.has(track.id));
  const allSelected = selectable.length > 0 && selectable.every((track) => selected.has(track.id));

  const toggle = (trackId: string) => {
    const next = new Set(selected);
    if (!next.delete(trackId)) {
      next.add(trackId);
    }
    setSelected(next);
  };

  const toggleAll = () => {
    const next = new Set(selected);
    for (const track of selectable) {
      if (allSelected) {
        next.delete(track.id);
      } else {
        next.add(track.id);
      }
    }
    setSelected(next);
  };

  const save = async () => {
    if (!id || saving || selected.size === 0) {
      return;
    }
    setSaving(true);
    // Keep the library's order rather than the order of the taps.
    await addTracksToPlaylist(
      id,
      tracks.filter((track) => selected.has(track.id)).map((track) => track.id),
    );
    await refresh();
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <Stack.Screen options={{ title: tr('Add songs') }} />
      <KeyboardArea>
        <Pressable onPress={toggleAll} style={styles.selectAll}>
          <Ionicons name={allSelected ? 'checkbox' : 'square-outline'} size={22} color={colors.accent} />
          <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Select all')}</Text>
        </Pressable>
        {visible.length === 0 ? (
          <View style={styles.safe}>
            <EmptyState icon="search-outline" title={tr('No songs')} subtitle={tr('Try a different search.')} />
          </View>
        ) : (
          <FlatList
            style={styles.safe}
            keyboardShouldPersistTaps="handled"
            data={visible}
            keyExtractor={(item) => item.id}
            extraData={[selected, existing]}
            renderItem={({ item }) => {
              const added = existing.has(item.id);
              const checked = added || selected.has(item.id);
              return (
                <Pressable
                  disabled={added}
                  onPress={() => toggle(item.id)}
                  style={[styles.row, { opacity: added ? 0.5 : 1 }]}>
                  <Artwork uri={item.artworkUri} trackId={item.id} size={44} />
                  <View style={styles.meta}>
                    <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>
                      {added ? tr('Already in playlist') : meta(item.artist)}
                    </Text>
                  </View>
                  <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={colors.accent} />
                </Pressable>
              );
            }}
          />
        )}
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('Search songs')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
          />
          <Pressable
            onPress={() => void save()}
            style={[styles.add, { backgroundColor: colors.accent, opacity: selected.size ? 1 : 0.5 }]}>
            <Text style={{ color: onAccent, fontWeight: '800' }}>
              {selected.size ? tr('Add {count}', { count: count(selected.size, 'song') }) : tr('Add songs')}
            </Text>
          </Pressable>
        </View>
      </KeyboardArea>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  selectAll: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    padding: 12,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  add: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
