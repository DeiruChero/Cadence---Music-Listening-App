import { router } from 'expo-router';
import { useEffect } from 'react';

import { useLibraryStore } from '@/features/library/libraryStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { shuffleAllSongs } from '@/features/shortcuts/cadenceActions';

export default function ShuffleShortcutScreen() {
  const libraryReady = useLibraryStore((state) => state.ready);
  const playerReady = usePlayerStore((state) => state.ready);

  useEffect(() => {
    if (!libraryReady || !playerReady) {
      return;
    }
    void shuffleAllSongs().finally(() => {
      router.dismissTo('/');
    });
  }, [libraryReady, playerReady]);
  return null;
}
