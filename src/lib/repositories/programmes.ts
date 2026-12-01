import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type {
  DayModality,
  Exercise,
  ExercisePrescription,
  PrescriptionWithExercise,
  Programme,
  ProgrammeDay,
  ProgrammeDayWithPrescriptions,
  ProgrammeSaveInput,
  ProgrammeTree,
  ProgressionConfig,
} from '@/types';
import { decodeObject } from './sql';

interface ProgrammeRow {
  id: string;
  name: string;
  active: number;
  created_at: string;
  updated_at: string;
}

interface DayRow {
  id: string;
  programme_id: string;
  day_of_week: number;
  label: string;
  position: number;
  modality: string | null;
}

interface PrescriptionRow {
  id: string;
  programme_day_id: string;
  exercise_id: string;
  position: number;
  progression_config: string;
  rep_min: number | null;
  rep_max: number | null;
  weight_kg: number | null;
  assistance_kg: number | null;
  time_sec: number | null;
}

function mapDay(r: DayRow): ProgrammeDay {
  return {
    id: r.id,
    programme_id: r.programme_id,
    day_of_week: r.day_of_week,
    label: r.label,
    position: r.position,
    modality: (r.modality as DayModality | null) ?? null,
  };
}

function mapPrescription(r: PrescriptionRow): ExercisePrescription {
  return {
    id: r.id,
    programme_day_id: r.programme_day_id,
    exercise_id: r.exercise_id,
    position: r.position,
    progression_config: decodeObject<ProgressionConfig>(r.progression_config) ?? {},
    rep_min: r.rep_min,
    rep_max: r.rep_max,
    weight_kg: r.weight_kg,
    assistance_kg: r.assistance_kg,
    time_sec: r.time_sec,
  };
}

export async function getActiveProgramme(adapter: DbAdapter): Promise<Programme | null> {
  const rows = await adapter.getAllAsync<ProgrammeRow>(
    'SELECT id, name, active, created_at, updated_at FROM programmes WHERE active = 1 ORDER BY created_at DESC LIMIT 1',
  );
  if (!rows.length) return null;
  const r = rows[0];
  return { id: r.id, name: r.name, active: r.active, created_at: r.created_at, updated_at: r.updated_at };
}

export async function getActiveProgrammeTree(adapter: DbAdapter): Promise<ProgrammeTree | null> {
  const programme = await getActiveProgramme(adapter);
  if (!programme) return null;

  const days = await adapter.getAllAsync<DayRow>(
    'SELECT id, programme_id, day_of_week, label, position, modality FROM programme_days WHERE programme_id = ? ORDER BY day_of_week, position',
    [programme.id],
  );

  if (!days.length) {
    return { programme, days: [] };
  }

  const placeholders = days.map(() => '?').join(',');
  const presRows = await adapter.getAllAsync<PrescriptionRow>(
    `SELECT id, programme_day_id, exercise_id, position, progression_config, rep_min, rep_max, weight_kg, assistance_kg, time_sec
     FROM exercise_prescriptions WHERE programme_day_id IN (${placeholders}) ORDER BY position`,
    days.map((d) => d.id),
  );

  const exerciseIds = [...new Set(presRows.map((p) => p.exercise_id))];
  const exercises = new Map<string, Exercise>();
  if (exerciseIds.length) {
    const exPlaceholders = exerciseIds.map(() => '?').join(',');
    const exRows = await adapter.getAllAsync<{
      id: string; name: string; category: string; equipment: string; pattern: string;
      primary_muscles: string; progression_model: string; units: string; created_at: string; updated_at: string;
    }>(
      `SELECT id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at
       FROM exercises WHERE id IN (${exPlaceholders})`,
      exerciseIds,
    );
    for (const er of exRows) {
      exercises.set(er.id, {
        id: er.id,
        name: er.name,
        category: er.category as Exercise['category'],
        equipment: er.equipment as Exercise['equipment'],
        pattern: er.pattern as Exercise['pattern'],
        primary_muscles: decodeObject<string[]>(er.primary_muscles) ?? [],
        progression_model: er.progression_model as Exercise['progression_model'],
        units: er.units,
        created_at: er.created_at,
        updated_at: er.updated_at,
      });
    }
  }

  const daysWithPrescriptions: ProgrammeDayWithPrescriptions[] = days.map((d) => {
    const prescriptions: PrescriptionWithExercise[] = presRows
      .filter((p) => p.programme_day_id === d.id)
      .map((p) => {
        const exercise = exercises.get(p.exercise_id);
        return {
          ...mapPrescription(p),
          exercise: exercise ?? {
            id: p.exercise_id,
            name: 'Unknown exercise',
            category: 'full_body',
            equipment: 'none',
            pattern: 'mobility',
            primary_muscles: [],
            progression_model: 'fixed',
            units: 'kg',
            created_at: '',
            updated_at: '',
          },
        };
      });
    return { ...mapDay(d), prescriptions };
  });

  return { programme, days: daysWithPrescriptions };
}

