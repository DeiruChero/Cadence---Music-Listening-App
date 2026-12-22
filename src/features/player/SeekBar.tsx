import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  positionMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
};

export function SeekBar({ positionMs, durationMs, onSeek }: Props) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(1);
  const [dragMs, setDragMs] = useState<number | null>(null);
  const shownMs = dragMs ?? positionMs;
  const progress = durationMs > 0 ? Math.min(Math.max(shownMs / durationMs, 0), 1) : 0;

  const positionFromX = useMemo(
    () => (locationX: number) => {
      if (durationMs <= 0 || width <= 0) {
        return 0;
      }
      const ratio = Math.min(Math.max(locationX / width, 0), 1);
      return ratio * durationMs;
    },
    [durationMs, width],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const updateDrag = (locationX: number) => {
    setDragMs(positionFromX(locationX));
  };

  const finishDrag = (locationX: number) => {
    const next = positionFromX(locationX);
    setDragMs(null);
    onSeek(next);
  };

  return (
    <View
      onLayout={onLayout}
      onStartShouldSetResponder={() => durationMs > 0}
      onMoveShouldSetResponder={() => durationMs > 0}
      onResponderGrant={(event) => updateDrag(event.nativeEvent.locationX)}
      onResponderMove={(event) => updateDrag(event.nativeEvent.locationX)}
      onResponderRelease={(event) => finishDrag(event.nativeEvent.locationX)}
      onResponderTerminate={(event) => finishDrag(event.nativeEvent.locationX)}
      style={styles.hit}>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.accent }]} />
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            backgroundColor: colors.accent,
            left: Math.max(progress * width - 8, 0),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: '100%',
    paddingVertical: 12,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
  },
  thumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    top: 6,
  },
});
