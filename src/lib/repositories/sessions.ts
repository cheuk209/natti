import type { DbAdapter } from '@/lib/adapter';
import type {
  Category,
  Equipment,
  ExerciseHistoryEntry,
  ExerciseSession,
  Pattern,
  ProgressionConfig,
  ProgressionModel,
  SetRecord,
  WorkoutSession,
  WorkoutStatus,
} from '@/types';
import { decodeObject, decodeStringArray } from './sql';

interface WorkoutRow {
  id: string;
  programme_day_id: string | null;
  date: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
}

interface ExerciseSessionRow {
  id: string;
  workout_session_id: string;
  exercise_id: string | null;
  exercise_name: string;
  category: string;
  equipment: string;
  pattern: string;
  primary_muscles: string;
  progression_model: string;
  units: string;
  prescribed_sets: number;
  prescribed_rep_min: number | null;
  prescribed_rep_max: number | null;
  prescribed_weight_kg: number | null;
  prescribed_assistance_kg: number | null;
  prescribed_time_sec: number | null;
  prescribed_progression_config: string | null;
  position: number;
  notes: string | null;
}

interface SetRow {
  id: string;
  exercise_session_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  assistance_kg: number | null;
  duration_sec: number | null;
  rir: number | null;
  is_max_rep_test: number;
  created_at: string;
}

function mapWorkout(r: WorkoutRow): WorkoutSession {
  return {
    id: r.id,
    programme_day_id: r.programme_day_id,
    date: r.date,
    status: r.status as WorkoutStatus,
    started_at: r.started_at,
    ended_at: r.ended_at,
    notes: r.notes,
  };
}

function mapExerciseSession(r: ExerciseSessionRow): ExerciseSession {
  return {
    id: r.id,
    workout_session_id: r.workout_session_id,
    exercise_id: r.exercise_id,
    exercise_name: r.exercise_name,
    category: r.category as Category,
    equipment: r.equipment as Equipment,
    pattern: r.pattern as Pattern,
    primary_muscles: decodeStringArray(r.primary_muscles),
    progression_model: r.progression_model as ProgressionModel,
    units: r.units,
    prescribed_sets: r.prescribed_sets,
    prescribed_rep_min: r.prescribed_rep_min,
    prescribed_rep_max: r.prescribed_rep_max,
    prescribed_weight_kg: r.prescribed_weight_kg,
    prescribed_assistance_kg: r.prescribed_assistance_kg,
    prescribed_time_sec: r.prescribed_time_sec,
    prescribed_progression_config: decodeObject<ProgressionConfig>(r.prescribed_progression_config),
    position: r.position,
    notes: r.notes,
  };
}

function mapSet(r: SetRow): SetRecord {
  return {
    id: r.id,
    exercise_session_id: r.exercise_session_id,
    set_number: r.set_number,
    reps: r.reps,
    weight_kg: r.weight_kg,
    assistance_kg: r.assistance_kg,
    duration_sec: r.duration_sec,
    rir: r.rir,
    is_max_rep_test: r.is_max_rep_test,
    created_at: r.created_at,
  };
}

const WS_COLS = 'id, programme_day_id, date, status, started_at, ended_at, notes';
const ES_COLS =
  'id, workout_session_id, exercise_id, exercise_name, category, equipment, pattern, primary_muscles, progression_model, units, prescribed_sets, prescribed_rep_min, prescribed_rep_max, prescribed_weight_kg, prescribed_assistance_kg, prescribed_time_sec, prescribed_progression_config, position, notes';
const SET_COLS = 'id, exercise_session_id, set_number, reps, weight_kg, assistance_kg, duration_sec, rir, is_max_rep_test, created_at';

