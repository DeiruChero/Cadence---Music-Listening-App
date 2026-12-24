import { Ionicons } from '@expo/vector-icons';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { formatCount } from '@/core/format';
import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { Artwork } from '@/shared/ui/Artwork';
import { PressableScale } from '@/shared/ui/PressableScale';

export type CollectionItem = {
  id: string;
  title: string;
  subtitle: string;
  artworkUri?: string | null;
  icon?: keyof typeof Ionicons.glyphMap;
};

type Props = {
  data: CollectionItem[];
  onPress: (item: CollectionItem) => void;
};

export function CollectionList({ data, onPress }: Props) {
  const { colors } = useAppTheme();

  return (
    <FlatList
      data={data}
      keyExtractor={(item, index) => `${item.id}::${index}`}
      renderItem={({ item }) => (
        <PressableScale onPress={() => onPress(item)} style={[styles.row, { borderBottomColor: colors.border }]}>
          {item.artworkUri !== undefined ? (
            <Artwork uri={item.artworkUri} size={52} />
          ) : (
            <View style={[styles.iconWrap, { backgroundColor: colors.card }]}>
              <Ionicons name={item.icon ?? 'folder'} size={22} color={colors.accent} />
            </View>
          )}
          <View style={styles.meta}>
            <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
              {item.title}
            </Text>
            <Text numberOfLines={1} style={[styles.subtitle, { color: colors.muted }]}>
              {item.subtitle}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </PressableScale>
      )}
    />
  );
}

export function albumSubtitle(artist: string, trackCount: number) {
  return `${artist} · ${formatCount(trackCount, 'song')}`;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
  },
});
