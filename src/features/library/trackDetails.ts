import MusicLibrary from '../../../modules/music-library';

export type TrackDetails = {
  location: string;
  size: number;
  mimeType: string;
  format: string;
  encoding: string;
  bitrate: number;
  sampleRate: number;
  bitsPerSample: number;
  channels: number;
  comment: string;
  discNumber: number;
  lyrics: string;
  syncedLyrics: string;
  title?: string;
  artist?: string;
  album?: string;
  composer?: string;
  genre?: string;
  trackNumber?: number;
  year?: number;
};

const EMPTY: TrackDetails = {
  location: '',
  size: 0,
  mimeType: '',
  format: '',
  encoding: '',
  bitrate: 0,
  sampleRate: 0,
  bitsPerSample: 0,
  channels: 0,
  comment: '',
  discNumber: 0,
  lyrics: '',
  syncedLyrics: '',
};

export async function loadTrackDetails(trackId: string): Promise<TrackDetails> {
  try {
    const raw = await MusicLibrary?.getTrackDetails?.(trackId);
    if (!raw) {
      return EMPTY;
    }
    return { ...EMPTY, ...(JSON.parse(raw) as Partial<TrackDetails>) };
  } catch {
    return EMPTY;
  }
}

export function formatBytes(size: number): string {
  if (size <= 0) return 'Unknown';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(value: number | null, locale?: string): string {
  if (!value) return 'Never';
  return new Date(value).toLocaleString(locale && locale !== 'en-US' ? locale : undefined);
}
