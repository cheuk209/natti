import initSqlJs from 'sql.js';
import type { DbAdapter } from '@/lib/adapter';
import { applyMigrations as migrate } from '@/lib/migrations';

type SqlJsStatic = Awaited<ReturnType<typeof initSqlJs>>;
type SqlDatabase = InstanceType<SqlJsStatic['Database']>;
type SqlValue = number | string | Uint8Array | null;

function bindParams(params: unknown[]): SqlValue[] {
  return params.map((p) => (p === undefined ? null : (p as SqlValue)));
}

function createSqlJsAdapter(db: SqlDatabase): DbAdapter {
  let txDepth = 0;

  return {
    async execAsync(sql: string): Promise<void> {
      db.run(sql);
    },
    async runAsync(sql: string, params: unknown[] = []): Promise<{ lastInsertRowId: number; changes: number }> {
      db.run(sql, bindParams(params));
      const changes = db.getRowsModified();
      const res = db.exec('SELECT last_insert_rowid() AS id');
      const lastInsertRowId = Number(res[0]?.values[0]?.[0] ?? 0);
      return { lastInsertRowId, changes };
    },
    async getAllAsync<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(sql, bindParams(params));
      try {
        const rows: T[] = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject() as T);
        }
        return rows;
      } finally {
        stmt.free();
      }
    },
    async transactionAsync<T>(fn: () => Promise<T>): Promise<T> {
      if (txDepth > 0) {
        return fn();
      }
      txDepth += 1;
      db.run('BEGIN');
      try {
        const result = await fn();
        db.run('COMMIT');
        return result;
      } catch (err) {
        db.run('ROLLBACK');
        throw err;
      } finally {
        txDepth -= 1;
      }
    },
  };
}

export async function applyMigrations(adapter: DbAdapter): Promise<void> {
  return migrate(adapter);
}

/** Fresh in-memory sql.js database, migrated and with FK enforcement on. */
export async function createTestDb(): Promise<DbAdapter> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  const adapter = createSqlJsAdapter(db);
  await adapter.execAsync('PRAGMA foreign_keys = ON');
  await migrate(adapter);
  return adapter;
}
