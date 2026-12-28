import { Appearance, AppState, Platform } from 'react-native';
import { Directory, File } from 'expo-file-system';
import { addUserInteractionListener, widgetsDirectory } from 'expo-widgets';

import { formatDuration } from '@/core/format';
import { translateMetadata, translatePhrase } from '@/core/i18n';
import { ACCENTS } from '@/core/theme';
import type { LanguageId, Track, WidgetControls, WidgetThemePreference } from '@/core/types';
import { artworkRevision, loadTrackArtwork, subscribeArtwork } from '@/features/library/artwork';
import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { handleCadenceAction, openWidgetRoute } from '@/features/shortcuts/cadenceActions';
import CadenceActionsWidget from '@/widgets/CadenceActionsWidget';
import CadenceAdvancedWidget from '@/widgets/CadenceAdvancedWidget';
import CadenceQueueWidget from '@/widgets/CadenceQueueWidget';
import CadenceSimpleWidget from '@/widgets/CadenceSimpleWidget';
import { WIDGET_LABELS, type CadenceWidgetProps } from '@/widgets/cadenceWidgetUi';

import MusicLibrary from '../../../modules/music-library';
import { WIDGET_ICONS } from './widgetIconData';

// Android drops widget updates whose RemoteViews payload grows too large.
const QUEUE_LIMIT = 100;
const ARTWORK_PX = 200;

let started = false;
let lastKey = '';
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let refreshing: Promise<void> | null = null;
let refreshAgain = false;
let iconDir: string | null = null;
let artworkKey = '';
let artworkUri = '';
let previousArtwork = '';
let queueSource: Track[] | null = null;
let queueOffsetCached = -1;
let queueJsonCached = '[]';
let queuePageOffset: number | null = null;
let queueLanguage: LanguageId = 'en';

function widgetRoot(): string {
  return widgetsDirectory ? widgetsDirectory.replace(/\/$/, '') : '';
}

