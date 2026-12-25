import { create } from 'zustand';

import {
  getAlbums,
  getArtists,
  getFavoriteTracks,
  getFolders,
  getGenres,
  getMostPlayedTracks,
  getRecentTracks,
  getTracks,
  searchTracks,
  setFavorite,
  setFavorites,
} from '@/core/db/libraryRepo';
import { getPlaylists } from '@/core/db/playlistRepo';
import { getQueues } from '@/core/db/queueRepo';
import type { Album, Artist, Folder, Genre, PlaybackQueue, Playlist, SortKey, Track } from '@/core/types';

import { getLibraryPermission, isExpoGo, requestLibraryPermission } from './permissions';
import { scanDeviceLibrary } from './scanner';

type LibraryState = {
  ready: boolean;
  scanning: boolean;
  permissionGranted: boolean;
  error: string | null;
  sort: SortKey;
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  folders: Folder[];
  genres: Genre[];
  playlists: Playlist[];
  queues: PlaybackQueue[];
  favorites: Track[];
  favoriteIds: Set<string>;
  recents: Track[];
  mostPlayed: Track[];
  bootstrap: () => Promise<void>;
  requestAccess: () => Promise<void>;
  rescan: () => Promise<void>;
  refresh: () => Promise<void>;
  refreshPlaybackStats: () => Promise<void>;
  setSort: (sort: SortKey) => Promise<void>;
  toggleTrackFavorite: (trackId: string) => Promise<void>;
  setTracksFavorite: (trackIds: string[], favorite: boolean) => Promise<void>;
  search: (query: string) => Promise<Track[]>;
};

async function loadCollections(sort: SortKey, linearFolders: boolean) {
  const [tracks, albums, artists, genres, folders, playlists, queues, favorites, recents, mostPlayed] =
    await Promise.all([
      getTracks(sort),
      getAlbums(),
      getArtists(),
      getGenres(),
      getFolders(linearFolders),
      getPlaylists(),
      getQueues(),
      getFavoriteTracks(),
      getRecentTracks(),
      getMostPlayedTracks(),
    ]);

  const favoriteIds = new Set(favorites.map((track) => track.id));

  return { tracks, albums, artists, genres, folders, playlists, queues, favorites, favoriteIds, recents, mostPlayed };
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  ready: false,
  scanning: false,
  permissionGranted: false,
  error: null,
  sort: 'title',
  tracks: [],
  albums: [],
  artists: [],
  folders: [],
  genres: [],
  playlists: [],
  queues: [],
  favorites: [],
  favoriteIds: new Set(),
  recents: [],
  mostPlayed: [],
  bootstrap: async () => {
    try {
      if (isExpoGo()) {
        set({
          permissionGranted: false,
          error: 'Expo Go cannot read local music files. Install the Cadence development build with npx expo run:android.',
        });
        await get().refresh();
        return;
      }

      const granted = await getLibraryPermission();
      set({ permissionGranted: granted });
      if (granted) {
        await get().rescan();
      } else {
        await get().refresh();
      }
    } catch (error) {
      set({
        permissionGranted: false,
        error: error instanceof Error ? error.message : 'Could not start the music library.',
      });
    } finally {
      set({ ready: true });
    }
  },
  requestAccess: async () => {
    if (isExpoGo()) {
      set({
        permissionGranted: false,
        error: 'Expo Go cannot read local music files. Install the Cadence development build with npx expo run:android.',
      });
      return;
    }

    try {
      const granted = await requestLibraryPermission();
      set({
        permissionGranted: granted,
        error: granted ? null : 'Music access is required to scan songs on this device.',
      });
      if (granted) {
        await get().rescan();
      }
    } catch (error) {
      set({
        permissionGranted: false,
        error: error instanceof Error ? error.message : 'Could not request music access.',
      });
    }
  },
  rescan: async () => {
    set({ scanning: true, error: null });
    try {
      await scanDeviceLibrary();
      await get().refresh();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Could not scan the music library.' });
    } finally {
      set({ scanning: false, ready: true });
    }
  },
  refresh: async () => {
    const collections = await loadCollections(get().sort, false);
    set(collections);
  },
  refreshPlaybackStats: async () => {
    const [recents, mostPlayed, favorites] = await Promise.all([getRecentTracks(), getMostPlayedTracks(), getFavoriteTracks()]);
    set({ recents, mostPlayed, favorites, favoriteIds: new Set(favorites.map((track) => track.id)) });
  },
  setSort: async (sort) => {
    set({ sort, tracks: await getTracks(sort) });
  },
  toggleTrackFavorite: async (trackId) => {
    const favoriteIds = new Set(get().favoriteIds);
    const favorite = !favoriteIds.has(trackId);
    if (favorite) {
      favoriteIds.add(trackId);
    } else {
      favoriteIds.delete(trackId);
    }
    set({ favoriteIds });
    await setFavorite(trackId, favorite);
    await get().refresh();
  },
  setTracksFavorite: async (trackIds, favorite) => {
    await setFavorites(trackIds, favorite);
    await get().refresh();
  },
  search: async (query) => {
    if (!query.trim()) {
      return [];
    }
    return searchTracks(query);
  },
}));
