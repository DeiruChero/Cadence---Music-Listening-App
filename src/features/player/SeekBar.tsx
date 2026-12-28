import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { formatDuration } from '@/core/format';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  positionMs: number;
  durationMs: number;
  onSeek: (positionMs: number) => void;
};

const THUMB = 16;

export function SeekBar({ positionMs, durationMs, onSeek }: Props) {
  const { colors } = useAppTheme();
  const [dragMs, setDragMs] = useState<number | null>(null);
  const width = useSharedValue(0);
  const progress = useSharedValue(0);
  const dragging = dragMs !== null;

  useEffect(() => {
    if (dragging) {
      return;
    }
    const target = durationMs > 0 ? Math.min(Math.max(positionMs / durationMs, 0), 1) : 0;
    const step = target - progress.get();
    // Glide between playback updates, but jump straight to seeks and new songs.
    progress.set(
      step >= 0 && step * durationMs < 2000 ? withTiming(target, { duration: 500, easing: Easing.linear }) : target,
    );
  }, [dragging, durationMs, positionMs, progress]);

  const drag = (x: number) => {
    const ratio = width.get() > 0 ? Math.min(Math.max(x / width.get(), 0), 1) : 0;
    progress.set(ratio);
    setDragMs(ratio * durationMs);
  };

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    enabled: durationMs > 0,
    onBegin: (event) => drag(event.x),
    onUpdate: (event) => drag(event.x),
    onFinalize: () => {
      onSeek(progress.get() * durationMs);
      setDragMs(null);
    },
  });

  const fillStyle = useAnimatedStyle(() => ({ width: progress.get() * width.get() }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.get() * width.get() - THUMB / 2 }],
  }));

  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          onLayout={({ nativeEvent }) => width.set(nativeEvent.layout.width)}
          style={styles.hit}>
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fillStyle]} />
          </View>
          <Animated.View style={[styles.thumb, { backgroundColor: colors.accent }, thumbStyle]} />
        </View>
      </GestureDetector>
      <View style={styles.times}>
        <Text style={{ color: colors.muted }}>{formatDuration(dragMs ?? positionMs)}</Text>
        <Text style={{ color: colors.muted }}>{formatDuration(durationMs)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', direction: 'ltr' },
  hit: {
    height: 32,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: { height: 4 },
  thumb: {
    position: 'absolute',
    left: 0,
    top: 8,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
  },
  times: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
