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

  it('resolves the active programme tree with exercises', async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const tree = await getActiveProgrammeTree(db);
    expect(tree).not.toBeNull();
    expect(tree!.programme.name).toBe('Foundations 4-Day');
    expect(tree!.days.length).toBe(4);
    const push = tree!.days.find((d) => d.day_of_week === 0)!;
    expect(push.prescriptions.length).toBe(3);
    expect(push.prescriptions[0].exercise.name).toBe('Barbell Bench Press');
    expect(push.prescriptions[0].weight_kg).toBe(40);
  });
});
