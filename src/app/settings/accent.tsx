import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ACCENT_LABELS, ACCENTS } from '@/core/theme';
import type { AccentColorId } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function AccentScreen() {
  const { tr } = useI18n();
  const { colors } = useAppTheme();
  const accentColor = useSettingsStore((state) => state.accentColor);
  const setAccentColor = useSettingsStore((state) => state.setAccentColor);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.wrap}>
        {(Object.keys(ACCENTS) as AccentColorId[]).map((id) => {
          const selected = accentColor === id;
          return (
            <Pressable
              key={id}
              onPress={() => void setAccentColor(id)}
              style={[
                styles.row,
                { backgroundColor: colors.surface, borderColor: selected ? ACCENTS[id].color : colors.border },
              ]}>
              <View style={[styles.swatch, { backgroundColor: ACCENTS[id].color }]} />
              <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{tr(ACCENT_LABELS[id])}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
});
