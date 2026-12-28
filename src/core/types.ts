export type RepeatMode = 'off' | 'all' | 'one';

export type ThemePreference = 'system' | 'light' | 'dark' | 'amoled' | 'dayNight';

export type AccentColorId =
  | 'golden'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'silver'
  | 'purple'
  | 'magenta'
  | 'cyan'
  | 'orange';

export type LanguageId =
  | 'en'
  | 'hi'
  | 'ja'
  | 'ur'
  | 'ko'
  | 'id'
  | 'es'
  | 'ar'
  | 'zh'
  | 'pt'
  | 'fr'
  | 'de'
  | 'bn'
  | 'ta';

export type TabPosition = 'top' | 'bottom';

export type TabId =
  | 'nowPlaying'
  | 'queues'
  | 'folders'
  | 'albums'
  | 'artists'
  | 'genres'
  | 'songs'
  | 'playlists';

export type SortKey = 'title' | 'artist' | 'album' | 'duration' | 'dateAdded';

export type QueueSourceType =
  | 'songs'
  | 'album'
  | 'artist'
  | 'genre'
  | 'folder'
  | 'playlist'
  | 'favorites'
  | 'recent'
  | 'mostPlayed'
  | 'recentlyAdded'
  | 'notPlayed'
  | 'custom';

export type Track = {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  artistId: string;
  genre: string;
  composer: string;
  dateModified: number;
  durationMs: number;
  trackNumber: number;
  year: number;
  folderPath: string;
  folderName: string;
  filename: string;
  artworkUri: string | null;
  dateAdded: number;
  playCount: number;
  lastPlayedAt: number | null;
  favorite: boolean;
};

export type Album = {
  id: string;
  title: string;
  artist: string;
  artworkUri: string | null;
  trackCount: number;
  durationMs: number;
  year: number;
};

export type Artist = {
  id: string;
  name: string;
  trackCount: number;
  albumCount: number;
};

export type Genre = {
  id: string;
  name: string;
  trackCount: number;
};

export type Folder = {
  path: string;
  name: string;
  trackCount: number;
  childFolderCount: number;
};

export type Playlist = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  trackCount: number;
};

export type PlaybackQueue = {
  id: string;
  name: string;
  sourceType: QueueSourceType;
  sourceId: string | null;
  currentIndex: number;
  positionMs: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  updatedAt: number;
  trackIds: string[];
};

export type AlbumArtTapAction = 'nothing' | 'lyrics' | 'viewArt' | 'playPause';

export type HeadsetPressAction = 'nothing' | 'next' | 'previous';

export type WidgetThemePreference = 'light' | 'dark' | 'system' | 'album';

export type LockScreenBackground = 'album' | 'amoled' | 'wallpaper';

export type WidgetControls = {
  albumArt: boolean;
  addToPlaylists: boolean;
  favorite: boolean;
  seekButtons: boolean;
};

export type AppSettings = {
  theme: ThemePreference;
  accentColor: AccentColorId;
  language: LanguageId;
  tabPosition: TabPosition;
  tabOrder: TabId[];
  tabOrderRevision: number;
  minDurationMs: number;
  resumeOnLaunch: boolean;
  folderView: 'hierarchical' | 'linear';
  pauseDuringCalls: boolean;
  resumeAfterCall: boolean;
  audioFocusLevel: number;
  gaplessPlayback: boolean;
  fadeInMs: number;
  fadeOutMs: number;
  blockPlaybackAtZeroVolume: boolean;
  pauseWhenMuted: boolean;
  resumeWhenUnmuted: boolean;
  albumArtTap: AlbumArtTapAction;
  pauseWhenDisconnected: boolean;
  resumeOnlyIfPausedByDisconnect: boolean;
  resumeOnBluetoothConnect: boolean;
  resumeOnWiredConnect: boolean;
  preventUnwantedAutoplay: boolean;
  headsetDoublePress: HeadsetPressAction;
  headsetTriplePress: HeadsetPressAction;
  widgetTheme: WidgetThemePreference;
  widgetTransparency: number;
  widgetSimple: WidgetControls;
  widgetAdvanced: WidgetControls;
  widgetQueue: WidgetControls;
  lockScreenEnabled: boolean;
  lockScreenBackground: LockScreenBackground;
  lockScreenWallpaperUri: string | null;
  lockScreenSwipeTracks: boolean;
  lockScreenShowQueueLyrics: boolean;
  lockScreenSeekButtons: boolean;
  lockScreenPlaylistInsteadOfClose: boolean;
  lockScreenHideIfPaused: boolean;
  lockScreenHideIfUnlocked: boolean;
  lockScreenKeepAwake: boolean;
  lockScreenLyricsKeepAwake: boolean;
};
