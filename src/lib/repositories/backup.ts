import type { DbAdapter } from '@/lib/adapter';
import { CURRENT_MIGRATION_COUNT } from '@/lib/migrations';
import { TABLES } from '@/lib/schema';

export interface ExportPayload {
  app: 'natti';
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, Record<string, unknown>[]>;
}

/** Read every data table (explicit column lists, raw stored values) into the export contract. */
export async function exportData(adapter: DbAdapter): Promise<ExportPayload> {
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const table of TABLES) {
    const cols = table.columns.join(', ');
    const rows = await adapter.getAllAsync<Record<string, unknown>>(
      `SELECT ${cols} FROM ${table.name}`,
    );
    data[table.name] = rows;
  }
  return {
    app: 'natti',
    schemaVersion: CURRENT_MIGRATION_COUNT,
    exportedAt: new Date().toISOString(),
    data,
  };
}

/** Strict import: validates the contract, then replaces all tables in one transaction. */
export async function importData(adapter: DbAdapter, raw: unknown): Promise<void> {
  const payload = raw as Partial<ExportPayload> | null;
  if (!payload || typeof payload !== 'object' || payload.app !== 'natti') {
    throw new Error('Not a Natti export file');
  }
  // Accept older payloads — migrations only append nullable columns, and the row mapper below
  // inserts null for missing keys — but reject newer ones, which may use unknown columns.
  if (
    typeof payload.schemaVersion !== 'number' ||
    payload.schemaVersion > CURRENT_MIGRATION_COUNT
  ) {
    throw new Error(
      `Schema version mismatch: expected at most ${CURRENT_MIGRATION_COUNT}, got ${String(payload.schemaVersion)}`,
    );
  }
  const data = payload.data;
  if (!data || typeof data !== 'object') {
    throw new Error('Natti export file is missing data');
  }
  for (const table of TABLES) {
    if (!Array.isArray(data[table.name])) {
      throw new Error(`Natti export file is missing table "${table.name}"`);
    }
  }

  await adapter.execAsync('PRAGMA wal_checkpoint(TRUNCATE)');

  await adapter.transactionAsync(async () => {
    // DELETE child-first (reverse of parent-first insert order).
    for (const table of [...TABLES].reverse()) {
      await adapter.runAsync(`DELETE FROM ${table.name}`);
    }
    // INSERT parent-first.
    for (const table of TABLES) {
      const rows = data[table.name] as Record<string, unknown>[];
      const cols = table.columns;
      const placeholders = cols.map(() => '?').join(', ');
      for (const row of rows) {
        const values = cols.map((c) => (row[c] === undefined ? null : row[c]));
        await adapter.runAsync(
          `INSERT INTO ${table.name} (${cols.join(', ')}) VALUES (${placeholders})`,
          values,
        );
      }
    }
  });
}
