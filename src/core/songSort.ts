import type { Track } from '@/core/types';

export const SORT_MODES = [
  { id: 'default', label: 'Default order' },
  { id: 'random', label: 'Randomize' },
  { id: 'advancedShuffle', label: 'Advanced shuffle (spread artists)' },
] as const;

export const SORT_FIELDS = [
  { id: 'title', label: 'Title' },
  { id: 'filename', label: 'File name' },
  { id: 'path', label: 'File address' },
  { id: 'folder', label: 'Folder' },
  { id: 'album', label: 'Album' },
  { id: 'artist', label: 'Artist' },
  { id: 'composer', label: 'Composer' },
  { id: 'genre', label: 'Genre' },
  { id: 'trackNumber', label: 'Track number' },
  { id: 'duration', label: 'Duration' },
  { id: 'year', label: 'Year' },
  { id: 'dateModified', label: 'Date modified' },
  { id: 'dateAdded', label: 'Date added' },
  { id: 'lastPlayed', label: 'Date last played' },
  { id: 'playCount', label: 'Play count (most / least played)' },
] as const;

type SortField = (typeof SORT_FIELDS)[number]['id'];

export type SongSort = (typeof SORT_MODES)[number]['id'] | `${SortField}${'Asc' | 'Desc'}`;

export type SongEntry = { track: Track; sourceIndex: number };

type Compare = (a: Track, b: Track) => number;

const text = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
const path = (track: Track) => `${track.folderPath}/${track.filename}`;
const byTitle: Compare = (a, b) => text(a.title, b.title);
const byFilename: Compare = (a, b) => text(a.filename, b.filename);
const byPath: Compare = (a, b) => text(path(a), path(b));

// Every comparator is ascending; descending flips it.
const COMPARATORS: Record<SortField, Compare> = {
  title: byTitle,
  filename: byFilename,
  path: byPath,
  folder: (a, b) => text(a.folderName, b.folderName) || byPath(a, b),
  album: (a, b) => text(a.album, b.album) || a.trackNumber - b.trackNumber,
  artist: (a, b) => text(a.artist, b.artist) || byTitle(a, b),
  composer: (a, b) => text(a.composer, b.composer) || byTitle(a, b),
  genre: (a, b) => text(a.genre, b.genre) || byTitle(a, b),
  trackNumber: (a, b) => a.trackNumber - b.trackNumber || byTitle(a, b),
  duration: (a, b) => a.durationMs - b.durationMs,
  year: (a, b) => a.year - b.year || byTitle(a, b),
  dateModified: (a, b) => a.dateModified - b.dateModified,
  dateAdded: (a, b) => a.dateAdded - b.dateAdded,
  lastPlayed: (a, b) => (a.lastPlayedAt ?? 0) - (b.lastPlayedAt ?? 0),
  playCount: (a, b) => a.playCount - b.playCount || byTitle(a, b),
};

// Stable pseudo-random number in [0, 1], so a shuffled list does not jump on every render.
function seeded(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

export function sortSongs(tracks: Track[], sort: SongSort, reversed: boolean, seed: number): SongEntry[] {
  const entries = tracks.map((track, sourceIndex) => ({ track, sourceIndex }));
  const rank = (entry: SongEntry) => seeded(`${seed}:${entry.track.id}:${entry.sourceIndex}`);

  if (sort === 'random') {
    entries.sort((a, b) => rank(a) - rank(b));
  } else if (sort === 'advancedShuffle') {
    const artists = new Map<string, SongEntry[]>();
    for (const entry of entries) {
      const group = artists.get(entry.track.artist) ?? [];
      group.push(entry);
      artists.set(entry.track.artist, group);
    }
    const positions = new Map<SongEntry, number>();
    for (const [artist, group] of artists) {
      group.sort((a, b) => rank(a) - rank(b));
      const offset = seeded(`${seed}:${artist}`);
      group.forEach((entry, index) => positions.set(entry, (index + offset) / group.length));
    }
    entries.sort((a, b) => (positions.get(a) ?? 0) - (positions.get(b) ?? 0));
  } else {
    const [, field, direction] = /^(\w+?)(Asc|Desc)$/.exec(sort) ?? [];
    const compare = COMPARATORS[field as SortField];
    if (compare) {
      const sign = direction === 'Desc' ? -1 : 1;
      entries.sort((a, b) => sign * compare(a.track, b.track));
    }
  }

  return reversed ? entries.reverse() : entries;
}
