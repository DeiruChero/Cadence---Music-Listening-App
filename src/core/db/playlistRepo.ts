import { createId } from '@/core/format';
import type { Playlist, Track } from '@/core/types';

import { getDatabase, withWriteTransaction } from './client';
import { mapPlaylist, mapTrack, type PlaylistRow, type TrackRow } from './mappers';

export async function getPlaylists(): Promise<Playlist[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PlaylistRow>(
    `SELECT p.id, p.name, p.created_at, p.updated_at, COUNT(pt.track_id) AS track_count
     FROM playlists p
     LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
     GROUP BY p.id
     ORDER BY p.updated_at DESC`,
  );
  return rows.map(mapPlaylist);
}

export async function createPlaylist(name: string): Promise<Playlist> {
  const db = await getDatabase();
  const now = Date.now();
  const playlist: Playlist = {
    id: createId('pl'),
    name: name.trim() || 'New playlist',
    createdAt: now,
    updatedAt: now,
    trackCount: 0,
  };
  await db.runAsync(
    'INSERT INTO playlists(id, name, created_at, updated_at) VALUES(?, ?, ?, ?)',
    playlist.id,
    playlist.name,
    playlist.createdAt,
    playlist.updatedAt,
  );
  return playlist;
}

export async function renamePlaylist(id: string, name: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE playlists SET name = ?, updated_at = ? WHERE id = ?',
    name.trim() || 'Playlist',
    Date.now(),
    id,
  );
}

export async function deletePlaylist(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM playlist_tracks WHERE playlist_id = ?', id);
  await db.runAsync('DELETE FROM playlists WHERE id = ?', id);
}

export async function getPlaylistTracks(playlistId: string): Promise<Track[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TrackRow>(
    `SELECT t.* FROM playlist_tracks pt
     JOIN tracks t ON t.id = pt.track_id
     WHERE pt.playlist_id = ?
     ORDER BY pt.position ASC`,
    playlistId,
  );
  return rows.map(mapTrack);
}

export async function addTrackToPlaylist(playlistId: string, trackId: string): Promise<void> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ track_id: string }>(
    'SELECT track_id FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?',
    playlistId,
    trackId,
  );
  if (existing) {
    return;
  }

  const last = await db.getFirstAsync<{ position: number }>(
    'SELECT COALESCE(MAX(position), -1) AS position FROM playlist_tracks WHERE playlist_id = ?',
    playlistId,
  );
  await db.runAsync(
    'INSERT INTO playlist_tracks(playlist_id, track_id, position) VALUES(?, ?, ?)',
    playlistId,
    trackId,
    (last?.position ?? -1) + 1,
  );
  await db.runAsync('UPDATE playlists SET updated_at = ? WHERE id = ?', Date.now(), playlistId);
}

export async function removeTrackFromPlaylist(playlistId: string, trackId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?',
    playlistId,
    trackId,
  );
  await db.runAsync('UPDATE playlists SET updated_at = ? WHERE id = ?', Date.now(), playlistId);
}

export async function addTracksToPlaylist(playlistId: string, trackIds: string[]): Promise<void> {
  await withWriteTransaction(async (db) => {
    const last = await db.getFirstAsync<{ position: number }>(
      'SELECT COALESCE(MAX(position), -1) AS position FROM playlist_tracks WHERE playlist_id = ?',
      playlistId,
    );
    let position = last?.position ?? -1;
    for (const trackId of trackIds) {
      position += 1;
      // The primary key ignores songs that are already in the playlist.
      await db.runAsync(
        'INSERT OR IGNORE INTO playlist_tracks(playlist_id, track_id, position) VALUES(?, ?, ?)',
        playlistId,
        trackId,
        position,
      );
    }
    await db.runAsync('UPDATE playlists SET updated_at = ? WHERE id = ?', Date.now(), playlistId);
  });
}

export async function getPlaylistIdsWithTracks(trackIds: string[]): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ playlist_id: string }>(
    `SELECT playlist_id FROM playlist_tracks WHERE track_id IN (${trackIds.map(() => '?').join(', ')})
     GROUP BY playlist_id HAVING COUNT(*) = ?`,
    ...trackIds,
    trackIds.length,
  );
  return rows.map((row) => row.playlist_id);
}
