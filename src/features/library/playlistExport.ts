import type { Track } from '@/core/types';
import MusicLibrary from '../../../modules/music-library';

export function buildM3u(tracks: Track[]): string {
  const lines = ['#EXTM3U'];
  for (const track of tracks) {
    const seconds = Math.max(0, Math.round(track.durationMs / 1000));
    const location = track.folderPath ? `${track.folderPath.replace(/\/+$/, '')}/${track.filename}` : track.uri;
    lines.push(`#EXTINF:${seconds},${track.artist} - ${track.title}`);
    lines.push(location);
  }
  return `${lines.join('\n')}\n`;
}

export function exportTracksAsM3u(tracks: Track[]): boolean {
  if (!MusicLibrary?.writeCacheFile || !MusicLibrary.shareFile || tracks.length === 0) {
    return false;
  }
  const uri = MusicLibrary.writeCacheFile(`Cadence-${Date.now()}.m3u`, buildM3u(tracks));
  MusicLibrary.shareFile(uri, 'audio/x-mpegurl');
  return true;
}

export function shareSongFiles(tracks: Track[]): boolean {
  if (!MusicLibrary?.shareTracks || tracks.length === 0) {
    return false;
  }
  MusicLibrary.shareTracks(tracks.map((track) => track.uri));
  return true;
}
