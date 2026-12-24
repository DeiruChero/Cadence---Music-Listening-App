import type { Ionicons } from '@expo/vector-icons';

import type { TabId } from '@/core/types';

export const TAB_ORDER_REVISION = 1;

export const DEFAULT_TAB_ORDER: TabId[] = [
  'nowPlaying',
  'queues',
  'folders',
  'albums',
  'artists',
  'genres',
  'songs',
  'playlists',
];

export const TAB_ICONS: Record<TabId, keyof typeof Ionicons.glyphMap> = {
  nowPlaying: 'headset',
  queues: 'list',
  folders: 'folder',
  albums: 'disc',
  artists: 'person',
  genres: 'musical-notes',
  songs: 'musical-note',
  playlists: 'albums',
};

export function swapNowPlayingAndQueues(order: TabId[]): TabId[] {
  const next = [...order];
  const playing = next.indexOf('nowPlaying');
  const queues = next.indexOf('queues');
  if (playing >= 0 && queues >= 0) {
    next[playing] = 'queues';
    next[queues] = 'nowPlaying';
  }
  return next;
}

export function normalizeTabOrder(order: TabId[] | undefined): TabId[] {
  const next = (order ?? []).filter((id): id is TabId => DEFAULT_TAB_ORDER.includes(id));
  for (const id of DEFAULT_TAB_ORDER) {
    if (!next.includes(id)) {
      next.push(id);
    }
  }
  return next;
}
