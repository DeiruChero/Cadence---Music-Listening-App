import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { WidgetControls, WidgetThemePreference } from '@/core/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { SettingsRow } from '@/shared/ui/SettingsRow';
import { SettingsToggle } from '@/shared/ui/SettingsToggle';

const THEMES: { id: WidgetThemePreference; label: 'lightTheme' | 'darkTheme' | 'matchWithSystem' | 'adaptFromAlbumArt' }[] = [
  { id: 'light', label: 'lightTheme' },
  { id: 'dark', label: 'darkTheme' },
  { id: 'system', label: 'matchWithSystem' },
  { id: 'album', label: 'adaptFromAlbumArt' },
];

function ControlToggles({
  kind,
  controls,
  showSeek,
}: {
  kind: 'widgetSimple' | 'widgetAdvanced' | 'widgetQueue';
  controls: WidgetControls;
  showSeek: boolean;
}) {
  const { t } = useI18n();
  const setWidgetControls = useSettingsStore((state) => state.setWidgetControls);
  const update = (patch: Partial<WidgetControls>) => {
    void setWidgetControls(kind, { ...controls, ...patch });
  };

  return (
    <>
      <SettingsToggle title={t('albumArt')} value={controls.albumArt} onValueChange={(albumArt) => update({ albumArt })} />
      <SettingsToggle
        title={t('addToPlaylists')}
        value={controls.addToPlaylists}
        onValueChange={(addToPlaylists) => update({ addToPlaylists })}
      />
      <SettingsToggle
        title={t('addRemoveFavourite')}
        value={controls.favorite}
        onValueChange={(favorite) => update({ favorite })}
      />
      {showSeek ? (
        <SettingsToggle
          title={t('seekButtons')}
          value={controls.seekButtons}
          onValueChange={(seekButtons) => update({ seekButtons })}
        />
      ) : null}
    </>
  );
}

export default function WidgetSettingsScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const widgetTheme = useSettingsStore((state) => state.widgetTheme);
  const widgetTransparency = useSettingsStore((state) => state.widgetTransparency);
  const widgetSimple = useSettingsStore((state) => state.widgetSimple);
  const widgetAdvanced = useSettingsStore((state) => state.widgetAdvanced);
  const widgetQueue = useSettingsStore((state) => state.widgetQueue);
  const setWidgetTheme = useSettingsStore((state) => state.setWidgetTheme);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView>
        <Text style={[styles.heading, { color: colors.accent }]}>{t('widgetTheme')}</Text>
        {THEMES.map((item) => (
          <SettingsRow
            key={item.id}
            title={t(item.label)}
            selected={widgetTheme === item.id}
            onPress={() => void setWidgetTheme(item.id)}
          />
        ))}
        <SettingsRow
          title={t('transparency')}
          subtitle={`${widgetTransparency}%`}
          onPress={() => router.push('/settings/widget-transparency')}
        />
        <Text style={[styles.heading, { color: colors.accent }]}>{t('widgetSimple')}</Text>
        <ControlToggles kind="widgetSimple" controls={widgetSimple} showSeek={false} />
        <Text style={[styles.heading, { color: colors.accent }]}>{t('widgetAdvanced')}</Text>
        <ControlToggles kind="widgetAdvanced" controls={widgetAdvanced} showSeek />
        <Text style={[styles.heading, { color: colors.accent }]}>{t('widgetQueue')}</Text>
        <ControlToggles kind="widgetQueue" controls={widgetQueue} showSeek />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6, fontSize: 13, fontWeight: '800' },
});
