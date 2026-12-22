import { SafeAreaView } from 'react-native-safe-area-context';

import { NowPlayingPane } from '@/features/player/NowPlayingPane';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

export default function NowPlayingScreen() {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <NowPlayingPane />
    </SafeAreaView>
  );
}
