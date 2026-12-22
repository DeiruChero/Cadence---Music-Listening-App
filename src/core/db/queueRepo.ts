import { createId } from '@/core/format';
import type { PlaybackQueue, QueueSourceType, RepeatMode } from '@/core/types';

import { getDatabase } from './client';
import { mapQueue, type QueueRow } from './mappers';

async function getQueueTrackIds(queueId: string): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ track_id: string }>(
    'SELECT track_id FROM queue_tracks WHERE queue_id = ? ORDER BY position ASC',
    queueId,
  );
  return rows.map((row) => row.track_id);
}

export async function getQueues(): Promise<PlaybackQueue[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<QueueRow>('SELECT * FROM queues ORDER BY updated_at DESC');
  const queues: PlaybackQueue[] = [];
  for (const row of rows) {
    queues.push(mapQueue(row, await getQueueTrackIds(row.id)));
  }
  return queues;
}

export async function getQueue(id: string): Promise<PlaybackQueue | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<QueueRow>('SELECT * FROM queues WHERE id = ?', id);
  if (!row) {
    return null;
  }
  return mapQueue(row, await getQueueTrackIds(id));
}

export async function findQueueBySource(
  sourceType: QueueSourceType,
  sourceId: string | null,
): Promise<PlaybackQueue | null> {
  const db = await getDatabase();
  const row = sourceId
    ? await db.getFirstAsync<QueueRow>(
        'SELECT * FROM queues WHERE source_type = ? AND source_id = ?',
        sourceType,
        sourceId,
      )
    : await db.getFirstAsync<QueueRow>(
        'SELECT * FROM queues WHERE source_type = ? AND source_id IS NULL',
        sourceType,
      );
  if (!row) {
    return null;
  }
  return mapQueue(row, await getQueueTrackIds(row.id));
}

export async function saveQueue(input: {
  id?: string;
  name: string;
  sourceType: QueueSourceType;
  sourceId: string | null;
  currentIndex: number;
  positionMs: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  trackIds: string[];
}): Promise<PlaybackQueue> {
  const db = await getDatabase();
  const id = input.id ?? createId('q');
  const updatedAt = Date.now();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO queues(id, name, source_type, source_id, current_index, position_ms, shuffle, repeat_mode, updated_at)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         source_type = excluded.source_type,
         source_id = excluded.source_id,
         current_index = excluded.current_index,
         position_ms = excluded.position_ms,
         shuffle = excluded.shuffle,
         repeat_mode = excluded.repeat_mode,
         updated_at = excluded.updated_at`,
      id,
      input.name,
      input.sourceType,
      input.sourceId,
      input.currentIndex,
      input.positionMs,
      input.shuffle ? 1 : 0,
      input.repeatMode,
      updatedAt,
    );
    await db.runAsync('DELETE FROM queue_tracks WHERE queue_id = ?', id);
    for (const [position, trackId] of input.trackIds.entries()) {
      await db.runAsync(
        'INSERT INTO queue_tracks(queue_id, track_id, position) VALUES(?, ?, ?)',
        id,
        trackId,
        position,
      );
    }
  });

  return {
    id,
    name: input.name,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    currentIndex: input.currentIndex,
    positionMs: input.positionMs,
    shuffle: input.shuffle,
    repeatMode: input.repeatMode,
    updatedAt,
    trackIds: input.trackIds,
  };
}

export async function deleteQueue(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM queue_tracks WHERE queue_id = ?', id);
  await db.runAsync('DELETE FROM queues WHERE id = ?', id);
}
