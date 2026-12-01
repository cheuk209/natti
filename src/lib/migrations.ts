import type { DbAdapter } from './adapter';
import { DDL_M1 } from './schema';

export const DDL_M2 = `
ALTER TABLE programme_days ADD COLUMN modality TEXT;
`;

export const MIGRATIONS: string[] = [DDL_M1, DDL_M2];

export const CURRENT_MIGRATION_COUNT = MIGRATIONS.length;

/**
 * Applies any unapplied migrations, each inside the surrounding transaction.
 * Idempotent: uses the `migrations` table (created by M1) to track progress.
 */
export async function applyMigrations(adapter: DbAdapter): Promise<void> {
  await adapter.transactionAsync(async () => {
    const tables = await adapter.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'migrations'",
    );
    const appliedSet = new Set<number>();
    if (tables.length) {
      const applied = await adapter.getAllAsync<{ version: number }>('SELECT version FROM migrations');
      for (const r of applied) appliedSet.add(r.version);
    }
    for (let i = 0; i < MIGRATIONS.length; i++) {
      const version = i + 1;
      if (appliedSet.has(version)) continue;
      await adapter.execAsync(MIGRATIONS[i]);
      await adapter.runAsync('INSERT INTO migrations (version, applied_at) VALUES (?, ?)', [
        version,
        new Date().toISOString(),
      ]);
    }
  });
}
