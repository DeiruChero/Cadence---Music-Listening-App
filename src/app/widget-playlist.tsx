import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { PlaylistPicker } from '@/shared/ui/PlaylistPicker';

function closeWidgetPlaylist() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export default function WidgetPlaylistScreen() {
  const { colors } = useAppTheme();
  const playerReady = usePlayerStore((state) => state.ready);
  const track = usePlayerStore((state) => state.tracks[state.currentIndex] ?? null);

  useEffect(() => {
    if (playerReady && !track) {
      closeWidgetPlaylist();
    }
  }, [playerReady, track]);

  if (!track) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return <PlaylistPicker tracks={[track]} onClose={closeWidgetPlaylist} />;
}
