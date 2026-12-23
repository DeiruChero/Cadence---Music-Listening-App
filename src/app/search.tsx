import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLibraryStore } from '@/features/library/libraryStore';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { usePlayerStore } from '@/features/player/playerStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { KeyboardArea } from '@/shared/ui/KeyboardArea';
import { SongList } from '@/shared/ui/SongList';

export default function SearchScreen() {
  const { colors } = useAppTheme();
  const tracks = useLibraryStore((state) => state.tracks);
  const playCollection = usePlayerStore((state) => state.playCollection);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <KeyboardArea>
        <SongList
          listKey="search"
          tracks={tracks}
          autoFocusSearch
          onPlay={(ordered, startIndex) =>
            void playCollection({
              tracks: ordered,
              startIndex,
              name: 'Search',
              sourceType: 'custom',
              resumeIfSameSource: false,
            })
          }
        />
        <MiniPlayer onOpen={() => router.push('/now-playing')} />
      </KeyboardArea>
    </SafeAreaView>
  );
}
