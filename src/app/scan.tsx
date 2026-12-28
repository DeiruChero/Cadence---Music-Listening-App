import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibraryStore } from '@/features/library/libraryStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function ScanScreen() {
  const { colors, onAccent } = useAppTheme();
  const { t, tr } = useI18n();
  const tracks = useLibraryStore((state) => state.tracks);
  const scanning = useLibraryStore((state) => state.scanning);
  const rescan = useLibraryStore((state) => state.rescan);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <View style={styles.wrap}>
        <Text style={{ color: colors.muted }}>
          {tr('{count} songs indexed on this device', { count: tracks.length })}
        </Text>
        <Pressable
          onPress={() => void rescan()}
          style={[styles.button, { backgroundColor: colors.accent }]}
          disabled={scanning}>
          {scanning ? <ActivityIndicator color={onAccent} /> : <Text style={[styles.buttonText, { color: onAccent }]}>{t('scanLibrary')}</Text>}
        </Pressable>
        <Text style={{ color: colors.muted, lineHeight: 20 }}>{t('advancedScanLater')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  wrap: { padding: 16, gap: 12 },
  button: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  buttonText: { fontWeight: '800' },
});
