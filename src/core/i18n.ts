import hi from '@/core/locales/hi.json';
import ja from '@/core/locales/ja.json';
import ur from '@/core/locales/ur.json';
import ko from '@/core/locales/ko.json';
import id from '@/core/locales/id.json';
import es from '@/core/locales/es.json';
import ar from '@/core/locales/ar.json';
import zh from '@/core/locales/zh.json';
import pt from '@/core/locales/pt.json';
import fr from '@/core/locales/fr.json';
import de from '@/core/locales/de.json';
import bn from '@/core/locales/bn.json';
import ta from '@/core/locales/ta.json';
import type { LanguageId, QueueSourceType } from '@/core/types';

export const LANGUAGES: { id: LanguageId; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'ja', label: '日本語' },
  { id: 'ur', label: 'اردو' },
  { id: 'ko', label: '한국어 (Hangul)' },
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'es', label: 'Español' },
  { id: 'ar', label: 'العربية' },
  { id: 'zh', label: '中文' },
  { id: 'pt', label: 'Português' },
  { id: 'fr', label: 'Français' },
  { id: 'de', label: 'Deutsch' },
  { id: 'bn', label: 'বাংলা' },
  { id: 'ta', label: 'தமிழ்' },
];

const en = {
  language: 'Language',
  interface: 'Interface',
  theme: 'Theme',
  accentColor: 'Accent color',
  tabPosition: 'Tab position',
  arrangeTabs: 'Arrange tabs',
  individualTabSettings: "Individual tab's settings",
  optionsAndMenus: 'Options and menus',
  headsetBluetoothSpeakers: 'Headset, Bluetooth & Speakers',
  pauseWhenDisconnected: 'Pause when disconnected',
  resumeOnlyIfPausedByDisconnect: 'Resume only if paused by disconnected before',
  resumeOnBluetoothConnect: 'Resume on bluetooth connect',
  resumeOnWiredConnect: 'Resume on wired headset/speaker connect',
  preventUnwantedAutoplay: 'Prevent unwanted autoplay',
  headsetDoublePress: "Earphone button's Double-press action",
  headsetTriplePress: "Earphone button's Triple-press action",
  doNothing: 'Do nothing',
  nextSong: 'Next song',
  previousSong: 'Previous song',
  headsetFastForwardHint: "On each earphone's button's press >= 4, you can do Fast-Forward.",
  headsetDelayLink: "Tap here to know allowed delays between two consecutive presses of earphone's button",
  headsetDelayTitle: "Allowed delays between two consequent presses of earphone's button",
  headsetDelayPresses: 'For 2nd press, and 3rd press actions: 700 millisecond',
  headsetDelayFastForward:
    'For >4th press: 3 second (big delay allowed here, so you can fast-forward the song comfortably.)',
  headsetDelayReadonly: "This is just for information. You can't change anything here.",
  headsetDeviceNote: "Note: Earphone's button actions may not work on some devices! Tap to read the reason.",
  headsetDeviceReason:
    "Some manufacturers are putting their own layers of codes on stock android, such devices handle the earphone's button by its own and don't allow an app to intercept. So device just tell Cadence to play next/previous song. But never tell that earphone's button is pressed. We can't do anything about it.",
  homeScreenWidgets: 'HomeScreen widgets',
  widgetTheme: 'Widget theme:',
  matchWithSystem: 'Match with system',
  adaptFromAlbumArt: 'Adapt from album art',
  transparency: 'Transparency',
  widgetSimple: 'SIMPLE',
  widgetAdvanced: 'ADVANCED',
  widgetQueue: 'CURRENT QUEUE',
  albumArt: 'Album art',
  addToPlaylists: 'Add to playlists',
  addRemoveFavourite: 'Add/Remove favourite',
  seekButtons: 'Fast-forward and rewind buttons',
  widgetPreview: 'Preview',
  cadenceLockScreen: 'Cadence lock-screen',
  cadenceLockScreenIntro: 'Cadence Lock-Screen enables basic music controls above your default lock screen.',
  cadenceLockScreenNote: "Note: Unlocking Cadence LockScreen doesn't unlock your default lock-screen.",
  cadenceLockScreenToggle: 'Cadence Lock-Screen',
  lockScreenBackground: 'Background',
  lockScreenWallpaper: 'Wallpaper',
  lockScreenSwipeTracks: 'Swipe-up for next song and swipe-down for previous song',
  lockScreenShowQueueLyrics: 'Show currently playing queue and Lyrics',
  lockScreenPlaylistInsteadOfClose: 'Show "Add to playlist" instead of "Close button" when music is playing',
  lockScreenHideIfPaused: "Don't show Cadence-LockScreen if audio is paused for more than 1 minute",
  lockScreenHideIfUnlocked: "Don't show Cadence-LockScreen if device is already unlocked when display is turned on.",
  lockScreenHideIfUnlockedHint: 'When the phone is already unlocked, turning the display on opens the normal Cadence app instead of the lock-screen controls.',
  lockScreenKeepAwake: 'Keep screen on, when Cadence Lock-Screen is being shown',
  lockScreenLyricsKeepAwake: 'Keep screen on, when lyrics are being shown',
  lockScreenUnlock: 'Unlock',
  lockScreenClose: 'Close',
  lockScreenLyrics: 'Lyrics',
  lockScreenQueue: 'Queue',
  lockScreenCloseHint: 'Close',
  lockScreenBack: 'Back',
  lockScreenSearchQueue: 'Search queue',
  lockScreenPlayAll: 'Play all',
  lightTheme: 'Light theme',
  darkTheme: 'Dark theme',
  blackAmoled: 'Black (AMOLED)',
  dayNight: 'Day/Night time',
  followSystem: "Follow system's light/dark theme",
  top: 'Top',
  bottom: 'Bottom',
  search: 'Search',
  equalizer: 'Equalizer',
  sleepTimer: 'Sleep timer',
  scan: 'Scan',
  settings: 'Settings',
  helpAndInfo: 'Help and info',
  closeApp: 'Close app',
  nowPlaying: 'Now playing',
  queues: 'Queues',
  folders: 'Folders',
  albums: 'Albums',
  artists: 'Artists',
  genres: 'Genres',
  songs: 'Songs',
  playlists: 'Playlists',
  comingSoon: 'This section will be available in a later update.',
  scanLibrary: 'Scan library',
  scanning: 'Scanning…',
  advancedScanLater: 'Advanced scan will be added later. A normal scan already refreshes the local library.',
  sleepAfterTime: 'Stop after time',
  sleepAfterSongs: 'Stop after songs',
  off: 'Off',
  helpBody:
    'Cadence is an offline music player for songs already stored on this device. It does not stream or download music.',
  noGenres: 'No genres',
  noGenresHint: 'Genre tags from your local files will show up here.',
  moveUp: 'Up',
  moveDown: 'Down',
  audio: 'Audio',
  audioFocus: 'Audio focus',
  playSpeedAndPitch: 'Play speed and Pitch',
  pauseDuringCalls: 'Pause music during phone calls',
  pauseDuringCallsOff: 'Music keeps playing at the audio level below',
  resumeAfterCall: 'Resume after call ends',
  audioLevel: 'Audio level',
  audioLevelDuringCalls: 'Music volume during phone calls',
  gaplessPlayback: 'Gapless playback',
  fadeIn: 'Fade-in volume when play',
  fadeOut: 'Fade-out volume when play',
  volume: 'Volume',
  blockZeroVolume: 'Do not allow playback if audio volume is 0',
  pauseWhenMuted: 'Pause when audio is muted',
  resumeWhenUnmuted: 'Resume when audio is un-muted',
  on: 'On',
  searchSettings: 'Search settings',
  alwaysOn: 'Always on',
} as const;