export async function insertWorkoutSession(adapter: DbAdapter, ws: WorkoutSession): Promise<void> {
  await adapter.runAsync(
    `INSERT INTO workout_sessions (id, programme_day_id, date, status, started_at, ended_at, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [ws.id, ws.programme_day_id, ws.date, ws.status, ws.started_at, ws.ended_at, ws.notes],
  );
}

export async function insertExerciseSession(adapter: DbAdapter, es: ExerciseSession): Promise<void> {
  await adapter.runAsync(
    `INSERT INTO exercise_sessions
      (id, workout_session_id, exercise_id, exercise_name, category, equipment, pattern, primary_muscles, progression_model, units, prescribed_sets, prescribed_rep_min, prescribed_rep_max, prescribed_weight_kg, prescribed_assistance_kg, prescribed_time_sec, prescribed_progression_config, position, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      es.id,
      es.workout_session_id,
      es.exercise_id,
      es.exercise_name,
      es.category,
      es.equipment,
      es.pattern,
      JSON.stringify(es.primary_muscles),
      es.progression_model,
      es.units,
      es.prescribed_sets,
      es.prescribed_rep_min,
      es.prescribed_rep_max,
      es.prescribed_weight_kg,
      es.prescribed_assistance_kg,
      es.prescribed_time_sec,
      es.prescribed_progression_config ? JSON.stringify(es.prescribed_progression_config) : null,
      es.position,
      es.notes,
    ],
  );
}

