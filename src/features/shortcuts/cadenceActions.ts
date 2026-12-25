import { router } from 'expo-router';

import { sortSongs } from '@/core/songSort';
import { useLibraryStore } from '@/features/library/libraryStore';
import { DEFAULT_LIST_SORT, useSortStore } from '@/features/library/sortStore';
import { usePlayerStore } from '@/features/player/playerStore';

export async function shuffleAllSongs(): Promise<void> {
  await useSortStore.getState().hydrate();
  const libraryTracks = useLibraryStore.getState().tracks;
  const songSort = useSortStore.getState().lists.songs ?? DEFAULT_LIST_SORT;
  const ordered = sortSongs(libraryTracks, songSort.sort, songSort.reversed, songSort.seed).map((entry) => entry.track);
  if (ordered.length === 0) {
    return;
  }
  await usePlayerStore.getState().playCollection({
    tracks: ordered,
    startIndex: 0,
    name: 'All songs',
    sourceType: 'songs',
    resumeIfSameSource: false,
    shuffle: true,
  });
}

export function resumePlayback(): void {
  const player = usePlayerStore.getState();
  if (player.tracks.length === 0) {
    return;
  }
  if (!player.isPlaying) {
    player.togglePlay();
  }
}

export function openSearch(): void {
  router.push('/search');
}

export function handleCadenceAction(target: string): boolean {
  if (target === 'search') {
    openSearch();
    return true;
  }
  if (target === 'shuffle') {
    void shuffleAllSongs();
    return true;
  }
  if (target === 'resume') {
    resumePlayback();
    return true;
  }
  return false;
}

