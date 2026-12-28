import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PRIVACY_SECTIONS } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function PrivacyScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        {PRIVACY_SECTIONS.map((section) => (
          <View key={section.title} style={styles.block}>
            <Text style={[styles.title, { color: colors.text }]}>{tr(section.title)}</Text>
            <Text style={[styles.body, { color: colors.muted }]}>{tr(section.body)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 16 },
  block: { gap: 6 },
  title: { fontSize: 17, fontWeight: '800' },
  body: { fontSize: 15, lineHeight: 22 },
});
