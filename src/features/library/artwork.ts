import MusicLibrary from '../../../modules/music-library';

const cache = new Map<string, Promise<string | null>>();

// Prefer the picture stored in the song file. Album-art URIs from Android can belong to a different song.
export function loadTrackArtwork(trackId: string, fallback?: string | null): Promise<string | null> {
  const cached = cache.get(trackId);
  if (cached) {
    return cached;
  }

  const pending = (async () => {
    if (MusicLibrary?.getTrackArtwork) {
      try {
        return (await MusicLibrary.getTrackArtwork(trackId)) ?? null;
      } catch {
        return null;
      }
    }
    return fallback ?? null;
  })();

  cache.set(trackId, pending);
  return pending;
}