export async function saveProgramme(adapter: DbAdapter, input: ProgrammeSaveInput): Promise<void> {
  const programme = await getActiveProgramme(adapter);
  await adapter.transactionAsync(async () => {
    if (programme) {
      await adapter.runAsync('UPDATE programmes SET name = ?, updated_at = ? WHERE id = ?', [
        input.name,
        nowIso(),
        programme.id,
      ]);
      const dayRows = await adapter.getAllAsync<{ id: string }>(
        'SELECT id FROM programme_days WHERE programme_id = ?',
        [programme.id],
      );
      const dayIds = dayRows.map((d) => d.id);
      if (dayIds.length) {
        const placeholders = dayIds.map(() => '?').join(',');
        await adapter.runAsync(`DELETE FROM exercise_prescriptions WHERE programme_day_id IN (${placeholders})`, dayIds);
      }
      await adapter.runAsync('DELETE FROM programme_days WHERE programme_id = ?', [programme.id]);
      await insertDays(adapter, programme.id, input.days);
    } else {
      const id = newId();
      const now = nowIso();
      await adapter.runAsync(
        'INSERT INTO programmes (id, name, active, created_at, updated_at) VALUES (?, ?, 1, ?, ?)',
        [id, input.name, now, now],
      );
      await insertDays(adapter, id, input.days);
    }
  });
}

export async function getProgrammeDay(adapter: DbAdapter, id: string): Promise<ProgrammeDay | null> {
  const rows = await adapter.getAllAsync<DayRow>(
    'SELECT id, programme_id, day_of_week, label, position, modality FROM programme_days WHERE id = ?',
    [id],
  );
  return rows.length ? mapDay(rows[0]) : null;
}

async function insertDays(
  adapter: DbAdapter,
  programmeId: string,
  days: ProgrammeSaveInput['days'],
): Promise<void> {
  for (const day of days) {
    const dayId = newId();
    await adapter.runAsync(
      'INSERT INTO programme_days (id, programme_id, day_of_week, label, position, modality) VALUES (?, ?, ?, ?, ?, ?)',
      [dayId, programmeId, day.day_of_week, day.label, day.day_of_week, day.modality ?? null],
    );
    for (let i = 0; i < day.prescriptions.length; i++) {
      const p = day.prescriptions[i];
      await adapter.runAsync(
        `INSERT INTO exercise_prescriptions
          (id, programme_day_id, exercise_id, position, progression_config, rep_min, rep_max, weight_kg, assistance_kg, time_sec)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId(),
          dayId,
          p.exercise_id,
          i,
          JSON.stringify(p.progression_config ?? {}),
          p.rep_min,
          p.rep_max,
          p.weight_kg,
          p.assistance_kg,
          p.time_sec,
        ],
      );
    }
  }
}
