import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAQ_GROUPS } from '@/features/help/helpContent';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function FaqScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();
  const [open, setOpen] = useState<string | null>(FAQ_GROUPS[0]?.items[0]?.question ?? null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        {FAQ_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={[styles.heading, { color: colors.accent }]}>{tr(group.title)}</Text>
            {group.items.map((item) => {
              const expanded = open === item.question;
              return (
                <Pressable
                  key={item.question}
                  onPress={() => setOpen(expanded ? null : item.question)}
                  style={[styles.item, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.question, { color: colors.text }]}>{tr(item.question)}</Text>
                  {expanded ? <Text style={[styles.answer, { color: colors.muted }]}>{tr(item.answer)}</Text> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 28 },
  group: { paddingTop: 8 },
  heading: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, fontWeight: '800' },
  item: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  question: { fontSize: 16, fontWeight: '700' },
  answer: { fontSize: 15, lineHeight: 22 },
});
