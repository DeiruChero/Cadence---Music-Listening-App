import * as SQLite from 'expo-sqlite';

import { SCHEMA_SQL } from './schema';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase) {
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(tracks)');
  if (!columns.some((column) => column.name === 'genre')) {
    await db.execAsync(`ALTER TABLE tracks ADD COLUMN genre TEXT NOT NULL DEFAULT 'Unknown genre'`);
  }
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync('cadence.db');
      await db.execAsync(SCHEMA_SQL);
      await migrate(db);
      return db;
    })();
  }

  return databasePromise;
}
