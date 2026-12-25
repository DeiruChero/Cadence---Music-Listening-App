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
      {controls.albumArt && artworkUri ? (
        <Image source={{ uri: artworkUri }} style={styles.backdrop} contentFit="cover" />
      ) : null}
      <View style={styles.scrim}>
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
        <View style={styles.row}>
          {controls.favorite ? <PreviewButton label={favorite ? '♥' : '♡'} color={text} /> : null}
          {controls.seekButtons ? <PreviewButton label="-10" color={text} /> : null}
          <PreviewButton label="⏮" color={text} />
          <PreviewButton label={playing ? '❚❚' : '▶'} color={text} />
          <PreviewButton label="⏭" color={text} />
          {controls.seekButtons ? <PreviewButton label="+10" color={text} /> : null}
          {controls.addToPlaylists ? <PreviewButton label="☰" color={text} /> : null}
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
      </View>
    </View>
  );
}

function PreviewButton({ label, color }: { label: string; color: string }) {
  return (
    <Pressable style={styles.button}>
      <Text style={{ color, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 24,
    overflow: 'hidden',
    minHeight: 148,
  },
  backdrop: { ...StyleSheet.absoluteFill },
  scrim: { padding: 12, gap: 10, backgroundColor: 'rgba(16,20,24,0.28)' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  art: { width: 56, height: 56, borderRadius: 16 },
  artFallback: { backgroundColor: 'rgba(255,255,255,0.12)' },
  meta: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700' },
  queue: { gap: 2 },
  row: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 8 },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
});
