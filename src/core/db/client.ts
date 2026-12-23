import * as SQLite from 'expo-sqlite';

import { SCHEMA_SQL } from './schema';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase) {
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(tracks)');
  if (!columns.some((column) => column.name === 'genre')) {
    await db.execAsync(`ALTER TABLE tracks ADD COLUMN genre TEXT NOT NULL DEFAULT 'Unknown genre'`);
  }
  if (!columns.some((column) => column.name === 'composer')) {
    await db.execAsync(`ALTER TABLE tracks ADD COLUMN composer TEXT NOT NULL DEFAULT 'Unknown composer'`);
  }
  if (!columns.some((column) => column.name === 'date_modified')) {
    await db.execAsync('ALTER TABLE tracks ADD COLUMN date_modified INTEGER NOT NULL DEFAULT 0');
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

let writeChain: Promise<unknown> = Promise.resolve();

// SQLite cannot nest transactions on one connection, so writers take turns.
export function withWriteTransaction(task: (db: SQLite.SQLiteDatabase) => Promise<void>): Promise<void> {
  const run = writeChain.then(async () => {
    const db = await getDatabase();
    await db.withTransactionAsync(() => task(db));
  });
  writeChain = run.catch(() => {});
  return run;
}
