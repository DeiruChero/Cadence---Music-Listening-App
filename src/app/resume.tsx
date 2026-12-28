import { router } from 'expo-router';
import { useEffect } from 'react';

import { usePlayerStore } from '@/features/player/playerStore';
import { resumePlayback } from '@/features/shortcuts/cadenceActions';

export default function ResumeShortcutScreen() {
  const playerReady = usePlayerStore((state) => state.ready);

  useEffect(() => {
    if (!playerReady) {
      return;
    }
    resumePlayback();
    router.dismissTo('/');
  }, [playerReady]);
  return null;
}
