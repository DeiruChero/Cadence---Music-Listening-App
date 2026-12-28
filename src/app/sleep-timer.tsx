import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

const TIME_OPTIONS = [15, 30, 45, 60];
const SONG_OPTIONS = [1, 3, 5, 10];

export default function SleepTimerScreen() {
  const { colors, onAccent } = useAppTheme();
  const { t, tr, locale } = useI18n();
  const sleepAt = usePlayerStore((state) => state.sleepAt);
  const sleepSongsLeft = usePlayerStore((state) => state.sleepSongsLeft);
  const setSleepTimer = usePlayerStore((state) => state.setSleepTimer);
  const setSleepAfterSongs = usePlayerStore((state) => state.setSleepAfterSongs);
  const [customMinutes, setCustomMinutes] = useState('');
  const [customSongs, setCustomSongs] = useState('');

  const applyMinutes = () => {
    const minutes = Number(customMinutes);
    if (Number.isFinite(minutes) && minutes > 0) {
      setSleepTimer(Math.min(Math.round(minutes), 24 * 60));
    }
  };

  const applySongs = () => {
    const count = Number(customSongs);
    if (Number.isFinite(count) && count > 0) {
      setSleepAfterSongs(Math.min(Math.round(count), 999));
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Text style={[styles.label, { color: colors.muted }]}>{t('sleepAfterTime')}</Text>
        <View style={styles.row}>
          {TIME_OPTIONS.map((minutes) => (
            <Pressable
              key={minutes}
              onPress={() => setSleepTimer(minutes)}
              style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>{tr('{count}m', { count: minutes })}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.customRow}>
          <TextInput
            value={customMinutes}
            onChangeText={setCustomMinutes}
            keyboardType="number-pad"
            placeholder={tr('Minutes')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
          />
          <Pressable onPress={applyMinutes} style={[styles.chip, { backgroundColor: colors.accent }]}>
            <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Set')}</Text>
          </Pressable>
        </View>
        <Text style={[styles.label, { color: colors.muted }]}>{t('sleepAfterSongs')}</Text>
        <View style={styles.row}>
          {SONG_OPTIONS.map((count) => (
            <Pressable
              key={count}
              onPress={() => setSleepAfterSongs(count)}
              style={[styles.chip, { backgroundColor: sleepSongsLeft === count ? colors.accent : colors.card }]}>
              <Text style={{ color: sleepSongsLeft === count ? onAccent : colors.text }}>{count}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.customRow}>
          <TextInput
            value={customSongs}
            onChangeText={setCustomSongs}
            keyboardType="number-pad"
            placeholder={tr('Number of songs')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.card }]}
          />
          <Pressable onPress={applySongs} style={[styles.chip, { backgroundColor: colors.accent }]}>
            <Text style={{ color: onAccent, fontWeight: '800' }}>{tr('Set')}</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => {
            setSleepTimer(null);
            setSleepAfterSongs(null);
          }}
          style={[styles.chip, { backgroundColor: colors.card, alignSelf: 'flex-start' }]}>
          <Text style={{ color: colors.text }}>{t('off')}</Text>
        </Pressable>
        {sleepAt ? (
          <Text style={{ color: colors.accent }}>
            {tr('Stops at {time}', { time: new Date(sleepAt).toLocaleTimeString(locale === 'en-US' ? [] : locale, { hour: '2-digit', minute: '2-digit' }) })}
          </Text>
        ) : null}
        {sleepSongsLeft != null ? (
          <Text style={{ color: colors.accent }}>
            {tr(sleepSongsLeft === 1 ? '{count} song left' : '{count} songs left', { count: sleepSongsLeft })}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  wrap: { padding: 16, gap: 12 },
  label: { fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
});
