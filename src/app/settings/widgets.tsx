import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Appearance, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatDuration } from '@/core/format';
import type { WidgetControls, WidgetThemePreference } from '@/core/types';
import { loadTrackArtwork } from '@/features/library/artwork';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { WidgetPreview } from '@/features/widgets/WidgetPreview';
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

const TABS: { id: 'simple' | 'advanced' | 'queue'; kind: 'widgetSimple' | 'widgetAdvanced' | 'widgetQueue'; label: 'widgetSimple' | 'widgetAdvanced' | 'widgetQueue'; showSeek: boolean; showQueue: boolean }[] = [
  { id: 'simple', kind: 'widgetSimple', label: 'widgetSimple', showSeek: false, showQueue: false },
  { id: 'advanced', kind: 'widgetAdvanced', label: 'widgetAdvanced', showSeek: true, showQueue: false },
  { id: 'queue', kind: 'widgetQueue', label: 'widgetQueue', showSeek: true, showQueue: true },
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
  const { t, tr, meta } = useI18n();
  const widgetTheme = useSettingsStore((state) => state.widgetTheme);
  const widgetTransparency = useSettingsStore((state) => state.widgetTransparency);
  const widgetSimple = useSettingsStore((state) => state.widgetSimple);
  const widgetAdvanced = useSettingsStore((state) => state.widgetAdvanced);
  const widgetQueue = useSettingsStore((state) => state.widgetQueue);
  const setWidgetTheme = useSettingsStore((state) => state.setWidgetTheme);
  const track = usePlayerStore((state) => state.tracks[state.currentIndex] ?? null);
  const playing = usePlayerStore((state) => state.isPlaying);
  const tracks = usePlayerStore((state) => state.tracks);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const favoriteIds = useLibraryStore((state) => state.favoriteIds);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('simple');
  const [loadedArtwork, setLoadedArtwork] = useState<{ id: string; uri: string | null } | null>(null);
  const artworkUri = track && loadedArtwork?.id === track.id ? loadedArtwork.uri : null;
  const selected = TABS.find((item) => item.id === tab) ?? TABS[0];
  const controls = selected.kind === 'widgetSimple' ? widgetSimple : selected.kind === 'widgetAdvanced' ? widgetAdvanced : widgetQueue;

  useEffect(() => {
    if (!track) {
      return;
    }
    let alive = true;
    void loadTrackArtwork(track.id, track.artworkUri).then((uri) => {
      if (alive) setLoadedArtwork({ id: track.id, uri });
    });
    return () => {
      alive = false;
    };
  }, [track]);

  const systemDark = Appearance.getColorScheme() !== 'light';
  const dark = widgetTheme === 'dark' || widgetTheme === 'album' || (widgetTheme === 'system' && systemDark);
  const previewBackground = dark ? '#101418' : '#F6F3EE';
  const previewText = dark ? '#F4F1EA' : '#1B1F24';
  const previewMuted = dark ? '#9AA3AD' : '#66707A';
  const previewSurface = previewBackground === '#101418' ? '16,20,24' : '246,243,238';
  const previewFill = `rgba(${previewSurface},${(100 - widgetTransparency) / 100})`;
  const queueStart = Math.max(0, Math.min(currentIndex - 1, tracks.length - 5));
  const queueItems = tracks.slice(queueStart, queueStart + 5).map((item, offset) => ({
    number: queueStart + offset + 1,
    title: item.title,
    artist: meta(item.artist),
    duration: formatDuration(item.durationMs),
    current: queueStart + offset === currentIndex,
  }));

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
        <View style={styles.tabs}>
          {TABS.map((item) => {
            const active = item.id === tab;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                style={[
                  styles.tab,
                  {
                    backgroundColor: active ? colors.accent : colors.card,
                  },
                ]}>
                <Text style={{ color: active ? colors.bg : colors.text, fontWeight: '800', fontSize: 12, textAlign: 'center' }}>{t(item.label)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.heading, { color: colors.accent }]}>{t('widgetPreview')}</Text>
        <WidgetPreview
          title={track?.title ?? 'Cadence'}
          artist={track ? meta(track.artist) : tr('Nothing playing')}
          playing={playing}
          favorite={track ? favoriteIds.has(track.id) : false}
          artworkUri={artworkUri}
          background={previewFill}
          text={previewText}
          muted={previewMuted}
          accent={colors.accent}
          controls={controls}
          queueItems={queueItems}
          queueHeading={tracks.length ? `${tr('Current Queue')} (${currentIndex + 1}/${tracks.length})` : tr('Current Queue')}
          showQueue={selected.showQueue}
        />
        <ControlToggles kind={selected.kind} controls={controls} showSeek={selected.showSeek} />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6, fontSize: 13, fontWeight: '800' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 18 },
  tab: { flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
});
