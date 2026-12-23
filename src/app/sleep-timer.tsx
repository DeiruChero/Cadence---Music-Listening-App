import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

const TIME_OPTIONS = [15, 30, 45, 60];
const SONG_OPTIONS = [1, 3, 5, 10];

export default function SleepTimerScreen() {
  const { colors, onAccent } = useAppTheme();
  const { t } = useI18n();
  const sleepAt = usePlayerStore((state) => state.sleepAt);
  const sleepSongsLeft = usePlayerStore((state) => state.sleepSongsLeft);
  const setSleepTimer = usePlayerStore((state) => state.setSleepTimer);
  const setSleepAfterSongs = usePlayerStore((state) => state.setSleepAfterSongs);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={[styles.label, { color: colors.muted }]}>{t('sleepAfterTime')}</Text>
        <View style={styles.row}>
          {TIME_OPTIONS.map((minutes) => (
            <Pressable
              key={minutes}
              onPress={() => setSleepTimer(minutes)}
              style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>{minutes}m</Text>
            </Pressable>
          ))}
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
            {new Date(sleepAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        ) : null}
        {sleepSongsLeft != null ? (
          <Text style={{ color: colors.accent }}>
            {sleepSongsLeft} {t('songs')}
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
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
});
