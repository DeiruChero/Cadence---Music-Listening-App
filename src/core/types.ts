export type RepeatMode = 'off' | 'all' | 'one';

export type ThemePreference = 'system' | 'light' | 'dark';

export type SortKey = 'title' | 'artist' | 'album' | 'duration' | 'dateAdded';

export type QueueSourceType =
  | 'songs'
  | 'album'
  | 'artist'
  | 'folder'
  | 'playlist'
  | 'favorites'
  | 'recent'
  | 'mostPlayed'
  | 'custom';

export type Track = {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  artistId: string;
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

export type AppSettings = {
  theme: ThemePreference;
  minDurationMs: number;
  resumeOnLaunch: boolean;
  folderView: 'hierarchical' | 'linear';
};
