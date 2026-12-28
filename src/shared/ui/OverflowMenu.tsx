import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

export function OverflowMenu() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const items = [
    { key: 'search', label: t('search'), icon: 'search' as const, onPress: () => router.push('/search') },
    { key: 'equalizer', label: t('equalizer'), icon: 'options' as const, onPress: () => router.push('/equalizer') },
    { key: 'sleep', label: t('sleepTimer'), icon: 'moon' as const, onPress: () => router.push('/sleep-timer') },
    { key: 'scan', label: t('scan'), icon: 'refresh' as const, onPress: () => router.push('/scan') },
    { key: 'settings', label: t('settings'), icon: 'settings-outline' as const, onPress: () => router.push('/settings') },
    { key: 'help', label: t('helpAndInfo'), icon: 'information-circle-outline' as const, onPress: () => router.push('/help' as Href) },
    {
      key: 'close',
      label: t('closeApp'),
      icon: 'close' as const,
      onPress: () => {
        if (Platform.OS === 'android') {
          BackHandler.exitApp();
        }
      },
    },
  ];

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={styles.iconBtn} hitSlop={8}>
        <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
      </Pressable>
      <AppModal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setOpen(false)}>
          <View style={[styles.menu, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {items.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => {
                  setOpen(false);
                  item.onPress();
                }}
                style={styles.item}>
                <Ionicons name={item.icon} size={18} color={item.key === 'close' ? colors.danger : colors.text} />
                <Text style={{ color: item.key === 'close' ? colors.danger : colors.text, fontWeight: '600' }}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </AppModal>
    </>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    padding: 8,
  },
  backdrop: {
    flex: 1,
    alignItems: 'flex-end',
    paddingTop: 56,
    paddingEnd: 12,
  },
  menu: {
    minWidth: 220,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
