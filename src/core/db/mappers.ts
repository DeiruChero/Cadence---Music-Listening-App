import type { PlaybackQueue, Playlist, RepeatMode, Track } from '@/core/types';

export type TrackRow = {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  album_id: string;
  artist_id: string;
  duration_ms: number;
  track_number: number;
  year: number;
  folder_path: string;
  folder_name: string;
  filename: string;
  artwork_uri: string | null;
  genre: string;
  composer: string;
  date_modified: number;
  date_added: number;
  play_count: number;
  last_played_at: number | null;
  favorite: number;
};

export type PlaylistRow = {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
  track_count: number;
};

export type QueueRow = {
  id: string;
  name: string;
  source_type: PlaybackQueue['sourceType'];
  source_id: string | null;
  current_index: number;
  position_ms: number;
  shuffle: number;
  repeat_mode: RepeatMode;
  updated_at: number;
};

export function mapTrack(row: TrackRow): Track {
  return {
    id: row.id,
    uri: row.uri,
    title: row.title,
    artist: row.artist,
    album: row.album,
    albumId: row.album_id,
    artistId: row.artist_id,
    durationMs: row.duration_ms,
    trackNumber: row.track_number,
    year: row.year,
    folderPath: row.folder_path,
    folderName: row.folder_name,
    filename: row.filename,
    artworkUri: row.artwork_uri,
    genre: row.genre || 'Unknown genre',
    composer: row.composer || 'Unknown composer',
    dateModified: row.date_modified || row.date_added,
    dateAdded: row.date_added,
    playCount: row.play_count,
    lastPlayedAt: row.last_played_at,
    favorite: row.favorite === 1,
  };
}

export function mapPlaylist(row: PlaylistRow): Playlist {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    trackCount: row.track_count,
  };
}

export function mapQueue(row: QueueRow, trackIds: string[]): PlaybackQueue {
  return {
    id: row.id,
    name: row.name,
    sourceType: row.source_type,
    sourceId: row.source_id,
    currentIndex: row.current_index,
    positionMs: row.position_ms,
    shuffle: row.shuffle === 1,
    repeatMode: row.repeat_mode,
    updatedAt: row.updated_at,
    trackIds,
  };
}
