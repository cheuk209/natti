import { describe, expect, it } from 'vitest';
import type { DbAdapter } from '@/lib/adapter';
import { CURRENT_MIGRATION_COUNT } from '@/lib/migrations';
import { TABLES } from '@/lib/schema';
import { exportData, importData } from '@/lib/repositories/backup';
import { applyMigrations, createTestDb } from '../testDb';

async function seedSample(adapter: DbAdapter): Promise<void> {
  await adapter.runAsync(
    `INSERT INTO exercises (id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at)
     VALUES ('ex1', 'Bench', 'push', 'barbell', 'horizontal_push', '["chest"]', 'double', 'kg', '2024-01-01T00:00:00', '2024-01-01T00:00:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO programmes (id, name, active, created_at, updated_at) VALUES ('p1', 'Foundations', 1, '2024-01-01T00:00:00', '2024-01-01T00:00:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO programme_days (id, programme_id, day_of_week, label, position) VALUES ('d1', 'p1', 0, 'Push', 0)`,
  );
  await adapter.runAsync(
    `INSERT INTO exercise_prescriptions (id, programme_day_id, exercise_id, position, progression_config, rep_min, rep_max, weight_kg, assistance_kg, time_sec)
     VALUES ('ep1', 'd1', 'ex1', 0, '{"incrementKg":2.5}', 5, 8, 40, null, null)`,
  );
  await adapter.runAsync(
    `INSERT INTO workout_sessions (id, programme_day_id, date, status, started_at, ended_at, notes)
     VALUES ('ws1', 'd1', '2024-01-01', 'completed', '2024-01-01T08:00:00', '2024-01-01T09:00:00', null)`,
  );
  await adapter.runAsync(
    `INSERT INTO exercise_sessions
      (id, workout_session_id, exercise_id, exercise_name, category, equipment, pattern, primary_muscles, progression_model, units, prescribed_sets, prescribed_rep_min, prescribed_rep_max, prescribed_weight_kg, prescribed_assistance_kg, prescribed_time_sec, prescribed_progression_config, position, notes)
     VALUES ('es1', 'ws1', 'ex1', 'Bench', 'push', 'barbell', 'horizontal_push', '["chest"]', 'double', 'kg', 3, 5, 8, 40, null, null, '{"incrementKg":2.5}', 0, null)`,
  );
  await adapter.runAsync(
    `INSERT INTO set_records (id, exercise_session_id, set_number, reps, weight_kg, assistance_kg, duration_sec, rir, is_max_rep_test, created_at)
     VALUES ('sr1', 'es1', 1, 8, 40, null, null, 2, 0, '2024-01-01T08:05:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO run_sessions (id, date, run_type, duration_sec, distance_m, notes, created_at)
     VALUES ('r1', '2024-01-02', 'easy', 1800, 5000, null, '2024-01-02T07:00:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO recovery_checkins (id, date, energy, soreness, sleep_hours, last_session_felt_hard, created_at)
     VALUES ('rc1', '2024-01-01', 4, 2, 7.5, 0, '2024-01-01T09:30:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO user_goals (id, title, goal_type, target_value, target_date, achieved, created_at)
     VALUES ('g1', '5k', 'five_k', 5000, null, 0, '2024-01-01T00:00:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO body_metrics (id, date, metric, value, created_at) VALUES ('bm1', '2024-01-01', 'bodyweight', 80, '2024-01-01T00:00:00')`,
  );
  await adapter.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('seeded', '1')`,
  );
}

async function rowCounts(adapter: DbAdapter): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of TABLES) {
    const rows = await adapter.getAllAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t.name}`);
    out[t.name] = Number(rows[0]?.n ?? 0);
  }
  return out;
}

describe('db adapter', () => {
  it('migrations are idempotent', async () => {
    const db = await createTestDb();
    await applyMigrations(db); // second run must not throw or duplicate
    const rows = await db.getAllAsync<{ n: number }>('SELECT COUNT(*) AS n FROM migrations');
    expect(Number(rows[0].n)).toBe(CURRENT_MIGRATION_COUNT);
  });

  it('enforces foreign keys (bogus exercise_session_id throws)', async () => {
    const db = await createTestDb();
    await expect(
      db.runAsync(
        'INSERT INTO set_records (id, exercise_session_id, set_number, reps, created_at) VALUES (?, ?, ?, ?, ?)',
        ['bad', 'nope', 1, 5, '2024-01-01T00:00:00'],
      ),
    ).rejects.toThrow();
  });

  it('export/import roundtrip preserves row counts and IDs', async () => {
    const db = await createTestDb();
    await seedSample(db);
    const before = await rowCounts(db);
    const payload = await exportData(db);

    const db2 = await createTestDb();
    await importData(db2, payload);

    const after = await rowCounts(db2);
    expect(after).toEqual(before);
    const ids = await db2.getAllAsync<{ id: string }>('SELECT id FROM exercises');
    expect(ids.map((r) => r.id)).toEqual(['ex1']);
  });

  it('rejects schemaVersion + 1', async () => {
    const db = await createTestDb();
    const payload = await exportData(db);
    await expect(
      importData(db, { ...payload, schemaVersion: CURRENT_MIGRATION_COUNT + 1 }),
    ).rejects.toThrow(/Schema version mismatch/);
  });

  it('imports a pre-upgrade backup (older schemaVersion, missing modality column)', async () => {
    const db = await createTestDb();
    await seedSample(db);
    const payload = await exportData(db);

    // Simulate a v1 backup taken before the modality migration.
    const old = {
      ...payload,
      schemaVersion: CURRENT_MIGRATION_COUNT - 1,
      data: {
        ...payload.data,
        programme_days: payload.data.programme_days.map((row) =>
          Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'modality')),
        ),
      },
    };

    const db2 = await createTestDb();
    await importData(db2, old);
    const days = await db2.getAllAsync<{ modality: string | null }>(
      'SELECT modality FROM programme_days',
    );
    expect(days).toHaveLength(1);
    expect(days[0]?.modality).toBeNull();
  });

  it('malformed import rolls back and leaves old data intact', async () => {
    const db = await createTestDb();
    await seedSample(db);
    const before = await rowCounts(db);

    const payload = await exportData(db);
    // Corrupt a row: violates the set_records CHECK (neither reps nor duration).
    (payload.data.set_records[0] as Record<string, unknown>).reps = null;
    (payload.data.set_records[0] as Record<string, unknown>).duration_sec = null;

    await expect(importData(db, payload)).rejects.toThrow();
    const after = await rowCounts(db);
    expect(after).toEqual(before);
  });
});
