import type { NativeAudioTrack } from '../../../modules/music-library';

import type { Album, Artist, Folder, Genre, SortKey, Track } from '@/core/types';

import { getDatabase, withWriteTransaction } from './client';
import { mapTrack, type TrackRow } from './mappers';

const SORT_SQL: Record<SortKey, string> = {
  title: 'title COLLATE NOCASE ASC',
  artist: 'artist COLLATE NOCASE ASC, title COLLATE NOCASE ASC',
  album: 'album COLLATE NOCASE ASC, track_number ASC, title COLLATE NOCASE ASC',
  duration: 'duration_ms DESC',
  dateAdded: 'date_added DESC',
};

export async function replaceLibrary(tracks: NativeAudioTrack[]): Promise<void> {
  const db = await getDatabase();
  const existing = await db.getAllAsync<{
    id: string;
    play_count: number;
    last_played_at: number | null;
    favorite: number;
  }>('SELECT id, play_count, last_played_at, favorite FROM tracks');
  const stats = new Map(existing.map((row) => [row.id, row]));

  await withWriteTransaction(async (db) => {
    await db.runAsync('DELETE FROM tracks');
    for (const track of tracks) {
      const previous = stats.get(track.id);
      await db.runAsync(
        `INSERT INTO tracks (
          id, uri, title, artist, album, album_id, artist_id, duration_ms, track_number, year,
          folder_path, folder_name, filename, artwork_uri, genre, composer, date_modified, date_added, play_count, last_played_at, favorite
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        track.id,
        track.uri,
        track.title,
        track.artist,
        track.album,
        track.albumId,
        track.artistId,
        Math.round(track.durationMs),
        track.trackNumber,
        track.year,
        track.folderPath,
        track.folderName,
        track.filename,
        track.artworkUri,
        track.genre || 'Unknown genre',
        track.composer || 'Unknown composer',
        Math.round(track.dateModified || track.dateAdded),
        Math.round(track.dateAdded),
        previous?.play_count ?? 0,
        previous?.last_played_at ?? null,
        previous?.favorite ?? 0,
      );
    }
  });
}

export async function getTracks(sort: SortKey = 'title', minDurationMs = 0): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE duration_ms >= ? ORDER BY ${SORT_SQL[sort]}`,
    minDurationMs,
  );
  return rows.map(mapTrack);
}

export async function getTrackById(id: string): Promise<Track | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TrackRow>('SELECT * FROM tracks WHERE id = ?', id);
  return row ? mapTrack(row) : null;
}

export async function getTracksByIds(ids: string[]): Promise<Track[]> {
  if (ids.length === 0) {
    return [];
  }

  const db = await getDatabase();
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE id IN (${placeholders})`,
    ...ids,
  );
  const byId = new Map(rows.map((row) => [row.id, mapTrack(row)]));
  return ids.map((id) => byId.get(id)).filter((track): track is Track => Boolean(track));
}

export async function searchTracks(query: string): Promise<Track[]> {
  const db = await getDatabase();
  const like = `%${query.trim()}%`;
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks
     WHERE title LIKE ? OR artist LIKE ? OR album LIKE ? OR filename LIKE ?
     ORDER BY title COLLATE NOCASE ASC
     LIMIT 200`,
    like,
    like,
    like,
    like,
  );
  return rows.map(mapTrack);
}

export async function getAlbums(): Promise<Album[]> {
  const db = await getDatabase();
  return db.getAllAsync<Album>(
    `SELECT
        CASE WHEN album_id != '0' THEN album_id ELSE album || '::' || artist END AS id,
        MIN(album) AS title,
        MIN(artist) AS artist,
        MAX(artwork_uri) AS artworkUri,
        COUNT(*) AS trackCount,
        SUM(duration_ms) AS durationMs,
        MAX(year) AS year
     FROM tracks
     GROUP BY CASE WHEN album_id != '0' THEN album_id ELSE album || '::' || artist END
     ORDER BY title COLLATE NOCASE ASC`,
  );
}

export async function getAlbumTracks(albumId: string): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks
     WHERE CASE WHEN album_id != '0' THEN album_id ELSE album || '::' || artist END = ?
     ORDER BY track_number ASC, title COLLATE NOCASE ASC`,
    albumId,
  );
  return rows.map(mapTrack);
}

export async function getArtists(): Promise<Artist[]> {
  const db = await getDatabase();
  return db.getAllAsync<Artist>(
    `SELECT
        artist AS id,
        artist AS name,
        COUNT(*) AS trackCount,
        COUNT(DISTINCT album) AS albumCount
     FROM tracks
     GROUP BY artist
     ORDER BY artist COLLATE NOCASE ASC`,
  );
}

export async function getGenres(): Promise<Genre[]> {
  const db = await getDatabase();
  return db.getAllAsync<Genre>(
    `SELECT
        genre AS id,
        genre AS name,
        COUNT(*) AS trackCount
     FROM tracks
     GROUP BY genre
     ORDER BY genre COLLATE NOCASE ASC`,
  );
}

export async function getGenreTracks(genre: string): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE genre = ? ORDER BY title COLLATE NOCASE ASC`,
    genre,
  );
  return rows.map(mapTrack);
}

