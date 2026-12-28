import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

type Props = {
  onPlay: () => void;
  onClose: () => void;
};

const clamp = (value: number) => Math.round(Math.min(Math.max(value, 0.5), 2) * 20) / 20;

export function SpeedPitchDialog({ onPlay, onClose }: Props) {
  const { tr } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const setSpeedAndPitch = usePlayerStore((state) => state.setSpeedAndPitch);
  const [speed, setSpeed] = useState(() => usePlayerStore.getState().playbackSpeed);
  const [pitch, setPitch] = useState(() => usePlayerStore.getState().playbackPitch);
  const [pitchMissing, setPitchMissing] = useState(false);

  const apply = (nextSpeed: number, nextPitch: number) => {
    setSpeed(nextSpeed);
    setPitch(nextPitch);
    setPitchMissing(!setSpeedAndPitch(nextSpeed, nextPitch) && nextPitch !== 1);
  };

  const rows = [
    { label: tr('Speed'), value: speed, change: (value: number) => apply(value, pitch) },
    { label: tr('Pitch'), value: pitch, change: (value: number) => apply(speed, value) },
  ];

  return (
    <AppModal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={tr('Close')} />
        <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
          <Text style={[styles.heading, { color: colors.text }]}>{tr('Play speed & pitch')}</Text>
          {rows.map((row) => (
            <View key={row.label} style={styles.row}>
              <Text style={[styles.label, { color: colors.text }]}>{row.label}</Text>
              <Pressable
                onPress={() => row.change(clamp(row.value - 0.05))}
                hitSlop={8}
                accessibilityLabel={tr('Lower {label}', { label: row.label })}>
                <Ionicons name="remove-circle-outline" size={32} color={colors.accent} />
              </Pressable>
              <Text style={[styles.value, { color: colors.text }]}>{row.value.toFixed(2)}x</Text>
              <Pressable
                onPress={() => row.change(clamp(row.value + 0.05))}
                hitSlop={8}
                accessibilityLabel={tr('Raise {label}', { label: row.label })}>
                <Ionicons name="add-circle-outline" size={32} color={colors.accent} />
              </Pressable>
            </View>
          ))}
          {pitchMissing ? <Text style={{ color: colors.danger }}>{tr('Rebuild the app to enable pitch.')}</Text> : null}
          <Text style={{ color: colors.muted, fontSize: 12 }}>{tr('Applies to all playback until you reset it.')}</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => apply(1, 1)} style={[styles.button, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Reset')}</Text>
            </Pressable>
            <Pressable onPress={onPlay} style={[styles.button, { backgroundColor: colors.accent }]}>
              <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Play selected')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dialog: {
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  heading: { fontSize: 18, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { flex: 1, fontSize: 16 },
  value: { width: 56, textAlign: 'center', fontVariant: ['tabular-nums'], fontSize: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 },
  button: { borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
});
