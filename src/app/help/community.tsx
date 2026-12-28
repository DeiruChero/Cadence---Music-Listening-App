import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COMMUNITY_POINTS } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function CommunityScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Text style={[styles.lead, { color: colors.text }]}>
          {tr('Cadence is made for people who want a simple, private music player.')}
        </Text>
        {COMMUNITY_POINTS.map((point) => (
          <View key={point} style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.point, { color: colors.text }]}>{tr(point)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 4 },
  lead: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  point: { fontSize: 15, lineHeight: 22 },
});
