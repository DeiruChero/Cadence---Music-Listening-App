import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_ICONS } from '@/core/tabs';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';

export default function ArrangeTabsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const tabOrder = useSettingsStore((state) => state.tabOrder);
  const setTabOrder = useSettingsStore((state) => state.setTabOrder);

  const move = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= tabOrder.length) {
      return;
    }
    const next = [...tabOrder];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    void setTabOrder(next);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        {tabOrder.map((id, index) => (
          <View key={id} style={[styles.row, { borderBottomColor: colors.border }]}>
            <Ionicons name={TAB_ICONS[id]} size={22} color={colors.accent} />
            <Text style={{ color: colors.text, flex: 1, fontWeight: '600' }}>{t(id)}</Text>
            <Pressable onPress={() => move(index, -1)} style={styles.btn}>
              <Ionicons name="chevron-up" size={20} color={colors.text} />
            </Pressable>
            <Pressable onPress={() => move(index, 1)} style={styles.btn}>
              <Ionicons name="chevron-down" size={20} color={colors.text} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  btn: { padding: 8 },
});
