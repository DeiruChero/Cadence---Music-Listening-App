import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

function fadeLabel(ms: number) {
  return ms === 0 ? '0 ms' : `${ms} ms`;
}

export default function AudioSettingsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const gaplessPlayback = useSettingsStore((state) => state.gaplessPlayback);
  const setGaplessPlayback = useSettingsStore((state) => state.setGaplessPlayback);
  const fadeInMs = useSettingsStore((state) => state.fadeInMs);
  const fadeOutMs = useSettingsStore((state) => state.fadeOutMs);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsRow title={t('playSpeedAndPitch')} onPress={() => router.push('/settings/speed-pitch')} />
        <SettingsRow title={t('audioFocus')} onPress={() => router.push('/settings/audio-focus')} />
        <SettingsToggle
          title={t('gaplessPlayback')}
          subtitle={gaplessPlayback ? t('on') : t('off')}
          value={gaplessPlayback}
          onValueChange={(value) => void setGaplessPlayback(value)}
        />
        <SettingsRow title={t('fadeIn')} subtitle={fadeLabel(fadeInMs)} onPress={() => router.push('/settings/fade-in')} />
        <SettingsRow title={t('fadeOut')} subtitle={fadeLabel(fadeOutMs)} onPress={() => router.push('/settings/fade-out')} />
        <SettingsRow title={t('volume')} onPress={() => router.push('/settings/volume')} />
      </ScrollView>
    </SafeAreaView>
  );
}
