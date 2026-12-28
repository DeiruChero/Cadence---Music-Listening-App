import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { WidgetControls } from '@/core/types';
import { useI18n } from '@/shared/hooks/useI18n';

export type WidgetPreviewQueueItem = {
  number: number;
  title: string;
  artist: string;
  duration: string;
  current: boolean;
};

type Props = {
  title: string;
  artist: string;
  playing: boolean;
  favorite: boolean;
  artworkUri: string | null;
  background: string;
  text: string;
  muted: string;
  accent: string;
  controls: WidgetControls;
  queueItems: WidgetPreviewQueueItem[];
  queueHeading: string;
  showQueue: boolean;
};

type IconName = ComponentProps<typeof MaterialIcons>['name'];

export function WidgetPreview({
  title,
  artist,
  playing,
  favorite,
  artworkUri,
  background,
  text,
  muted,
  accent,
  controls,
  queueItems,
  queueHeading,
  showQueue,
}: Props) {
  const { tr } = useI18n();
  const chip = text === '#1B1F24' ? 'rgba(27,31,36,0.08)' : 'rgba(255,255,255,0.12)';
  const icon = (name: IconName, color = text) => (
    <View style={styles.control}>
      <MaterialIcons name={name} size={24} color={color} />
    </View>
  );

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, styles.player, { backgroundColor: background }]}>
        {controls.albumArt ? (
          artworkUri ? (
            <Image source={{ uri: artworkUri }} style={styles.art} contentFit="cover" />
          ) : (
            <View style={[styles.art, styles.center, { backgroundColor: chip }]}>
              <MaterialIcons name="music-note" size={32} color={muted} />
            </View>
          )
        ) : null}
        <View style={styles.meta}>
          <Text numberOfLines={1} style={[styles.title, { color: text }]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={{ color: muted, fontSize: 13 }}>
            {artist}
          </Text>
          <View style={styles.row}>
            {controls.favorite ? icon(favorite ? 'favorite' : 'favorite-border', favorite ? accent : text) : null}
            {controls.seekButtons ? icon('replay-10') : null}
            {icon('skip-previous')}
            <View style={styles.play}>
              <MaterialIcons name={playing ? 'pause' : 'play-arrow'} size={30} color={accent} />
            </View>
            {icon('skip-next')}
            {controls.seekButtons ? icon('forward-10') : null}
            {controls.addToPlaylists ? icon('playlist-add') : null}
          </View>
        </View>
      </View>
      {showQueue ? (
        <View style={[styles.card, styles.queue, { backgroundColor: background }]}>
          <Text style={[styles.heading, { color: muted }]}>{queueHeading}</Text>
          {queueItems.length === 0 ? (
            <Text style={[styles.heading, { color: muted }]}>{tr('Queue is empty')}</Text>
          ) : (
            queueItems.map((item) => (
              <View key={item.number} style={[styles.queueRow, item.current ? { backgroundColor: chip } : null]}>
                <View style={styles.number}>
                  {item.current ? (
                    <MaterialIcons name={playing ? 'music-note' : 'play-arrow'} size={18} color={accent} />
                  ) : (
                    <Text style={{ color: muted, fontSize: 12 }}>{item.number}</Text>
                  )}
                </View>
                <View style={styles.meta}>
                  <Text
                    numberOfLines={1}
                    style={{ color: item.current ? accent : text, fontSize: 14, fontWeight: item.current ? '700' : '400' }}>
                    {item.title}
                  </Text>
                  <Text numberOfLines={1} style={{ color: muted, fontSize: 12 }}>
                    {item.artist}
                  </Text>
                </View>
                <Text style={[styles.duration, { color: muted }]}>{item.duration}</Text>
              </View>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { direction: 'ltr', marginHorizontal: 16, marginBottom: 12, gap: 8 },
  card: { borderRadius: 22, padding: 12 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  art: { width: 80, height: 80, borderRadius: 14 },
  center: { alignItems: 'center', justifyContent: 'center' },
  meta: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  control: { flex: 1, maxWidth: 44, alignItems: 'center', justifyContent: 'center', height: 36 },
  play: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  queue: { padding: 10 },
  heading: { textAlign: 'center', fontSize: 13, fontWeight: '700', paddingVertical: 6 },
  queueRow: { flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 12 },
  number: { width: 34, alignItems: 'center' },
  duration: { fontSize: 12, width: 46, textAlign: 'right', paddingRight: 4 },
});