function withAlpha(hex: string, transparency: number): string {
  const clean = hex.replace('#', '');
  const alpha = Math.round(((100 - transparency) / 100) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${clean}${alpha}`;
}

function themeColors(theme: WidgetThemePreference) {
  const systemDark = Appearance.getColorScheme() !== 'light';
  const dark = theme === 'dark' || theme === 'album' || (theme === 'system' && systemDark);
  if (!dark) {
    return { background: '#F6F3EE', text: '#1B1F24', muted: '#66707A', chip: '#1B1F2414', divider: '#1B1F241A' };
  }
  return { background: '#101418', text: '#F4F1EA', muted: '#A7AFB8', chip: '#FFFFFF1F', divider: '#FFFFFF1A' };
}

function ensureIcons(): string {
  if (iconDir !== null) {
    return iconDir;
  }
  const root = widgetRoot();
  if (!root) {
    return '';
  }
  try {
    for (const [name, data] of Object.entries(WIDGET_ICONS)) {
      const file = new File(`${root}/cadence-icon-v1-${name}.png`);
      if (!file.exists) {
        file.create({ overwrite: true });
        file.writeSync(data, { encoding: 'base64' });
      }
    }
    iconDir = root;
    return root;
  } catch {
    return '';
  }
}

// Each new picture gets its own file so a widget never reads one that is being replaced.
async function resolveArtwork(track: Track | null): Promise<string> {
  const root = widgetRoot();
  if (!track || !root) {
    artworkKey = '';
    artworkUri = '';
    return '';
  }
  const key = `${track.id}:${artworkRevision()}`;
  if (key === artworkKey) {
    return artworkUri;
  }
  artworkKey = key;
  if (artworkUri) {
    previousArtwork = artworkUri;
  }
  artworkUri = '';
  try {
    const uri = await loadTrackArtwork(track.id, track.artworkUri);
    if (!uri) {
      return '';
    }
    const source = new File(uri);
    if (!source.exists) {
      return '';
    }
    const destination = new File(`${root}/now-playing-${Date.now()}.jpg`);
    if (MusicLibrary?.writeWidgetArtwork) {
      if (!(await MusicLibrary.writeWidgetArtwork(source.uri, destination.uri, ARTWORK_PX))) {
        return '';
      }
    } else {
      await source.copy(destination, { overwrite: true });
    }
    artworkUri = destination.uri;
    const stale = new Directory(root)
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.name.startsWith('now-playing') && entry.uri !== artworkUri)
      .sort((a, b) => (Number.parseInt(b.name.slice(12), 10) || 0) - (Number.parseInt(a.name.slice(12), 10) || 0));
    if (!previousArtwork && stale[0]) {
      previousArtwork = stale[0].uri;
    }
    for (const entry of stale) {
      if (entry.uri !== previousArtwork) {
        entry.delete();
      }
    }
  } catch {
    // Keep whatever artwork was copied.
  }
  return artworkUri;
}

function clip(value: string, length: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}

function queueWindow(tracks: Track[], currentIndex: number, language: LanguageId) {
  const lastOffset = Math.max(0, tracks.length - QUEUE_LIMIT);
  const offset = Math.min(
    lastOffset,
    Math.max(0, queuePageOffset ?? Math.floor(Math.max(0, currentIndex - 5) / 20) * 20),
  );
  if (tracks !== queueSource || offset !== queueOffsetCached || language !== queueLanguage) {
    queueLanguage = language;
    queueSource = tracks;
    queueOffsetCached = offset;
    queueJsonCached = JSON.stringify(
      tracks
        .slice(offset, offset + QUEUE_LIMIT)
        .map((item) => [clip(item.title, 48), clip(translateMetadata(language, item.artist), 32), formatDuration(item.durationMs)]),
    );
  }
  return { queueOffset: offset, queueJson: queueJsonCached };
}

function controlsProps(controls: WidgetControls): Pick<CadenceWidgetProps, 'showArt' | 'showPlaylist' | 'showFavorite' | 'showSeek'> {
  return {
    showArt: controls.albumArt,
    showPlaylist: controls.addToPlaylists,
    showFavorite: controls.favorite,
    showSeek: controls.seekButtons,
  };
}

async function publishWidgets(): Promise<void> {
  const icons = ensureIcons();
  const initial = usePlayerStore.getState();
  const initialTrack = initial.tracks[initial.currentIndex] ?? null;
  const settingsBefore = useSettingsStore.getState();
  const wantsArt = settingsBefore.widgetSimple.albumArt || settingsBefore.widgetAdvanced.albumArt || settingsBefore.widgetQueue.albumArt;
  const art = wantsArt ? await resolveArtwork(initialTrack) : '';

  const player = usePlayerStore.getState();
  const settings = useSettingsStore.getState();
  const track = player.tracks[player.currentIndex] ?? null;
  if (track?.id !== initialTrack?.id) {
    refreshAgain = true;
    return;
  }
  const favorite = track ? useLibraryStore.getState().favoriteIds.has(track.id) : false;
  const colors = themeColors(settings.widgetTheme);
  const accent = ACCENTS[settings.accentColor] ?? ACCENTS.golden;
  const language = settings.language;
  const tr = (phrase: string) => translatePhrase(language, phrase);
  const surface = {
    labelsJson: language === 'en' ? '{}' : JSON.stringify(Object.fromEntries(WIDGET_LABELS.map((label) => [label, tr(label)]))),
    background: withAlpha(colors.background, settings.widgetTransparency),
    text: colors.text,
    muted: colors.muted,
    accent: accent.color,
    onAccent: accent.onAccent,
    chip: colors.chip,
    iconDir: icons,
  };
  const base = {
    ...surface,
    title: clip(track?.title ?? 'Cadence', 80),
    artist: clip(track ? translateMetadata(language, track.artist) : tr('Nothing playing'), 60),
    playing: player.isPlaying,
    favorite,
    artworkUri: art,
    divider: colors.divider,
    queueName: tr('Current Queue'),
    queueIndex: player.currentIndex,
    queueCount: player.tracks.length,
    ...queueWindow(player.tracks, player.currentIndex, language),
  };
  const key = JSON.stringify({ base, settings: [settings.widgetSimple, settings.widgetAdvanced, settings.widgetQueue] });
  if (key === lastKey) {
    return;
  }
  lastKey = key;
  try {
    CadenceSimpleWidget.updateSnapshot({ ...base, variant: 'simple', ...controlsProps(settings.widgetSimple) });
    CadenceAdvancedWidget.updateSnapshot({ ...base, variant: 'advanced', ...controlsProps(settings.widgetAdvanced) });
    CadenceQueueWidget.updateSnapshot({ ...base, variant: 'queue', ...controlsProps(settings.widgetQueue) });
    CadenceActionsWidget.updateSnapshot({ ...surface, playing: player.isPlaying, favorite });
  } catch {
    lastKey = '';
  }
}

export function refreshWidgets(): Promise<void> {
  if (Platform.OS !== 'android') {
    return Promise.resolve();
  }
  if (refreshing) {
    refreshAgain = true;
    return refreshing;
  }
  refreshing = (async () => {
    do {
      refreshAgain = false;
      await publishWidgets();
    } while (refreshAgain);
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function scheduleRefresh() {
  // JS timers are paused while the app is in the background, where widgets are visible.
  if (AppState.currentState !== 'active') {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = null;
    }
    void refreshWidgets();
    return;
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    void refreshWidgets();
  }, 150);
}

function handleWidgetAction(target: string) {
  if (handleCadenceAction(target)) {
    return;
  }
  const player = usePlayerStore.getState();
  if (target.startsWith('queuePage:')) {
    const step = Number(target.slice('queuePage:'.length)) * QUEUE_LIMIT;
    queuePageOffset = Math.min(Math.max(0, player.tracks.length - QUEUE_LIMIT), Math.max(0, queueOffsetCached + step));
    void refreshWidgets();
  } else if (target.startsWith('queue:')) {
    const index = Number(target.slice('queue:'.length));
    if (Number.isInteger(index)) {
      player.skipTo(index);
    }
  } else if (target === 'playPause') {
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
    openWidgetRoute('widget-playlist');
  }
}

export function startWidgetSync(): void {
  if (started || Platform.OS !== 'android') {
    return;
  }
  started = true;
  void refreshWidgets();
  usePlayerStore.subscribe((state, previous) => {
    if (
      state.tracks !== previous.tracks ||
      state.currentIndex !== previous.currentIndex ||
      state.isPlaying !== previous.isPlaying
    ) {
      if (state.tracks !== previous.tracks || state.currentIndex !== previous.currentIndex) {
        queuePageOffset = null;
      }
      scheduleRefresh();
    }
  });
  useSettingsStore.subscribe((state, previous) => {
    if (
      state.widgetTheme !== previous.widgetTheme ||
      state.widgetTransparency !== previous.widgetTransparency ||
      state.widgetSimple !== previous.widgetSimple ||
      state.widgetAdvanced !== previous.widgetAdvanced ||
      state.widgetQueue !== previous.widgetQueue ||
      state.accentColor !== previous.accentColor ||
      state.language !== previous.language
    ) {
      scheduleRefresh();
    }
  });
  useLibraryStore.subscribe((state, previous) => {
    if (state.favoriteIds !== previous.favoriteIds) {
      scheduleRefresh();
    }
  });
  AppState.addEventListener('change', (state) => {
    if (state !== 'active' && refreshTimer) {
      scheduleRefresh();
    }
  });
  subscribeArtwork(scheduleRefresh);
  Appearance.addChangeListener(scheduleRefresh);
  addUserInteractionListener((event) => {
    handleWidgetAction(event.target);
  });
}
