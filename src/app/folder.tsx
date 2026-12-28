import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { CollectionList } from '@/features/library/CollectionList';
import { useLibraryStore } from '@/features/library/libraryStore';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { TrackListScreen } from '@/shared/ui/TrackListScreen';

function belongsTo(folderPath: string, current: string): boolean {
  return folderPath === current || folderPath.startsWith(`${current}/`);
}

export default function FolderScreen() {
  const { tr, count, meta } = useI18n();
  const { path, mode } = useLocalSearchParams<{ path: string; mode?: string }>();
  const current = decodeURIComponent(path ?? '');
  const folders = useLibraryStore((state) => state.folders);
  const tracks = useLibraryStore((state) => state.tracks);
  const { colors } = useAppTheme();
  const linear = mode === 'linear';
  const folderName = current.split('/').filter(Boolean).pop();
  const title = folderName ?? 'Folder';

  const childFolders = useMemo(() => {
    if (linear) {
      return [];
    }

    const children = new Map<string, number>();
    for (const folder of folders) {
      if (!belongsTo(folder.path, current) || folder.path === current) {
        continue;
      }
      const rest = folder.path.slice(current.length).replace(/^\//, '');
      const childName = rest.split('/')[0];
      if (!childName) {
        continue;
      }
      children.set(childName, (children.get(childName) ?? 0) + folder.trackCount);
    }

    return [...children.entries()].map(([name, trackCount]) => ({
      id: `${current}/${name}`,
      title: name,
      subtitle: count(trackCount, 'song'),
      icon: 'folder' as const,
    }));
  }, [count, current, folders, linear]);

  const folderTracks = tracks.filter((track) => track.folderPath === current);
  const nestedTracks = tracks.filter((track) => belongsTo(track.folderPath, current));

  if (!linear && childFolders.length > 0) {
    const items = [
      ...(folderTracks.length > 0
        ? [
            {
              id: '__songs__',
              title: tr('Songs in this folder'),
              subtitle: count(folderTracks.length, 'song'),
              icon: 'musical-notes' as const,
            },
          ]
        : []),
      {
        id: '__all__',
        title: tr('Play all songs in this tree'),
        subtitle: count(nestedTracks.length, 'song'),
        icon: 'play' as const,
      },
      ...childFolders,
    ];

    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Stack.Screen options={{ title: folderName ? meta(title) : tr('Folder'), headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.text }} />
        <CollectionList
          data={items}
          onPress={(item) => {
            if (item.id === '__songs__') {
              router.push({ pathname: '/folder', params: { path: current, mode: 'linear' } });
              return;
            }
            if (item.id === '__all__') {
              router.push({ pathname: '/folder', params: { path: `${current}::all`, mode: 'linear' } });
              return;
            }
            router.push({ pathname: '/folder', params: { path: item.id, mode: 'hierarchical' } });
          }}
        />
      </View>
    );
  }

  const listTracks = current.endsWith('::all')
    ? tracks.filter((track) => belongsTo(track.folderPath, current.replace(/::all$/, '')))
    : folderTracks;

  return (
    <TrackListScreen
      title={current.endsWith('::all') ? `${title.replace('::all', '')} · all songs` : title}
      tracks={listTracks}
      sourceType="folder"
      sourceId={current}
    />
  );
}
