import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import type { DbAdapter } from './adapter';
import { applyMigrations } from './migrations';

function createExpoAdapter(db: SQLiteDatabase): DbAdapter {
  let txDepth = 0;

  return {
    async execAsync(sql: string): Promise<void> {
      await db.execAsync(sql);
    },
    async runAsync(sql: string, params: unknown[] = []): Promise<{ lastInsertRowId: number; changes: number }> {
      const res = await db.runAsync(sql, params as never);
      return { lastInsertRowId: res.lastInsertRowId, changes: res.changes };
    },
    async getAllAsync<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      return (await db.getAllAsync<T>(sql, params as never)) as T[];
    },
    async transactionAsync<T>(fn: () => Promise<T>): Promise<T> {
      if (txDepth > 0) {
        return fn();
      }
      txDepth += 1;
      await db.execAsync('BEGIN');
      try {
        const result = await fn();
        await db.execAsync('COMMIT');
        return result;
      } catch (err) {
        await db.execAsync('ROLLBACK');
        throw err;
      } finally {
        txDepth -= 1;
      }
    },
  };
}

let dbPromise: Promise<DbAdapter> | null = null;

async function openAndMigrate(): Promise<DbAdapter> {
  const db = await openDatabaseAsync('natti.db');
  const adapter = createExpoAdapter(db);
  await adapter.execAsync('PRAGMA foreign_keys = ON');

  await applyMigrations(adapter);

  return adapter;
}

/** Singleton app database adapter (already migrated + FK enforcement on). */
export function getAppDb(): Promise<DbAdapter> {
  if (!dbPromise) {
    dbPromise = openAndMigrate();
  }
  return dbPromise;
}
