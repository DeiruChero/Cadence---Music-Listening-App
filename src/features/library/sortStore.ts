import { create } from 'zustand';

import { getSetting, setSetting } from '@/core/db/libraryRepo';
import type { SongSort } from '@/core/songSort';

export type ListSort = { sort: SongSort; reversed: boolean; seed: number };

export const DEFAULT_LIST_SORT: ListSort = { sort: 'default', reversed: false, seed: 1 };

type SortState = {
  lists: Record<string, ListSort>;
  hydrate: () => Promise<void>;
  update: (listKey: string, patch: Partial<ListSort>) => void;
};

let hydration: Promise<void> | null = null;

export const useSortStore = create<SortState>((set, get) => ({
  lists: {},
  hydrate: () => {
    hydration ??= getSetting('songSorts').then((saved) => {
      if (saved) {
        set({ lists: { ...JSON.parse(saved), ...get().lists } });
      }
    });
    return hydration;
  },
  update: (listKey, patch) => {
    const current = get().lists[listKey] ?? DEFAULT_LIST_SORT;
    const lists = { ...get().lists, [listKey]: { ...current, ...patch } };
    set({ lists });
    void setSetting('songSorts', JSON.stringify(lists));
  },
}));
