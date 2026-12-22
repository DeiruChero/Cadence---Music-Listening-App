import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

const THEMES = ['system', 'light', 'dark'] as const;
const SLEEP_OPTIONS = [15, 30, 45, 60];

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const theme = useSettingsStore((state) => state.theme);
  const folderView = useSettingsStore((state) => state.folderView);
  const resumeOnLaunch = useSettingsStore((state) => state.resumeOnLaunch);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const setFolderView = useSettingsStore((state) => state.setFolderView);
  const setResumeOnLaunch = useSettingsStore((state) => state.setResumeOnLaunch);
  const rescan = useLibraryStore((state) => state.rescan);
  const tracks = useLibraryStore((state) => state.tracks);
  const sleepAt = usePlayerStore((state) => state.sleepAt);
  const setSleepTimer = usePlayerStore((state) => state.setSleepTimer);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <Section title="Library" colors={colors}>
        <Text style={{ color: colors.muted }}>{tracks.length} songs indexed on this device</Text>
        <Pressable onPress={() => void rescan()} style={[styles.button, { backgroundColor: colors.accent }]}>
          <Text style={styles.buttonText}>Scan library</Text>
        </Pressable>
      </Section>

      <Section title="Appearance" colors={colors}>
        <View style={styles.row}>
          {THEMES.map((item) => (
            <Pressable
              key={item}
              onPress={() => void setTheme(item)}
              style={[styles.chip, { backgroundColor: theme === item ? colors.accent : colors.card }]}>
              <Text style={{ color: theme === item ? '#1B1F24' : colors.text, fontWeight: '700' }}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Folders" colors={colors}>
        <View style={styles.row}>
          {(['hierarchical', 'linear'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => void setFolderView(item)}
              style={[styles.chip, { backgroundColor: folderView === item ? colors.accent : colors.card }]}>
              <Text style={{ color: folderView === item ? '#1B1F24' : colors.text, fontWeight: '700' }}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Playback" colors={colors}>
        <View style={styles.switchRow}>
          <Text style={{ color: colors.text, flex: 1 }}>Resume last queue on launch</Text>
          <Switch value={resumeOnLaunch} onValueChange={(value) => void setResumeOnLaunch(value)} />
        </View>
        <Text style={{ color: colors.muted, marginTop: 8 }}>Sleep timer</Text>
        <View style={styles.row}>
          {SLEEP_OPTIONS.map((minutes) => (
            <Pressable
              key={minutes}
              onPress={() => setSleepTimer(minutes)}
              style={[styles.chip, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>{minutes}m</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setSleepTimer(null)} style={[styles.chip, { backgroundColor: colors.card }]}>
            <Text style={{ color: colors.text }}>Off</Text>
          </Pressable>
        </View>
        {sleepAt ? (
          <Text style={{ color: colors.accent }}>
            Stops at {new Date(sleepAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        ) : null}
      </Section>

      <Section title="About" colors={colors}>
        <Text style={{ color: colors.muted, lineHeight: 20 }}>
          Cadence is an offline music player for local files. It does not stream, download, or require an internet
          connection. Built with React Native, Expo, SQLite, and a native MediaStore scanner.
        </Text>
      </Section>
    </SafeAreaView>
  );
}

function Section({
  title,
  children,
  colors,
}: {
  title: string;
  children: React.ReactNode;
  colors: { text: string; surface: string };
}) {
  return (
    <View style={[styles.section, { backgroundColor: colors.surface }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: 16, gap: 12 },
  section: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  button: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  buttonText: {
    color: '#1B1F24',
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
