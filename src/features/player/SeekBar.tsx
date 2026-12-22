import { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  positionMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
};

export function SeekBar({ positionMs, durationMs, onSeek }: Props) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(1);
  const progress = durationMs > 0 ? Math.min(positionMs / durationMs, 1) : 0;

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return (
    <Pressable
      onLayout={onLayout}
      onPress={(event) => {
        const ratio = Math.min(Math.max(event.nativeEvent.locationX / width, 0), 1);
        onSeek(ratio * durationMs);
      }}
      style={styles.hit}>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    paddingVertical: 10,
  },
  track: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
  },
});
