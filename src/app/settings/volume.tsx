import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

export default function VolumeSettingsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const blockPlaybackAtZeroVolume = useSettingsStore((state) => state.blockPlaybackAtZeroVolume);
  const pauseWhenMuted = useSettingsStore((state) => state.pauseWhenMuted);
  const resumeWhenUnmuted = useSettingsStore((state) => state.resumeWhenUnmuted);
  const setBlockPlaybackAtZeroVolume = useSettingsStore((state) => state.setBlockPlaybackAtZeroVolume);
  const setPauseWhenMuted = useSettingsStore((state) => state.setPauseWhenMuted);
  const setResumeWhenUnmuted = useSettingsStore((state) => state.setResumeWhenUnmuted);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsToggle
          title={t('blockZeroVolume')}
          value={blockPlaybackAtZeroVolume}
          onValueChange={(value) => void setBlockPlaybackAtZeroVolume(value)}
        />
        <SettingsToggle
          title={t('pauseWhenMuted')}
          value={pauseWhenMuted}
          onValueChange={(value) => void setPauseWhenMuted(value)}
        />
        <SettingsToggle
          title={t('resumeWhenUnmuted')}
          value={resumeWhenUnmuted}
          onValueChange={(value) => void setResumeWhenUnmuted(value)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