export async function insertSetRecord(adapter: DbAdapter, sr: SetRecord): Promise<void> {
  await adapter.runAsync(
    `INSERT INTO set_records (id, exercise_session_id, set_number, reps, weight_kg, assistance_kg, duration_sec, rir, is_max_rep_test, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [sr.id, sr.exercise_session_id, sr.set_number, sr.reps, sr.weight_kg, sr.assistance_kg, sr.duration_sec, sr.rir, sr.is_max_rep_test, sr.created_at],
  );
}

export async function getWorkoutSession(adapter: DbAdapter, id: string): Promise<WorkoutSession | null> {
  const rows = await adapter.getAllAsync<WorkoutRow>(`SELECT ${WS_COLS} FROM workout_sessions WHERE id = ?`, [id]);
  return rows.length ? mapWorkout(rows[0]) : null;
}

export async function getInProgressWorkoutForDate(adapter: DbAdapter, date: string): Promise<WorkoutSession | null> {
  const rows = await adapter.getAllAsync<WorkoutRow>(
    `SELECT ${WS_COLS} FROM workout_sessions WHERE status = 'in_progress' AND date = ? ORDER BY started_at DESC LIMIT 1`,
    [date],
  );
  return rows.length ? mapWorkout(rows[0]) : null;
}

export async function getExerciseSessionsByWorkout(adapter: DbAdapter, workoutSessionId: string): Promise<ExerciseSession[]> {
  const rows = await adapter.getAllAsync<ExerciseSessionRow>(
    `SELECT ${ES_COLS} FROM exercise_sessions WHERE workout_session_id = ? ORDER BY position`,
    [workoutSessionId],
  );
  return rows.map(mapExerciseSession);
}

export async function getSetRecordsByExerciseSession(adapter: DbAdapter, exerciseSessionId: string): Promise<SetRecord[]> {
  const rows = await adapter.getAllAsync<SetRow>(
    `SELECT ${SET_COLS} FROM set_records WHERE exercise_session_id = ? ORDER BY set_number`,
    [exerciseSessionId],
  );
  return rows.map(mapSet);
}

export async function getSetRecordsByWorkout(adapter: DbAdapter, workoutSessionId: string): Promise<SetRecord[]> {
  const rows = await adapter.getAllAsync<SetRow & { exercise_session_id: string }>(
    `SELECT ${SET_COLS.split(', ').map((c) => `sr.${c}`).join(', ')}
     FROM set_records sr JOIN exercise_sessions es ON es.id = sr.exercise_session_id
     WHERE es.workout_session_id = ? ORDER BY sr.set_number`,
    [workoutSessionId],
  );
  return rows.map(mapSet);
}

export async function updateWorkoutStatus(
  adapter: DbAdapter,
  id: string,
  status: WorkoutStatus,
  endedAt: string | null = null,
): Promise<void> {
  await adapter.runAsync('UPDATE workout_sessions SET status = ?, ended_at = ? WHERE id = ?', [status, endedAt, id]);
}

export async function deleteWorkoutSession(adapter: DbAdapter, id: string): Promise<void> {
  await adapter.runAsync('DELETE FROM workout_sessions WHERE id = ?', [id]);
}

type HistoryRow = ExerciseSessionRow & { workout_date: string };

async function buildHistory(adapter: DbAdapter, rows: HistoryRow[]): Promise<ExerciseHistoryEntry[]> {
  const entries: ExerciseHistoryEntry[] = [];
  for (const r of rows) {
    const sets = await getSetRecordsByExerciseSession(adapter, r.id);
    entries.push({ session: mapExerciseSession(r), sets, date: r.workout_date });
  }
  return entries;
}

export async function getExerciseHistory(adapter: DbAdapter, exerciseId: string): Promise<ExerciseHistoryEntry[]> {
  const rows = await adapter.getAllAsync<HistoryRow>(
    `SELECT ${ES_COLS.split(', ').map((c) => `es.${c}`).join(', ')}, ws.date AS workout_date
     FROM exercise_sessions es JOIN workout_sessions ws ON ws.id = es.workout_session_id
     WHERE es.exercise_id = ? ORDER BY ws.date DESC, es.position ASC`,
    [exerciseId],
  );
  return buildHistory(adapter, rows);
}

export async function listAllExerciseHistory(adapter: DbAdapter): Promise<ExerciseHistoryEntry[]> {
  const rows = await adapter.getAllAsync<HistoryRow>(
    `SELECT ${ES_COLS.split(', ').map((c) => `es.${c}`).join(', ')}, ws.date AS workout_date
     FROM exercise_sessions es JOIN workout_sessions ws ON ws.id = es.workout_session_id
     ORDER BY ws.date DESC, es.position ASC`,
  );
  return buildHistory(adapter, rows);
}

export async function listWorkoutSessions(
  adapter: DbAdapter,
  opts: { status?: WorkoutStatus; limit?: number } = {},
): Promise<WorkoutSession[]> {
  const where = opts.status ? ' WHERE status = ?' : '';
  const params = opts.status ? [opts.status] : [];
  const limit = opts.limit ? ` LIMIT ${opts.limit}` : '';
  const rows = await adapter.getAllAsync<WorkoutRow>(
    `SELECT ${WS_COLS} FROM workout_sessions${where} ORDER BY date DESC, started_at DESC${limit}`,
    params,
  );
  return rows.map(mapWorkout);
}

export interface WorkoutVolumeSession {
  id: string;
  date: string;
  sets: { reps: number | null; weight_kg: number | null; duration_sec: number | null }[];
}

/** One entry per completed workout session, with its set rows (empty when no sets logged). */
export async function listCompletedWorkoutVolume(adapter: DbAdapter): Promise<WorkoutVolumeSession[]> {
  const rows = await adapter.getAllAsync<{
    id: string;
    date: string;
    reps: number | null;
    weight_kg: number | null;
    duration_sec: number | null;
  }>(
    `SELECT ws.id, ws.date, sr.reps, sr.weight_kg, sr.duration_sec
     FROM workout_sessions ws
     LEFT JOIN exercise_sessions es ON es.workout_session_id = ws.id
     LEFT JOIN set_records sr ON sr.exercise_session_id = es.id
     WHERE ws.status = 'completed'
     ORDER BY ws.date, ws.id, es.position, sr.set_number`,
  );
  const map = new Map<string, WorkoutVolumeSession>();
  for (const r of rows) {
    let entry = map.get(r.id);
    if (!entry) {
      entry = { id: r.id, date: r.date, sets: [] };
      map.set(r.id, entry);
    }
    if (r.reps != null || r.duration_sec != null) {
      entry.sets.push({ reps: r.reps, weight_kg: r.weight_kg, duration_sec: r.duration_sec });
    }
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}
