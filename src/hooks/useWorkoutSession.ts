import { useDb } from '@/lib/dbProvider';
import { emit } from '@/lib/bus';
import { newId } from '@/lib/id';
import { nowIso, todayLocal } from '@/lib/dates';
import { buildSessionTemplate } from '@/lib/engines/programme-service';
import {
  deleteWorkoutSession,
  getExerciseSessionsByWorkout,
  getInProgressWorkoutForDate,
  insertExerciseSession,
  insertSetRecord,
  insertWorkoutSession,
  updateWorkoutStatus,
} from '@/lib/repositories/sessions';
import type {
  Exercise,
  ExerciseSession,
  ProgrammeDayWithPrescriptions,
  SetRecord,
  WorkoutSession,
} from '@/types';

export interface SetInput {
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  assistance_kg: number | null;
  duration_sec: number | null;
  rir: number | null;
  is_max_rep_test: boolean;
}

export function useWorkoutSession() {
  const db = useDb();

  const start = async (day: ProgrammeDayWithPrescriptions): Promise<string> => {
    const date = todayLocal();
    const existing = await getInProgressWorkoutForDate(db, date);
    if (existing) return existing.id;

    const id = newId();
    const ws: WorkoutSession = {
      id,
      programme_day_id: day.id,
      date,
      status: 'in_progress',
      started_at: nowIso(),
      ended_at: null,
      notes: null,
    };
    await db.transactionAsync(async () => {
      await insertWorkoutSession(db, ws);
      for (const template of buildSessionTemplate(day)) {
        await insertExerciseSession(db, { ...template, id: newId(), workout_session_id: id });
      }
    });
    emit('data-changed');
    return id;
  };

  const logSet = async (exerciseSessionId: string, input: SetInput): Promise<void> => {
    const sr: SetRecord = {
      id: newId(),
      exercise_session_id: exerciseSessionId,
      set_number: input.set_number,
      reps: input.reps,
      weight_kg: input.weight_kg,
      assistance_kg: input.assistance_kg,
      duration_sec: input.duration_sec,
      rir: input.rir,
      is_max_rep_test: input.is_max_rep_test ? 1 : 0,
      created_at: nowIso(),
    };
    await insertSetRecord(db, sr);
    emit('data-changed');
  };

  const complete = async (id: string): Promise<void> => {
    await updateWorkoutStatus(db, id, 'completed', nowIso());
    emit('data-changed');
  };

  const abandon = async (id: string): Promise<void> => {
    await updateWorkoutStatus(db, id, 'abandoned', nowIso());
    emit('data-changed');
  };

  const deleteSession = async (id: string): Promise<void> => {
    await deleteWorkoutSession(db, id);
    emit('data-changed');
  };

  const addSubstituteExercise = async (workoutSessionId: string, exercise: Exercise): Promise<ExerciseSession> => {
    const existing = await getExerciseSessionsByWorkout(db, workoutSessionId);
    const position = existing.length;
    const es: ExerciseSession = {
      id: newId(),
      workout_session_id: workoutSessionId,
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      category: exercise.category,
      equipment: exercise.equipment,
      pattern: exercise.pattern,
      primary_muscles: exercise.primary_muscles,
      progression_model: exercise.progression_model,
      units: exercise.units,
      prescribed_sets: 3,
      prescribed_rep_min: null,
      prescribed_rep_max: null,
      prescribed_weight_kg: null,
      prescribed_assistance_kg: null,
      prescribed_time_sec: null,
      prescribed_progression_config: null,
      position,
      notes: null,
    };
    await insertExerciseSession(db, es);
    emit('data-changed');
    return es;
  };

  return { start, logSet, complete, abandon, deleteSession, addSubstituteExercise };
}
