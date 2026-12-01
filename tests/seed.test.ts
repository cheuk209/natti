import { describe, expect, it } from 'vitest';
import type { DbAdapter } from '@/lib/adapter';
import { getActiveProgrammeTree } from '@/lib/repositories/programmes';
import { seedIfEmpty } from '@/lib/repositories/seed';
import { createTestDb } from './testDb';

async function counts(adapter: DbAdapter) {
  const tables = ['exercises', 'programmes', 'programme_days', 'exercise_prescriptions', 'user_goals'];
  const out: Record<string, number> = {};
  for (const t of tables) {
    const rows = await adapter.getAllAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`);
    out[t] = Number(rows[0].n);
  }
  return out;
}

describe('seed', () => {
  it('is idempotent (row counts unchanged on second run)', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const first = await counts(db);
    await seedIfEmpty(db);
    const second = await counts(db);
    expect(second).toEqual(first);
  });

  it('resolves the active programme tree with exercises and modalities', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const tree = await getActiveProgrammeTree(db);
    expect(tree).not.toBeNull();
    expect(tree!.programme.name).toBe('Foundations 5-Day');
    expect(tree!.days.length).toBe(5);

    const byDow = new Map(tree!.days.map((d) => [d.day_of_week, d]));
    expect(byDow.get(0)!.modality).toBe('strength');
    expect(byDow.get(2)!.modality).toBe('ballistic');
    expect(byDow.get(3)!.modality).toBe('conditioning');
    expect(byDow.get(4)!.modality).toBe('hypertrophy');
    expect(byDow.get(5)!.modality).toBe('conditioning');

    const monday = byDow.get(0)!;
    expect(monday.prescriptions.map((p) => p.exercise.name)).toEqual([
      'Barbell Bench Press',
      'Strict Pull-Up',
      'Barbell Back Squat',
      'Chest-Supported Row',
      'Lateral Raise',
      'Triceps Pushdown',
      'Back Extension',
    ]);
    const benchStrength = monday.prescriptions.find((p) => p.exercise.name === 'Barbell Bench Press')!;
    expect(benchStrength.rep_min).toBe(4);
    expect(benchStrength.rep_max).toBe(6);
    expect(benchStrength.progression_config.sets).toBe(3);
    expect(benchStrength.progression_config.rirTarget).toBe(3);

    const ballistic = byDow.get(2)!;
    expect(ballistic.prescriptions.map((p) => p.exercise.name)).toEqual([
      'Broad Jump',
      'Rhythmic Barbell Drill',
      'Kettlebell Swing',
      'Landmine Rotation',
      'Med Ball Rotational Throw',
      'Farmer Carry',
    ]);
    const swing = ballistic.prescriptions.find((p) => p.exercise.name === 'Kettlebell Swing')!;
    expect(swing.exercise.equipment).toBe('kettlebell');
    expect(swing.exercise.pattern).toBe('hinge');

    const intervals = byDow.get(3)!;
    expect(intervals.prescriptions[0].exercise.name).toBe('Interval Run');

    const friday = byDow.get(4)!;
    expect(friday.prescriptions.map((p) => p.exercise.name)).toEqual([
      'Barbell Bench Press',
      'Assisted Pull-Up',
      'RDL',
      'Incline DB Press',
      'Chest-Supported Row',
      'Lateral Raise',
      'DB Curl',
    ]);
    const assisted = friday.prescriptions.find((p) => p.exercise.name === 'Assisted Pull-Up')!;
    expect(assisted.assistance_kg).toBe(30);
  });

  it('prescribes bench on both strength and hypertrophy days', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const tree = await getActiveProgrammeTree(db);
    const benchDays = tree!.days
      .filter((d) => d.prescriptions.some((p) => p.exercise.name === 'Barbell Bench Press'))
      .map((d) => d.day_of_week);
    expect(benchDays).toEqual([0, 4]);
  });

  it('seeds exactly three goals on a fresh install', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const goals = await db.getAllAsync<{ goal_type: string }>('SELECT goal_type FROM user_goals');
    expect(goals.map((g) => g.goal_type).sort()).toEqual(['bench_kg_reps', 'five_k_time', 'strict_pull_ups']);
  });

  it('appends the new goals once when a pre-seeded install lacks goals_v2', async () => {
    const db = await createTestDb();
    await db.runAsync("INSERT INTO app_settings (key, value) VALUES ('seeded', '1')");
    await db.runAsync(
      "INSERT INTO user_goals (id, title, goal_type, target_value, target_date, achieved, created_at) VALUES ('g1', 'Old goal', 'old_type', 100, NULL, 0, '2024-01-01T00:00:00')",
    );

    await seedIfEmpty(db);
    await seedIfEmpty(db); // second run must not duplicate

    const goals = await db.getAllAsync<{ goal_type: string }>('SELECT goal_type FROM user_goals ORDER BY goal_type');
    expect(goals.map((g) => g.goal_type)).toEqual(['bench_kg_reps', 'five_k_time', 'old_type', 'strict_pull_ups']);

    const flag = await db.getAllAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = 'goals_v2'");
    expect(flag.length).toBe(1);
  });

  it('swaps in the seed programme on a pre-seeded install, keeping history and custom exercises', async () => {
    const db = await createTestDb();
    // An old install: already seeded, one workout logged against the old programme.
    await db.runAsync("INSERT INTO app_settings (key, value) VALUES ('seeded', '1')");
    await db.runAsync("INSERT INTO app_settings (key, value) VALUES ('goals_v2', '1')");
    await db.runAsync(
      "INSERT INTO exercises (id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at) VALUES ('old-ex', 'Old Lift', 'push', 'barbell', 'horizontal_push', '[]', 'double', 'kg', '2024-01-01T00:00:00', '2024-01-01T00:00:00')",
    );
    await db.runAsync(
      "INSERT INTO programmes (id, name, active, created_at, updated_at) VALUES ('old-prog', 'Foundations 4-Day', 1, '2024-01-01T00:00:00', '2024-01-01T00:00:00')",
    );
    await db.runAsync(
      "INSERT INTO programme_days (id, programme_id, day_of_week, label, position, modality) VALUES ('old-day', 'old-prog', 0, 'Push', 0, NULL)",
    );
    await db.runAsync(
      "INSERT INTO workout_sessions (id, programme_day_id, date, status, started_at, ended_at, notes) VALUES ('old-ws', 'old-day', '2024-01-01', 'completed', '2024-01-01T08:00:00', '2024-01-01T09:00:00', NULL)",
    );

    await seedIfEmpty(db);
    await seedIfEmpty(db); // second run: fingerprint now matches, no further swap

    const tree = await getActiveProgrammeTree(db);
    expect(tree!.programme.name).toBe('Foundations 5-Day');
    expect(tree!.days.length).toBe(5);

    // Old programme is deactivated but intact, and the logged session keeps its links.
    const programmes = await db.getAllAsync<{ id: string; active: number }>('SELECT id, active FROM programmes');
    expect(programmes).toHaveLength(2);
    expect(programmes.find((p) => p.id === 'old-prog')!.active).toBe(0);
    const ws = await db.getAllAsync<{ programme_day_id: string }>(
      'SELECT programme_day_id FROM workout_sessions WHERE id = ?',
      ['old-ws'],
    );
    expect(ws[0]!.programme_day_id).toBe('old-day');

    // Missing seed exercises were added; the user's own exercise is untouched.
    const boxJump = await db.getAllAsync<{ name: string }>("SELECT name FROM exercises WHERE name = 'Box Jump'");
    expect(boxJump).toHaveLength(1);
    const oldLift = await db.getAllAsync<{ name: string }>("SELECT name FROM exercises WHERE id = 'old-ex'");
    expect(oldLift).toHaveLength(1);
  });

  it('re-adopts the seed programme when its definition changes (fingerprint mismatch)', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    // Simulate an older programme version: stale fingerprint in app_settings.
    await db.runAsync("UPDATE app_settings SET value = 'stale' WHERE key = 'programme_seed'");

    await seedIfEmpty(db);

    const programmes = await db.getAllAsync<{ active: number }>('SELECT active FROM programmes');
    expect(programmes).toHaveLength(2); // old deactivated, new inserted
    expect(programmes.filter((p) => p.active === 1)).toHaveLength(1);
    const flag = await db.getAllAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = 'programme_seed'");
    expect(flag[0]!.value).not.toBe('stale');
  });
});
