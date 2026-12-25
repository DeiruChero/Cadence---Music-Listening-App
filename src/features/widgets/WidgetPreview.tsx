import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WidgetControls } from '@/core/types';

type Props = {
  title: string;
  artist: string;
  playing: boolean;
  favorite: boolean;
  artworkUri: string | null;
  background: string;
  text: string;
  muted: string;
  controls: WidgetControls;
  queueLines: string[];
  showQueue: boolean;
};

export function WidgetPreview({
  title,
  artist,
  playing,
  favorite,
  artworkUri,
  background,
  text,
  muted,
  controls,
  queueLines,
  showQueue,
}: Props) {
  return (
    <View style={[styles.card, { backgroundColor: background }]}>
      <View style={styles.top}>
        {controls.albumArt ? (
          artworkUri ? (
            <Image source={{ uri: artworkUri }} style={styles.art} contentFit="cover" />
          ) : (
            <View style={[styles.art, styles.artFallback]} />
          )
        ) : null}
        <View style={styles.meta}>
          <Text numberOfLines={1} style={[styles.title, { color: text }]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={{ color: muted }}>
            {artist}
          </Text>
        </View>
      </View>
      {showQueue ? (
        <View style={styles.queue}>
          {queueLines.map((line) => (
            <Text key={line} numberOfLines={1} style={{ color: muted, fontSize: 12 }}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
      <View style={styles.row}>
        {controls.seekButtons ? <PreviewButton label="-10" color={text} /> : null}
        <PreviewButton label="Prev" color={text} />
        <PreviewButton label={playing ? 'Pause' : 'Play'} color={text} />
        <PreviewButton label="Next" color={text} />
        {controls.seekButtons ? <PreviewButton label="+10" color={text} /> : null}
      </View>
      {controls.addToPlaylists || controls.favorite ? (
        <View style={styles.row}>
          {controls.addToPlaylists ? <PreviewButton label="Playlist" color={text} /> : null}
          {controls.favorite ? <PreviewButton label={favorite ? 'Liked' : 'Like'} color={text} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function PreviewButton({ label, color }: { label: string; color: string }) {
  return (
    <Pressable style={styles.button}>
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 12, borderRadius: 18, padding: 12, gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  art: { width: 56, height: 56, borderRadius: 10 },
  artFallback: { backgroundColor: 'rgba(255,255,255,0.12)' },
  meta: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700' },
  queue: { gap: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(127,127,127,0.22)',
  },
});
