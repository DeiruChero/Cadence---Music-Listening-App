import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clearTrackHistory, getTrackById } from '@/core/db/libraryRepo';
import { formatDuration } from '@/core/format';
import type { Track } from '@/core/types';
import { useLibraryStore } from '@/features/library/libraryStore';
import { formatBytes, formatDate, loadTrackDetails, type TrackDetails } from '@/features/library/trackDetails';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AlbumArtViewer } from '@/shared/ui/AlbumArtViewer';
import { Artwork } from '@/shared/ui/Artwork';

export default function TrackInfoScreen() {
  const { tr, meta, locale } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, onAccent } = useAppTheme();
  const refresh = useLibraryStore((state) => state.refresh);
  const replaceTrack = usePlayerStore((state) => state.replaceTrack);
  const [track, setTrack] = useState<Track | null>(null);
  const [details, setDetails] = useState<TrackDetails | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    void (async () => {
      const next = await getTrackById(id);
      const nextDetails = await loadTrackDetails(id);
      if (!alive) return;
      setTrack(next);
      setDetails(nextDetails);
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (!track) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  const rows: [string, string][] = [
    ['Location', details?.location || `${track.folderPath}/${track.filename}`],
    ['Name', track.title],
    ['Album', meta(track.album)],
    ['Artist', meta(track.artist)],
    ['Composer', meta(track.composer)],
    ['Genre', meta(track.genre)],
    ['Track number', track.trackNumber ? String(track.trackNumber) : '—'],
    ['Disc number', details?.discNumber ? String(details.discNumber) : '—'],
    ['Year', track.year ? String(track.year) : '—'],
    ['Comment', details?.comment || '—'],
    ['Lyrics', details?.lyrics ? tr('Embedded') : tr('None')],
    ['Synced lyrics', details?.syncedLyrics ? tr('Embedded') : tr('None')],
    ['Duration', formatDuration(track.durationMs)],
    ['Bitrate', details?.bitrate ? `${Math.round(details.bitrate / 1000)} kbps` : '—'],
    ['Sample rate', details?.sampleRate ? `${details.sampleRate} Hz` : '—'],
    ['Bits per sample', details?.bitsPerSample ? String(details.bitsPerSample) : '—'],
    ['Format', tr(details?.format || '—')],
    ['Encoding', tr(details?.encoding || '—')],
    ['Channels', details?.channels ? String(details.channels) : '—'],
    ['Size', tr(formatBytes(details?.size ?? 0))],
    ['Date added', tr(formatDate(track.dateAdded, locale))],
    ['Date modified', tr(formatDate(track.dateModified, locale))],
    ['Last played', tr(formatDate(track.lastPlayedAt, locale))],
    ['Played', String(track.playCount)],
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.hero}>
          <Pressable onPress={() => setViewerOpen(true)} accessibilityLabel={tr('View image')}>
            <Artwork uri={track.artworkUri} trackId={track.id} size={88} radius={16} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>{track.title}</Text>
            <Text style={{ color: colors.muted }}>{meta(track.artist)}</Text>
          </View>
        </View>
        {rows.map(([label, value]) => (
          <View key={label} style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={{ color: colors.muted }}>{tr(label)}</Text>
            <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
          </View>
        ))}
        <Pressable
          onPress={() =>
            Alert.alert(tr('Clear playback history?'), tr('Play count and last played time for this song will be reset.'), [
              { text: tr('Cancel'), style: 'cancel' },
              {
                text: tr('Clear'),
                onPress: () => {
                  void clearTrackHistory(track.id).then(async () => {
                    const next = { ...track, playCount: 0, lastPlayedAt: null };
                    replaceTrack(next);
                    await refresh();
                    setTrack(next);
                    setDetails(await loadTrackDetails(track.id));
                  });
                },
              },
            ])
          }
          style={[styles.button, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{tr('Clear playback history')}</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/track/edit', params: { id: track.id } })}
          style={[styles.button, { backgroundColor: colors.accent }]}>
          <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Edit tags')}</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={[styles.button, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{tr('Cancel')}</Text>
        </Pressable>
      </ScrollView>
      <AlbumArtViewer visible={viewerOpen} uri={track.artworkUri} trackId={track.id} onClose={() => setViewerOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 8, paddingBottom: 32 },
  hero: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '800' },
  row: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4 },
  value: { fontSize: 15 },
  button: { borderRadius: 14, alignItems: 'center', paddingVertical: 12, marginTop: 6 },
});
