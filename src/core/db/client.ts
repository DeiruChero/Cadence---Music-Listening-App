import * as SQLite from 'expo-sqlite';

import { SCHEMA_SQL } from './schema';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync('cadence.db');
      await db.execAsync(SCHEMA_SQL);
      return db;
    })();
  }

  return databasePromise;
}
