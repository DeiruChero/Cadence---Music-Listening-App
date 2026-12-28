import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { currentEqProfile, EQ_PRESETS, useEqualizerStore } from '@/features/player/equalizerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function EqualizerScreen() {
  const { tr } = useI18n();
  const { colors, onAccent } = useAppTheme();
  const hydrate = useEqualizerStore((state) => state.hydrate);
  const outputs = useEqualizerStore((state) => state.outputs);
  const editingOutput = useEqualizerStore((state) => state.editingOutput);
  const activeOutput = useEqualizerStore((state) => state.activeOutput);
  const selectOutput = useEqualizerStore((state) => state.selectOutput);
  const updateProfile = useEqualizerStore((state) => state.updateProfile);
  const applyPreset = useEqualizerStore((state) => state.applyPreset);
  const syncEngine = useEqualizerStore((state) => state.syncEngine);
  const centers = useEqualizerStore((state) => state.centers);
  const minLevel = useEqualizerStore((state) => state.minLevel);
  const maxLevel = useEqualizerStore((state) => state.maxLevel);
  const profiles = useEqualizerStore((state) => state.profiles);
  const profile = profiles[editingOutput] ?? currentEqProfile();

  useEffect(() => {
    void hydrate();
    const timer = setInterval(() => syncEngine(), 2000);
    return () => clearInterval(timer);
  }, [hydrate, syncEngine]);

  const nudge = (index: number, delta: number) => {
    const bands = [...profile.bands];
    while (bands.length < centers.length) bands.push(0);
    bands[index] = Math.min(maxLevel, Math.max(minLevel, (bands[index] ?? 0) + delta));
    updateProfile({ bands, preset: 'custom' });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <View style={styles.rowBetween}>
          <Text style={[styles.heading, { color: colors.text }]}>{tr('Equalizer')}</Text>
          <Switch
            value={profile.enabled}
            onValueChange={(enabled) => updateProfile({ enabled })}
            trackColor={{ false: colors.border, true: colors.accentSoft }}
            thumbColor={profile.enabled ? colors.accent : colors.muted}
          />
        </View>
        <Text style={{ color: colors.muted }}>
          {tr(profile.enabled ? 'On' : 'Off')} ·{' '}
          {tr('editing {output}', { output: tr(outputs.find((item) => item.id === editingOutput)?.name ?? 'output') })}
          {editingOutput === activeOutput ? ` (${tr('connected')})` : ''}
        </Text>

        <Text style={[styles.label, { color: colors.muted }]}>{tr('Output')}</Text>
        <View style={styles.row}>
          {outputs.map((output) => (
            <Pressable
              key={output.id}
              onPress={() => selectOutput(output.id)}
              style={[styles.chip, { backgroundColor: editingOutput === output.id ? colors.accent : colors.card }]}>
              <Text style={{ color: editingOutput === output.id ? onAccent : colors.text }}>
                {tr(output.name)}{output.id === activeOutput ? ` · ${tr('connected')}` : ''}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.muted }]}>{tr('Presets')}</Text>
        <View style={styles.row}>
          {EQ_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              onPress={() => applyPreset(preset.id)}
              style={[styles.chip, { backgroundColor: profile.preset === preset.id ? colors.accent : colors.card }]}>
              <Text style={{ color: profile.preset === preset.id ? onAccent : colors.text }}>{tr(preset.label)}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.muted }]}>{tr('Bands')}</Text>
        {centers.map((center, index) => (
          <View key={center} style={styles.bandRow}>
            <Text style={[styles.bandLabel, { color: colors.text }]}>{center >= 1000 ? `${center / 1000} kHz` : `${center} Hz`}</Text>
            <Pressable onPress={() => nudge(index, -100)} style={[styles.step, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>−</Text>
            </Pressable>
            <Text style={[styles.bandValue, { color: colors.text }]}>{((profile.bands[index] ?? 0) / 100).toFixed(1)} dB</Text>
            <Pressable onPress={() => nudge(index, 100)} style={[styles.step, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>+</Text>
            </Pressable>
          </View>
        ))}

        <Text style={[styles.label, { color: colors.muted }]}>{tr('Channels')}</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => updateProfile({ mono: false })}
            style={[styles.chip, { backgroundColor: !profile.mono ? colors.accent : colors.card }]}>
            <Text style={{ color: !profile.mono ? onAccent : colors.text }}>{tr('Stereo')}</Text>
          </Pressable>
          <Pressable
            onPress={() => updateProfile({ mono: true })}
            style={[styles.chip, { backgroundColor: profile.mono ? colors.accent : colors.card }]}>
            <Text style={{ color: profile.mono ? onAccent : colors.text }}>{tr('Mono')}</Text>
          </Pressable>
        </View>
        <Stepper
          label={tr('Balance')}
          value={profile.balance === 0 ? tr('Center') : profile.balance < 0 ? tr('Left {value}', { value: Math.abs(profile.balance) }) : tr('Right {value}', { value: profile.balance })}
          onMinus={() => updateProfile({ balance: Math.max(-10, profile.balance - 1) })}
          onPlus={() => updateProfile({ balance: Math.min(10, profile.balance + 1) })}
          colors={colors}
        />
        <Stepper
          label={tr('Volume')}
          value={`${profile.volume}%`}
          onMinus={() => updateProfile({ volume: Math.max(0, profile.volume - 5) })}
          onPlus={() => updateProfile({ volume: Math.min(100, profile.volume + 5) })}
          colors={colors}
        />
        <Stepper
          label={tr('Bass boost')}
          value={`${Math.round(profile.bassBoost / 10)}%`}
          onMinus={() => updateProfile({ bassBoost: Math.max(0, profile.bassBoost - 100) })}
          onPlus={() => updateProfile({ bassBoost: Math.min(1000, profile.bassBoost + 100) })}
          colors={colors}
        />
        <Stepper
          label={tr('Surround sound')}
          value={`${Math.round(profile.surround / 10)}%`}
          onMinus={() => updateProfile({ surround: Math.max(0, profile.surround - 100) })}
          onPlus={() => updateProfile({ surround: Math.min(1000, profile.surround + 100) })}
          colors={colors}
        />
        <Stepper
          label={tr('Preamp')}
          value={`${(profile.preamp / 100).toFixed(1)} dB`}
          onMinus={() => updateProfile({ preamp: Math.max(-1200, profile.preamp - 100) })}
          onPlus={() => updateProfile({ preamp: Math.min(1200, profile.preamp + 100) })}
          colors={colors}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stepper({
  label,
  value,
  onMinus,
  onPlus,
  colors,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  colors: { text: string; card: string; muted: string };
}) {
  return (
    <View style={styles.bandRow}>
      <Text style={[styles.bandLabel, { color: colors.text }]}>{label}</Text>
      <Pressable onPress={onMinus} style={[styles.step, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text }}>−</Text>
      </Pressable>
      <Text style={[styles.bandValue, { color: colors.muted }]}>{value}</Text>
      <Pressable onPress={onPlus} style={[styles.step, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text }}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: '800' },
  label: { fontWeight: '700', marginTop: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  bandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bandLabel: { flex: 1, fontWeight: '600' },
  bandValue: { width: 78, textAlign: 'center', fontVariant: ['tabular-nums'] },
  step: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
