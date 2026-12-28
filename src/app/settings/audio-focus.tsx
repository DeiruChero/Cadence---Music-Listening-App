import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

export default function AudioFocusScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const pauseDuringCalls = useSettingsStore((state) => state.pauseDuringCalls);
  const setPauseDuringCalls = useSettingsStore((state) => state.setPauseDuringCalls);
  const resumeAfterCall = useSettingsStore((state) => state.resumeAfterCall);
  const setResumeAfterCall = useSettingsStore((state) => state.setResumeAfterCall);
  const audioFocusLevel = useSettingsStore((state) => state.audioFocusLevel);
  const setAudioFocusLevel = useSettingsStore((state) => state.setAudioFocusLevel);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <SettingsToggle
          title={t('pauseDuringCalls')}
          subtitle={pauseDuringCalls ? undefined : t('pauseDuringCallsOff')}
          value={pauseDuringCalls}
          onValueChange={(value) => void setPauseDuringCalls(value)}
        />
        <SettingsToggle
          title={t('resumeAfterCall')}
          value={resumeAfterCall}
          onValueChange={(value) => void setResumeAfterCall(value)}
        />
        {pauseDuringCalls ? null : (
          <>
            <Text style={[styles.heading, { color: colors.accent }]}>{t('audioLevelDuringCalls')}</Text>
            {[1, 2, 3, 4, 5].map((level) => (
              <SettingsRow
                key={level}
                title={`${t('audioLevel')} ${level}`}
                subtitle={`${level * 20}%`}
                selected={audioFocusLevel === level}
                onPress={() => void setAudioFocusLevel(level)}
              />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6, fontSize: 13, fontWeight: '800' },
});
