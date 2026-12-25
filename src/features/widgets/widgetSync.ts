import { Appearance } from 'react-native';
import { router } from 'expo-router';
import { File } from 'expo-file-system';
import { addUserInteractionListener, widgetsDirectory } from 'expo-widgets';

import type { WidgetControls, WidgetThemePreference } from '@/core/types';
import { loadTrackArtwork } from '@/features/library/artwork';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';

import { handleCadenceAction } from '@/features/shortcuts/cadenceActions';
import CadenceActionsWidget from '@/widgets/CadenceActionsWidget';
import CadenceAdvancedWidget from '@/widgets/CadenceAdvancedWidget';
import CadenceQueueWidget from '@/widgets/CadenceQueueWidget';
import CadenceSimpleWidget from '@/widgets/CadenceSimpleWidget';
import type { CadenceWidgetProps } from '@/widgets/cadenceWidgetUi';

let started = false;
let lastKey = '';

function withAlpha(hex: string, transparency: number): string {
  const clean = hex.replace('#', '');
  const alpha = Math.round(((100 - transparency) / 100) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${alpha}${clean}`;
}

function themeColors(theme: WidgetThemePreference): { background: string; text: string; muted: string } {
  const systemDark = Appearance.getColorScheme() !== 'light';
  const dark = theme === 'dark' || theme === 'album' || (theme === 'system' && systemDark);
  if (!dark) {
    return { background: '#F6F3EE', text: '#1B1F24', muted: '#66707A' };
  }
  return { background: '#101418', text: '#F4F1EA', muted: '#9AA3AD' };
}

async function copyArtwork(uri: string | null): Promise<string> {
  if (!uri || !widgetsDirectory) {
    return '';
  }
  try {
    const source = new File(uri);
    if (!source.exists) {
      return '';
    }
    const destination = new File(`${widgetsDirectory.replace(/\/$/, '')}/now-playing.jpg`);
    if (destination.exists) {
      destination.delete();
    }
    await source.copy(destination);
    return destination.uri;
  } catch {
    return '';
  }
}

function controlsProps(controls: WidgetControls): Pick<CadenceWidgetProps, 'showArt' | 'showPlaylist' | 'showFavorite' | 'showSeek'> {
  return {
    showArt: controls.albumArt,
    showPlaylist: controls.addToPlaylists,
    showFavorite: controls.favorite,
    showSeek: controls.seekButtons,
  };
}

export async function refreshWidgets(): Promise<void> {
  const player = usePlayerStore.getState();
  const settings = useSettingsStore.getState();
  const track = player.tracks[player.currentIndex] ?? null;
  const favorite = track ? useLibraryStore.getState().favoriteIds.has(track.id) : false;
  const colors = themeColors(settings.widgetTheme);
  const artwork = track ? await loadTrackArtwork(track.id, track.artworkUri) : null;
  const artworkUri = settings.widgetSimple.albumArt || settings.widgetAdvanced.albumArt || settings.widgetQueue.albumArt
    ? await copyArtwork(artwork)
    : '';
  const queueText = player.tracks
    .slice(player.currentIndex, player.currentIndex + 6)
    .map((item, index) => `${index === 0 ? 'Now' : 'Next'}: ${item.title}`)
    .join('\n') || 'Queue is empty';
  const base = {
    title: track?.title ?? 'Cadence',
    artist: track?.artist ?? 'Nothing playing',
    playing: player.isPlaying,
    favorite,
    artworkUri,
    background: withAlpha(colors.background, settings.widgetTransparency),
    text: colors.text,
    muted: colors.muted,
    queueText,
  };
  const key = JSON.stringify({ base, settings: [settings.widgetSimple, settings.widgetAdvanced, settings.widgetQueue] });
  if (key === lastKey) {
    return;
  }
  lastKey = key;
  try {
    CadenceSimpleWidget.updateSnapshot({ ...base, ...controlsProps(settings.widgetSimple) });
    CadenceAdvancedWidget.updateSnapshot({ ...base, ...controlsProps(settings.widgetAdvanced) });
    CadenceQueueWidget.updateSnapshot({ ...base, ...controlsProps(settings.widgetQueue) });
    CadenceActionsWidget.updateSnapshot({
      playing: player.isPlaying,
      favorite,
      background: base.background,
      text: colors.text,
    });
  } catch {
    lastKey = '';
  }
}

function handleWidgetAction(target: string) {
  if (handleCadenceAction(target)) {
    return;
  }
  const player = usePlayerStore.getState();
  if (target === 'playPause') {
    player.togglePlay();
  } else if (target === 'next') {
    player.next();
  } else if (target === 'previous') {
    player.previous();
  } else if (target === 'forward') {
    void player.seekBy(10000);
  } else if (target === 'rewind') {
    void player.seekBy(-10000);
  } else if (target === 'favorite') {
    const track = player.tracks[player.currentIndex];
    if (track) {
      void useLibraryStore.getState().toggleTrackFavorite(track.id).then(() => refreshWidgets());
    }
  } else if (target === 'playlist') {
    router.push('/widget-playlist');
  }
}

export function startWidgetSync(): void {
  if (started) {
    return;
  }
  started = true;
  void refreshWidgets();
  usePlayerStore.subscribe(() => {
    void refreshWidgets();
  });
  useSettingsStore.subscribe(() => {
    void refreshWidgets();
  });
  addUserInteractionListener((event) => {
    handleWidgetAction(event.target);
  });
}
