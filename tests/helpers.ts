import type {
  ExerciseHistoryEntry,
  ExerciseSession,
  ProgressionPrescription,
  RunSession,
  SetRecord,
} from '@/types';

export function makeSet(over: Partial<SetRecord> = {}): SetRecord {
  return {
    id: 'set',
    exercise_session_id: 'es',
    set_number: 1,
    reps: null,
    weight_kg: null,
    assistance_kg: null,
    duration_sec: null,
    rir: null,
    is_max_rep_test: 0,
    created_at: '2024-01-01T00:00:00',
    ...over,
  };
}

export function makeExerciseSession(over: Partial<ExerciseSession> = {}): ExerciseSession {
  return {
    id: 'es',
    workout_session_id: 'ws',
    exercise_id: 'ex',
    exercise_name: 'Exercise',
    category: 'push',
    equipment: 'barbell',
    pattern: 'horizontal_push',
    primary_muscles: [],
    progression_model: 'double',
    units: 'kg',
    prescribed_sets: 3,
    prescribed_rep_min: 5,
    prescribed_rep_max: 8,
    prescribed_weight_kg: 40,
    prescribed_assistance_kg: null,
    prescribed_time_sec: null,
    prescribed_progression_config: null,
    position: 0,
    notes: null,
    ...over,
  };
}

export function makeHistory(
  date: string,
  sets: SetRecord[],
  sessionOver: Partial<ExerciseSession> = {},
): ExerciseHistoryEntry {
  return { session: makeExerciseSession(sessionOver), sets, date };
}

export function makePrescription(over: Partial<ProgressionPrescription> = {}): ProgressionPrescription {
  return {
    progression_config: {},
    rep_min: 5,
    rep_max: 8,
    weight_kg: 40,
    assistance_kg: null,
    time_sec: null,
    progression_model: 'double',
    prescribed_sets: 3,
    ...over,
  };
}

export function makeRun(over: Partial<RunSession> = {}): RunSession {
  return {
    id: 'r',
    date: '2024-01-01',
    run_type: 'easy',
    duration_sec: 1800,
    distance_m: 5000,
    notes: null,
    created_at: '2024-01-01T00:00:00',
    ...over,
  };
}
