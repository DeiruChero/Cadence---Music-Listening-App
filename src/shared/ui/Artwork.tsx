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
  // Shows the whole image inside these bounds instead of cropping it to a square.
  fit?: { width: number; height: number };
};

export function Artwork({ uri, trackId, size, radius = 10, fit }: Props) {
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

  const [aspect, setAspect] = useState<{ key: string; ratio: number } | null>(null);
  const cacheKey = trackId ? `track-${trackId}-${revision}` : (resolved ?? '');
  let frameWidth = size;
  let frameHeight = size;
  if (fit && resolved) {
    const ratio = aspect?.key === cacheKey ? aspect.ratio : 1;
    frameWidth = Math.floor(Math.min(fit.width, fit.height * ratio));
    frameHeight = Math.floor(frameWidth / ratio);
  }

  return (
    <View style={[styles.wrap, { width: frameWidth, height: frameHeight, borderRadius: radius, backgroundColor: colors.card }]}>
      {resolved ? (
        <Image
          recyclingKey={trackId ?? resolved}
          cachePolicy="memory-disk"
          source={{ uri: resolved, cacheKey }}
          style={{ width: frameWidth, height: frameHeight, borderRadius: radius }}
          contentFit={fit ? 'contain' : 'cover'}
          onLoad={
            fit
              ? ({ source }) => {
                  if (source.width > 0 && source.height > 0) {
                    setAspect({ key: cacheKey, ratio: source.width / source.height });
                  }
                }
              : undefined
          }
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
