import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { Category, Equipment, Exercise, Pattern, ProgressionModel } from '@/types';
import { decodeStringArray } from './sql';

export interface ExerciseInput {
  name: string;
  category: Category;
  equipment: Equipment;
  pattern: Pattern;
  primary_muscles: string[];
  progression_model: ProgressionModel;
  units?: string;
}

interface ExerciseRow {
  id: string;
  name: string;
  category: string;
  equipment: string;
  pattern: string;
  primary_muscles: string;
  progression_model: string;
  units: string;
  created_at: string;
  updated_at: string;
}

function mapRow(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    name: r.name,
    category: r.category as Category,
    equipment: r.equipment as Equipment,
    pattern: r.pattern as Pattern,
    primary_muscles: decodeStringArray(r.primary_muscles),
    progression_model: r.progression_model as ProgressionModel,
    units: r.units,
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

const COLS = 'id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at';

export async function listExercises(adapter: DbAdapter): Promise<Exercise[]> {
  const rows = await adapter.getAllAsync<ExerciseRow>(`SELECT ${COLS} FROM exercises ORDER BY name`);
  return rows.map(mapRow);
}

export async function getExercise(adapter: DbAdapter, id: string): Promise<Exercise | null> {
  const rows = await adapter.getAllAsync<ExerciseRow>(`SELECT ${COLS} FROM exercises WHERE id = ?`, [id]);
  return rows.length ? mapRow(rows[0]) : null;
}

export async function createExercise(adapter: DbAdapter, input: ExerciseInput): Promise<Exercise> {
  const id = newId();
  const now = nowIso();
  await adapter.runAsync(
    `INSERT INTO exercises (id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.category, input.equipment, input.pattern, JSON.stringify(input.primary_muscles), input.progression_model, input.units ?? 'kg', now, now],
  );
  return (await getExercise(adapter, id))!;
}

export async function updateExercise(adapter: DbAdapter, id: string, input: ExerciseInput): Promise<void> {
  await adapter.runAsync(
    `UPDATE exercises SET name = ?, category = ?, equipment = ?, pattern = ?, primary_muscles = ?, progression_model = ?, units = ?, updated_at = ? WHERE id = ?`,
    [input.name, input.category, input.equipment, input.pattern, JSON.stringify(input.primary_muscles), input.progression_model, input.units ?? 'kg', nowIso(), id],
  );
}

export async function countPrescriptions(adapter: DbAdapter, exerciseId: string): Promise<number> {
  const rows = await adapter.getAllAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM exercise_prescriptions WHERE exercise_id = ?',
    [exerciseId],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function deleteExercise(adapter: DbAdapter, id: string): Promise<void> {
  const count = await countPrescriptions(adapter, id);
  if (count > 0) {
    throw new Error('Used in a programme — remove it there first');
  }
  await adapter.runAsync('DELETE FROM exercises WHERE id = ?', [id]);
}
