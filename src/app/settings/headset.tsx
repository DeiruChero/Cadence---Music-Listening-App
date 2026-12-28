import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { HeadsetPressAction } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from '@/shared/ui/AppModal';
import { SettingsRow } from '@/shared/ui/SettingsRow';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

function pressLabel(action: HeadsetPressAction, t: (key: 'doNothing' | 'nextSong' | 'previousSong') => string) {
  if (action === 'next') return t('nextSong');
  if (action === 'previous') return t('previousSong');
  return t('doNothing');
}

export default function HeadsetSettingsScreen() {
  const { colors } = useAppTheme();
  const { t, tr } = useI18n();
  const pauseWhenDisconnected = useSettingsStore((state) => state.pauseWhenDisconnected);
  const resumeOnlyIfPausedByDisconnect = useSettingsStore((state) => state.resumeOnlyIfPausedByDisconnect);
  const resumeOnBluetoothConnect = useSettingsStore((state) => state.resumeOnBluetoothConnect);
  const resumeOnWiredConnect = useSettingsStore((state) => state.resumeOnWiredConnect);
  const preventUnwantedAutoplay = useSettingsStore((state) => state.preventUnwantedAutoplay);
  const headsetDoublePress = useSettingsStore((state) => state.headsetDoublePress);
  const headsetTriplePress = useSettingsStore((state) => state.headsetTriplePress);
  const setPauseWhenDisconnected = useSettingsStore((state) => state.setPauseWhenDisconnected);
  const setResumeOnlyIfPausedByDisconnect = useSettingsStore((state) => state.setResumeOnlyIfPausedByDisconnect);
  const setResumeOnBluetoothConnect = useSettingsStore((state) => state.setResumeOnBluetoothConnect);
  const setResumeOnWiredConnect = useSettingsStore((state) => state.setResumeOnWiredConnect);
  const setPreventUnwantedAutoplay = useSettingsStore((state) => state.setPreventUnwantedAutoplay);
  const [dialog, setDialog] = useState<'delays' | 'reason' | null>(null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsToggle
          title={t('pauseWhenDisconnected')}
          value={pauseWhenDisconnected}
          onValueChange={(value) => void setPauseWhenDisconnected(value)}
        />
        <SettingsToggle
          title={t('resumeOnlyIfPausedByDisconnect')}
          value={resumeOnlyIfPausedByDisconnect}
          onValueChange={(value) => void setResumeOnlyIfPausedByDisconnect(value)}
        />
        <SettingsToggle
          title={t('resumeOnBluetoothConnect')}
          value={resumeOnBluetoothConnect}
          onValueChange={(value) => void setResumeOnBluetoothConnect(value)}
        />
        <SettingsToggle
          title={t('resumeOnWiredConnect')}
          value={resumeOnWiredConnect}
          onValueChange={(value) => void setResumeOnWiredConnect(value)}
        />
        <SettingsToggle
          title={t('preventUnwantedAutoplay')}
          value={preventUnwantedAutoplay}
          onValueChange={(value) => void setPreventUnwantedAutoplay(value)}
        />
        <SettingsRow
          title={t('headsetDoublePress')}
          subtitle={pressLabel(headsetDoublePress, t)}
          onPress={() => router.push('/settings/headset-double')}
        />
        <SettingsRow
          title={t('headsetTriplePress')}
          subtitle={pressLabel(headsetTriplePress, t)}
          onPress={() => router.push('/settings/headset-triple')}
        />
        <Text style={[styles.note, { color: colors.text }]}>{t('headsetFastForwardHint')}</Text>
        <Pressable onPress={() => setDialog('delays')}>
          <Text style={[styles.link, { color: colors.accent }]}>{t('headsetDelayLink')}</Text>
        </Pressable>
        <Pressable onPress={() => setDialog('reason')}>
          <Text style={[styles.link, { color: colors.muted }]}>{t('headsetDeviceNote')}</Text>
        </Pressable>
      </ScrollView>
      <AppModal transparent animationType="fade" visible={dialog !== null} onRequestClose={() => setDialog(null)}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
            {dialog === 'delays' ? (
              <>
                <Text style={[styles.dialogTitle, { color: colors.text }]}>{t('headsetDelayTitle')}</Text>
                <Text style={[styles.dialogBody, { color: colors.muted }]}>{t('headsetDelayPresses')}</Text>
                <Text style={[styles.dialogBody, { color: colors.muted }]}>{t('headsetDelayFastForward')}</Text>
                <Text style={[styles.dialogBody, { color: colors.muted }]}>{t('headsetDelayReadonly')}</Text>
              </>
            ) : (
              <Text style={[styles.dialogBody, { color: colors.muted }]}>{t('headsetDeviceReason')}</Text>
            )}
            <Pressable onPress={() => setDialog(null)} style={styles.ok}>
              <Text style={[styles.okLabel, { color: colors.accent }]}>{tr('OK')}</Text>
            </Pressable>
          </View>
        </View>
      </AppModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: 16, paddingTop: 18, fontSize: 15, lineHeight: 22 },
  link: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8, fontSize: 15, lineHeight: 22 },
  backdrop: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  dialog: { borderRadius: 20, padding: 20, gap: 14 },
  dialogTitle: { fontSize: 18, fontWeight: '800', lineHeight: 24 },
  dialogBody: { fontSize: 13, lineHeight: 18 },
  ok: { alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 6 },
  okLabel: { fontSize: 15, fontWeight: '700' },
});
