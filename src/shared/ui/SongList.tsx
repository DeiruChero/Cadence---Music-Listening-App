import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SORT_FIELDS, SORT_MODES, sortSongs, type SongEntry, type SongSort } from '@/core/songSort';
import type { Track } from '@/core/types';
import { DEFAULT_LIST_SORT, useSortStore } from '@/features/library/sortStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

import { EmptyState } from './EmptyState';
import { SelectionActions } from './SelectionActions';
import { TrackActions } from './TrackActions';
import { TRACK_ROW_HEIGHT, TrackRow } from './TrackRow';

type Props = {
  listKey: string;
  tracks: Track[];
  // `ordered` is the whole list in the sorted order, ignoring the search text.
  onPlay: (ordered: Track[], index: number, entry: SongEntry) => void;
  showIndex?: boolean;
  showActions?: boolean;
  autoFocusSearch?: boolean;
  toolbar?: React.ReactNode;
  onRemove?: (track: Track) => Promise<void>;
};

export function SongList({
  listKey,
  tracks,
  onPlay,
  showIndex = false,
  showActions = true,
  autoFocusSearch = false,
  toolbar,
  onRemove,
}: Props) {
  const { tr } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const insets = useSafeAreaInsets();
  const hydrate = useSortStore((state) => state.hydrate);
  const update = useSortStore((state) => state.update);
  const { sort, reversed, seed } = useSortStore((state) => state.lists[listKey] ?? DEFAULT_LIST_SORT);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<Track | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionsOpen, setActionsOpen] = useState(false);
  const selecting = selectedIds.size > 0;

  const clearSelection = () => {
    setActionsOpen(false);
    setSelectedIds(new Set());
  };

  const toggleSelected = useCallback(
    (trackId: string) => {
      setSelectedIds((current) => {
        const next = new Set(current);
        if (!next.delete(trackId)) {
          next.add(trackId);
        }
        return next;
      });
    },
    [],
  );

  // Back leaves selection mode before it leaves the screen.
  useFocusEffect(
    useCallback(() => {
      if (!selecting) {
        return;
      }
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        setSelectedIds(new Set());
        return true;
      });
      return () => subscription.remove();
    }, [selecting]),
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const entries = useMemo(() => sortSongs(tracks, sort, reversed, seed), [tracks, sort, reversed, seed]);
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? entries.filter(({ track }) =>
        [track.title, track.artist, track.album, track.filename, track.composer, track.genre].some((value) =>
          value.toLowerCase().includes(needle),
        ),
      )
    : entries;

  // In list order, with a song listed only once even if the queue repeats it.
  const selectedTracks = [
    ...new Map(entries.filter(({ track }) => selectedIds.has(track.id)).map(({ track }) => [track.id, track])).values(),
  ];
  const allSelected = visible.length > 0 && visible.every(({ track }) => selectedIds.has(track.id));

  const chooseSort = (next: SongSort) => {
    const reshuffle = next === 'random' || next === 'advancedShuffle';
    update(listKey, { sort: next, reversed: false, ...(reshuffle ? { seed: seed + 1 } : {}) });
    setMenuOpen(false);
  };

  const playFromList = useCallback(
    (item: SongEntry) => {
      if (selecting) {
        toggleSelected(item.track.id);
        return;
      }
      onPlay(
        entries.map((entry) => entry.track),
        entries.indexOf(item),
        item,
      );
    },
    [entries, onPlay, selecting, toggleSelected],
  );

  const renderSong = useCallback(
    ({ item, index }: { item: SongEntry; index: number }) => (
      <TrackRow
        track={item.track}
        index={showIndex ? index : undefined}
        selected={selecting ? selectedIds.has(item.track.id) : undefined}
        onLongPress={() => toggleSelected(item.track.id)}
        onPress={() => playFromList(item)}
        onMore={showActions ? () => setSelected(item.track) : undefined}
      />
    ),
    [playFromList, selectedIds, selecting, showActions, showIndex, toggleSelected],
  );

  return (
    <View style={styles.wrap}>
      {selecting ? (
        <View style={styles.selectionBar}>
          <Pressable onPress={clearSelection} hitSlop={8} accessibilityLabel={tr('Cancel selection')}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={[styles.selectionCount, { color: colors.text }]}>{tr('{count} selected', { count: selectedIds.size })}</Text>
          <Pressable
            onPress={() => setSelectedIds(allSelected ? new Set() : new Set(visible.map(({ track }) => track.id)))}
            hitSlop={8}
            accessibilityLabel={tr('Select all')}>
            <Ionicons name={allSelected ? 'checkbox' : 'checkbox-outline'} size={24} color={colors.accent} />
          </Pressable>
          <Pressable onPress={() => setActionsOpen(true)} hitSlop={8} accessibilityLabel={tr('Selected song options')}>
            <Ionicons name="ellipsis-vertical" size={24} color={colors.text} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.toolbar}>
          {toolbar}
          <Pressable onPress={() => setMenuOpen(true)} style={[styles.sortButton, { backgroundColor: colors.card }]}>
            <Ionicons name="swap-vertical" size={16} color={colors.accent} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Sort songs')}</Text>
          </Pressable>
        </View>
      )}

      {visible.length === 0 ? (
        <View style={styles.wrap}>
          <EmptyState
            icon={needle ? 'search-outline' : 'musical-notes-outline'}
            title={needle ? tr('No matches') : tr('No songs')}
            subtitle={needle ? tr('Try a different song, artist, or album name.') : tr('This collection has no local songs.')}
          />
        </View>
      ) : (
        <FlatList
          style={styles.wrap}
          keyboardShouldPersistTaps="handled"
          data={visible}
          extraData={selectedIds}
          keyExtractor={(entry) => `${entry.track.id}-${entry.sourceIndex}`}
          renderItem={renderSong}
          initialNumToRender={16}
          maxToRenderPerBatch={12}
          windowSize={8}
          removeClippedSubviews
          getItemLayout={(_, index) => ({ length: TRACK_ROW_HEIGHT, offset: TRACK_ROW_HEIGHT * index, index })}
        />
      )}

      <View style={[styles.searchBar, { borderTopColor: colors.border }]}>
        <TextInput
          autoFocus={autoFocusSearch}
          value={query}
          onChangeText={setQuery}
          placeholder={tr('Search songs, artists, albums')}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel={tr('Clear search')}>
            <Ionicons name="close-circle" size={22} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <AppModal transparent animationType="fade" visible={menuOpen} onRequestClose={() => setMenuOpen(false)}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <Pressable style={styles.dismiss} onPress={() => setMenuOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 8 }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{tr('Sort songs')}</Text>
            <ScrollView>
              <Pressable onPress={() => update(listKey, { reversed: !reversed })} style={styles.option}>
                <Text style={{ color: reversed ? colors.accent : colors.text, fontSize: 16 }}>{tr('Reverse order')}</Text>
                <Ionicons name={reversed ? 'checkbox' : 'square-outline'} size={20} color={colors.accent} />
              </Pressable>
              {SORT_MODES.map((option) => (
                <Pressable key={option.id} onPress={() => chooseSort(option.id)} style={styles.option}>
                  <Text style={{ color: sort === option.id ? colors.accent : colors.text, fontSize: 16 }}>
                    {tr(option.label)}
                  </Text>
                  {sort === option.id ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
                </Pressable>
              ))}
              {SORT_FIELDS.map((field) => (
                <View key={field.id} style={styles.option}>
                  <Text style={[styles.fieldLabel, { color: sort.startsWith(field.id) ? colors.accent : colors.text }]}>
                    {tr(field.label)}
                  </Text>
                  {(['Asc', 'Desc'] as const).map((direction) => {
                    const id = `${field.id}${direction}` as const;
                    const active = sort === id;
                    return (
                      <Pressable
                        key={direction}
                        onPress={() => chooseSort(id)}
                        accessibilityLabel={tr(direction === 'Asc' ? '{field} ascending' : '{field} descending', { field: tr(field.label) })}
                        style={[styles.direction, { backgroundColor: active ? colors.accent : colors.card }]}>
                        <Ionicons
                          name={direction === 'Asc' ? 'arrow-up' : 'arrow-down'}
                          size={14}
                          color={active ? onAccent : colors.text}
                        />
                        <Text style={{ color: active ? onAccent : colors.text, fontSize: 12 }}>{tr(direction)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </AppModal>

      {actionsOpen && selectedTracks.length > 0 ? (
        <SelectionActions
          tracks={selectedTracks}
          onRemove={onRemove}
          onClose={() => setActionsOpen(false)}
          onDone={clearSelection}
        />
      ) : null}

      <TrackActions track={selected} onClose={() => setSelected(null)} onRemove={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  selectionCount: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
  },
  backdrop: { flex: 1 },
  dismiss: { flex: 1 },
  sheet: {
    maxHeight: '75%',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  fieldLabel: {
    flex: 1,
    fontSize: 16,
  },
  direction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
