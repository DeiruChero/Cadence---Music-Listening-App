import MusicLibrary from '../../../modules/music-library';

const cache = new Map<string, Promise<string | null>>();
const listeners = new Set<() => void>();
let revision = 0;

export function artworkRevision(): number {
  return revision;
}

export function subscribeArtwork(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function forgetTrackArtwork(trackId: string): void {
  cache.delete(trackId);
  revision += 1;
  listeners.forEach((listener) => listener());
}

// Prefer a user-chosen picture, then the picture stored in the song file.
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
