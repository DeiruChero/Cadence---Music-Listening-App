import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

const clamp = (value: number) => Math.round(Math.min(Math.max(value, 0.5), 2) * 20) / 20;

export default function SpeedPitchScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();
  const speed = usePlayerStore((state) => state.playbackSpeed);
  const pitch = usePlayerStore((state) => state.playbackPitch);
  const setSpeedAndPitch = usePlayerStore((state) => state.setSpeedAndPitch);

  const rows = [
    { label: tr('Speed'), value: speed, change: (value: number) => setSpeedAndPitch(value, pitch) },
    { label: tr('Pitch'), value: pitch, change: (value: number) => setSpeedAndPitch(speed, value) },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <View style={styles.wrap}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]}>{row.label}</Text>
            <Pressable onPress={() => row.change(clamp(row.value - 0.05))} hitSlop={8}>
              <Ionicons name="remove-circle-outline" size={32} color={colors.accent} />
            </Pressable>
            <Text style={[styles.value, { color: colors.text }]}>{row.value.toFixed(2)}x</Text>
            <Pressable onPress={() => row.change(clamp(row.value + 0.05))} hitSlop={8}>
              <Ionicons name="add-circle-outline" size={32} color={colors.accent} />
            </Pressable>
          </View>
        ))}
        <Pressable onPress={() => setSpeedAndPitch(1, 1)} style={[styles.reset, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Reset')}</Text>
        </Pressable>
        <Text style={{ color: colors.muted }}>{tr('Applies to all playback until you reset it.')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { flex: 1, fontSize: 16, fontWeight: '700' },
  value: { width: 64, textAlign: 'center', fontVariant: ['tabular-nums'], fontSize: 16 },
  reset: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
});
