import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  uri?: string | null;
  size: number;
  radius?: number;
};

export function Artwork({ uri, size, radius = 10 }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: radius, backgroundColor: colors.card }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} contentFit="cover" />
      ) : (
        <Ionicons name="musical-notes" size={size * 0.42} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
