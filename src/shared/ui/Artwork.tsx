import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { artworkRevision, loadTrackArtwork, subscribeArtwork } from '@/features/library/artwork';
import { useAppTheme } from '@/shared/hooks/useAppTheme';

type Props = {
  uri?: string | null;
  trackId?: string;
  size: number;
  radius?: number;
};

export function Artwork({ uri, trackId, size, radius = 10 }: Props) {
  const { colors } = useAppTheme();
  const [resolvedState, setResolved] = useState<string | null>(trackId ? null : (uri ?? null));
  const [seenTrackId, setSeenTrackId] = useState(trackId);
  if (trackId !== seenTrackId) {
    setSeenTrackId(trackId);
    setResolved(null);
  }
  const resolved = trackId ? resolvedState : (uri ?? null);
  const [revision, setRevision] = useState(artworkRevision);

  useEffect(() => subscribeArtwork(() => setRevision(artworkRevision())), []);

  useEffect(() => {
    if (!trackId) {
      return;
    }
    let alive = true;
    void loadTrackArtwork(trackId, uri).then((next) => {
      if (alive) {
        setResolved(next);
      }
    });
    return () => {
      alive = false;
    };
  }, [trackId, uri, revision]);

  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: radius, backgroundColor: colors.card }]}>
      {resolved ? (
        <Image
          recyclingKey={trackId ?? resolved}
          cachePolicy="memory-disk"
          source={{ uri: resolved, cacheKey: trackId ? `track-${trackId}-${revision}` : resolved }}
          style={{ width: size, height: size, borderRadius: radius }}
          contentFit="cover"
          transition={120}
        />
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
