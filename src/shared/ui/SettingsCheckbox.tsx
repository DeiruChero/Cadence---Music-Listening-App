import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange?: (value: boolean) => void;
};

export function SettingsCheckbox({ title, subtitle, value, onValueChange }: Props) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={() => onValueChange?.(!value)}
      style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.box, { borderColor: value ? colors.accent : colors.muted, backgroundColor: value ? colors.accent : 'transparent' }]}>
        {value ? <Ionicons name="checkmark" size={16} color={colors.bg} /> : null}
      </View>
      <View style={styles.meta}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted }}>{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '600' },
});
