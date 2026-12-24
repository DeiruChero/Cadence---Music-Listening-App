import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  title: string;
  subtitle?: string;
  value: boolean;
  disabled?: boolean;
  onValueChange?: (value: boolean) => void;
};

export function SettingsToggle({ title, subtitle, value, disabled, onValueChange }: Props) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      disabled={disabled}
      onPress={() => onValueChange?.(!value)}
      style={[styles.row, { borderBottomColor: colors.border, opacity: disabled ? 0.7 : 1 }]}>
      <View style={styles.meta}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted }}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.accentSoft }}
        thumbColor={value ? colors.accent : colors.muted}
      />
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
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  meta: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '600' },
});