export async function getArtistTracks(artist: string): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE artist = ? ORDER BY album COLLATE NOCASE ASC, track_number ASC, title COLLATE NOCASE ASC`,
    artist,
  );
  return rows.map(mapTrack);
}

export async function getFolders(linear: boolean): Promise<Folder[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ folder_path: string; folder_name: string; trackCount: number }>(
    `SELECT folder_path, folder_name, COUNT(*) AS trackCount
     FROM tracks
     GROUP BY folder_path, folder_name
     ORDER BY folder_path COLLATE NOCASE ASC`,
  );

  if (linear) {
    return rows.map((row) => ({
      path: row.folder_path,
      name: row.folder_name,
      trackCount: row.trackCount,
      childFolderCount: 0,
    }));
  }

  return rows.map((row) => ({
    path: row.folder_path,
    name: row.folder_name,
    trackCount: row.trackCount,
    childFolderCount: 0,
  }));
}

export async function getFolderTracks(folderPath: string): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE folder_path = ? ORDER BY title COLLATE NOCASE ASC`,
    folderPath,
  );
  return rows.map(mapTrack);
}

export async function getFavoriteTracks(): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    'SELECT * FROM tracks WHERE favorite = 1 ORDER BY title COLLATE NOCASE ASC',
  );
  return rows.map(mapTrack);
}

export async function getRecentTracks(limit = 50): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE last_played_at IS NOT NULL ORDER BY last_played_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(mapTrack);
}

export async function getMostPlayedTracks(limit = 50): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT * FROM tracks WHERE play_count > 0 ORDER BY play_count DESC, last_played_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(mapTrack);
}

export async function setFavorite(trackId: string, favorite: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE tracks SET favorite = ? WHERE id = ?', favorite ? 1 : 0, trackId);
}

export async function updateTrackTags(
  trackId: string,
  tags: { title: string; artist: string; album: string; composer: string; genre: string; trackNumber: number; year: number },
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE tracks SET title = ?, artist = ?, album = ?, composer = ?, genre = ?, track_number = ?, year = ? WHERE id = ?`,
    tags.title,
    tags.artist,
    tags.album,
    tags.composer,
    tags.genre,
    tags.trackNumber,
    tags.year,
    trackId,
  );
}

export async function clearTrackHistory(trackId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE tracks SET play_count = 0, last_played_at = NULL WHERE id = ?', trackId);
}

export async function markTrackPlayed(trackId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE tracks SET play_count = play_count + 1, last_played_at = ? WHERE id = ?',
    Date.now(),
    trackId,
  );
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function setFavorites(trackIds: string[], favorite: boolean): Promise<void> {
  await withWriteTransaction(async (db) => {
    for (const id of trackIds) {
      await db.runAsync('UPDATE tracks SET favorite = ? WHERE id = ?', favorite ? 1 : 0, id);
    }
  });
}

export async function deleteTracks(trackIds: string[]): Promise<void> {
  await withWriteTransaction(async (db) => {
    for (const id of trackIds) {
      await db.runAsync('DELETE FROM tracks WHERE id = ?', id);
      await db.runAsync('DELETE FROM playlist_tracks WHERE track_id = ?', id);
      await db.runAsync('DELETE FROM queue_tracks WHERE track_id = ?', id);
    }
  });
}
