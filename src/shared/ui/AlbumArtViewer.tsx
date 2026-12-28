import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { useAppTheme } from '@/shared/hooks/useAppTheme';
import { useI18n } from '@/shared/hooks/useI18n';
import { AppModal } from './AppModal';

import { Artwork } from './Artwork';

type Props = {
  visible: boolean;
  uri?: string | null;
  trackId?: string;
  onClose: () => void;
};

export function AlbumArtViewer({ visible, uri, trackId, onClose }: Props) {
  const { tr } = useI18n();
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.floor(Math.min(width - 32, height - 160));

  return (
    <AppModal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.viewer}>
        <Artwork uri={uri} trackId={trackId} size={size} radius={0} fit={{ width: width - 32, height: height - 200 }} />
        <Pressable onPress={onClose} style={[styles.close, { backgroundColor: colors.card }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{tr('Close')}</Text>
        </Pressable>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  viewer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: '#000' },
  close: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
});
