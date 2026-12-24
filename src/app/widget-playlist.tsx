import { router } from 'expo-router';
import { View } from 'react-native';

import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { PlaylistPicker } from '@/shared/ui/PlaylistPicker';

export default function WidgetPlaylistScreen() {
  const { colors } = useAppTheme();
  const track = usePlayerStore((state) => state.tracks[state.currentIndex] ?? null);

  if (!track) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return <PlaylistPicker tracks={[track]} onClose={() => router.back()} />;
}