export type TranslationKey = keyof typeof en;

type Dictionary = Record<string, string>;

const dictionaries: Record<LanguageId, Dictionary> = {
  en: {},
  hi,
  ja,
  ur,
  ko,
  id,
  es,
  ar,
  zh,
  pt,
  fr,
  de,
  bn,
  ta,
};

export type TranslationVars = Record<string, string | number>;

// Phrases are looked up by their English text, so a missing entry falls back to English.
export function translatePhrase(language: LanguageId, phrase: string, vars?: TranslationVars): string {
  const dictionary = dictionaries[language];
  const text = dictionary && Object.prototype.hasOwnProperty.call(dictionary, phrase) ? dictionary[phrase] : phrase;
  if (!vars) {
    return text;
  }
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function translate(language: LanguageId, key: TranslationKey): string {
  return translatePhrase(language, en[key]);
}

export function translateCount(language: LanguageId, count: number, singular: string): string {
  return translatePhrase(language, count === 1 ? `{count} ${singular}` : `{count} ${singular}s`, { count });
}

// Placeholder metadata written by the scanner. Real tags are left untouched.
const METADATA_PLACEHOLDERS = new Set(['Unknown artist', 'Unknown album', 'Unknown genre', 'Unknown composer', 'Storage']);

export function translateMetadata(language: LanguageId, value: string): string {
  return METADATA_PLACEHOLDERS.has(value) ? translatePhrase(language, value) : value;
}

const BUILT_IN_QUEUES = new Set([
  'All songs',
  'Favourites',
  'Recently added',
  'Recently played',
  'Most played',
  'Not played',
  'Selected songs',
  'Search',
  'Now playing',
]);

export function translateQueueName(language: LanguageId, value: string, sourceType: QueueSourceType): string {
  if (sourceType === 'playlist') {
    return value;
  }
  if (sourceType === 'folder' && value.endsWith(' · all songs')) {
    return `${translateMetadata(language, value.slice(0, -' · all songs'.length))} · ${translatePhrase(language, 'all songs')}`;
  }
  const builtIn = sourceType !== 'album' && sourceType !== 'artist' && sourceType !== 'genre' && sourceType !== 'folder';
  return builtIn && BUILT_IN_QUEUES.has(value) ? translatePhrase(language, value) : translateMetadata(language, value);
}

export function localeTag(language: LanguageId): string {
  return language === 'en' ? 'en-US' : language === 'zh' ? 'zh-CN' : language;
}
