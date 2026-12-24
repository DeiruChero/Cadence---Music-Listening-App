import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getTrackById, updateTrackTags } from '@/core/db/libraryRepo';
import type { Track } from '@/core/types';
import { forgetTrackArtwork } from '@/features/library/artwork';
import { useLibraryStore } from '@/features/library/libraryStore';
import { loadTrackDetails } from '@/features/library/trackDetails';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { AlbumArtViewer } from '@/shared/ui/AlbumArtViewer';
import { Artwork } from '@/shared/ui/Artwork';
import MusicLibrary from '../../../modules/music-library';

export default function EditTrackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, onAccent } = useAppTheme();
  const refresh = useLibraryStore((state) => state.refresh);
  const replaceTrack = usePlayerStore((state) => state.replaceTrack);
  const [track, setTrack] = useState<Track | null>(null);
  const [title, setTitle] = useState('');
  const [album, setAlbum] = useState('');
  const [artist, setArtist] = useState('');
  const [composer, setComposer] = useState('');
  const [genre, setGenre] = useState('');
  const [trackNumber, setTrackNumber] = useState('');
  const [discNumber, setDiscNumber] = useState('');
  const [year, setYear] = useState('');
  const [comment, setComment] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [syncedLyrics, setSyncedLyrics] = useState('');
  const [artworkUri, setArtworkUri] = useState<string | null>(null);
  const [replaceArtwork, setReplaceArtwork] = useState(false);
  const [artworkDeleted, setArtworkDeleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const next = await getTrackById(id);
      const details = await loadTrackDetails(id);
      if (!next) return;
      setTrack(next);
      setTitle(details.title || next.title);
      setAlbum(details.album || next.album);
      setArtist(details.artist || next.artist);
      setComposer(details.composer || next.composer);
      setGenre(details.genre || next.genre);
      setTrackNumber(String(details.trackNumber || next.trackNumber || ''));
      setDiscNumber(details.discNumber ? String(details.discNumber) : '');
      setYear(String(details.year || next.year || ''));
      setComment(details.comment);
      setLyrics(details.lyrics);
      setSyncedLyrics(details.syncedLyrics);
    })();
  }, [id]);

  const pickArt = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (!uri || !track) return;
    setArtworkUri(uri);
    setArtworkDeleted(false);
    setReplaceArtwork(true);
  };

  const deleteArt = () => {
    if (!track) return;
    setArtworkUri(null);
    setArtworkDeleted(true);
    setReplaceArtwork(true);
  };

  const save = async () => {
    if (!track || saving) return;
    setSaving(true);
    try {
      if (replaceArtwork && artworkUri) {
        await MusicLibrary?.setCustomArtwork?.(track.id, artworkUri);
      } else if (artworkDeleted) {
        MusicLibrary?.hideTrackArtwork?.(track.id);
      }
      const payload = {
        title: title.trim() || track.title,
        album: album.trim() || track.album,
        artist: artist.trim() || track.artist,
        composer: composer.trim(),
        genre: genre.trim(),
        trackNumber: Number(trackNumber) || 0,
        discNumber: Number(discNumber) || 0,
        year: Number(year) || 0,
        comment: comment.trim(),
        lyrics,
        syncedLyrics,
        replaceArtwork: replaceArtwork && Boolean(artworkUri),
        artworkUri: artworkUri ?? '',
      };
      const result = await MusicLibrary?.writeTrackTags?.(track.id, JSON.stringify(payload));
      if (result && result !== 'ok') {
        Alert.alert('Could not save tags', result);
        return;
      }
      await updateTrackTags(track.id, payload);
      const updated = { ...track, ...payload };
      replaceTrack(updated);
      forgetTrackArtwork(track.id);
      await refresh();
      router.back();
    } finally {
      setSaving(false);
    }
  };

  if (!track) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <View style={styles.artRow}>
          <Pressable onPress={() => setViewerOpen(true)} accessibilityLabel="View image">
            <Artwork
              uri={artworkDeleted ? null : (artworkUri ?? track.artworkUri)}
              trackId={artworkUri || artworkDeleted ? undefined : track.id}
              size={96}
              radius={16}
            />
          </Pressable>
          <View style={styles.artActions}>
            <Pressable onPress={() => setViewerOpen(true)} style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>View image</Text>
            </Pressable>
            <Pressable onPress={() => void pickArt()} style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Change album art</Text>
            </Pressable>
            <Pressable onPress={deleteArt} style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete album art</Text>
            </Pressable>
          </View>
        </View>
        <Field label="Name" value={title} onChangeText={setTitle} colors={colors} />
        <Field label="Album" value={album} onChangeText={setAlbum} colors={colors} />
        <Field label="Artist" value={artist} onChangeText={setArtist} colors={colors} />
        <Field label="Composer" value={composer} onChangeText={setComposer} colors={colors} />
        <Field label="Genre" value={genre} onChangeText={setGenre} colors={colors} />
        <Field label="Track number" value={trackNumber} onChangeText={setTrackNumber} colors={colors} keyboard="number-pad" />
        <Field label="Disc number" value={discNumber} onChangeText={setDiscNumber} colors={colors} keyboard="number-pad" />
        <Field label="Year" value={year} onChangeText={setYear} colors={colors} keyboard="number-pad" />
        <Field label="Comment" value={comment} onChangeText={setComment} colors={colors} />
        <Field label="Lyrics" value={lyrics} onChangeText={setLyrics} colors={colors} multiline />
        <Field
          label="Synced lyrics"
          value={syncedLyrics}
          onChangeText={setSyncedLyrics}
          colors={colors}
          multiline
          placeholder="[00:12.000] First line"
        />
        <View style={styles.actions}>
          <Pressable onPress={() => router.back()} style={[styles.button, { backgroundColor: colors.card }]}>
            <Text style={{ color: colors.text, fontWeight: '800' }}>Cancel</Text>
          </Pressable>
          <Pressable onPress={() => void save()} style={[styles.button, { backgroundColor: colors.accent }]}>
            <Text style={{ color: onAccent, fontWeight: '800' }}>{saving ? 'Saving…' : 'Save'}</Text>
          </Pressable>
        </View>
      </ScrollView>
      <AlbumArtViewer
        visible={viewerOpen}
        uri={artworkDeleted ? null : (artworkUri ?? track.artworkUri)}
        trackId={artworkUri || artworkDeleted ? undefined : track.id}
        onClose={() => setViewerOpen(false)}
      />
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  colors,
  multiline,
  keyboard,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  colors: { text: string; muted: string; card: string };
  multiline?: boolean;
  keyboard?: 'number-pad';
  placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={{ color: colors.muted, fontWeight: '700' }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboard}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={[styles.input, { color: colors.text, backgroundColor: colors.card, minHeight: multiline ? 120 : 44 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 32 },
  artRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  artActions: { flex: 1, gap: 8 },
  chip: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  field: { gap: 6 },
  input: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: { flex: 1, borderRadius: 14, alignItems: 'center', paddingVertical: 12 },
});
