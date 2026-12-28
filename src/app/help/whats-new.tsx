import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WHATS_NEW } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function WhatsNewScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        {WHATS_NEW.map((item) => (
          <View key={item} style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.text, { color: colors.text }]}>{tr(item)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  card: { borderRadius: 14, padding: 14 },
  text: { fontSize: 15, lineHeight: 22 },
});
