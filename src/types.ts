import type { DateStr } from '@/lib/dates';

export type Category = 'push' | 'pull' | 'legs' | 'core' | 'mobility' | 'cardio' | 'full_body';
export type Equipment = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight' | 'assisted' | 'band' | 'none' | 'medicine_ball' | 'kettlebell';
export type Pattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'carry'
  | 'core'
  | 'mobility'
  | 'walk'
  | 'run'
  | 'elbow_flex'
  | 'elbow_ext'
  | 'rotation'
  | 'lateral_raise';
export type ProgressionModel = 'double' | 'assisted' | 'fixed' | 'weight' | 'test_max' | 'time_distance' | 'manual';
export type WorkoutStatus = 'in_progress' | 'completed' | 'abandoned';
export type RunType = 'easy' | 'interval';
export type DayModality = 'strength' | 'ballistic' | 'hypertrophy' | 'conditioning';
export type VolumeTrend = 'up' | 'down' | 'flat' | 'none';

export interface ProgressionConfig {
  sets?: number;
  incrementKg?: number;
  assistDecrementKg?: number;
  rirTarget?: number;
  testEveryDays?: number;
  restSec?: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  equipment: Equipment;
  pattern: Pattern;
  primary_muscles: string[];
  progression_model: ProgressionModel;
  units: string;
  created_at: string;
  updated_at: string;
}

export interface Programme {
  id: string;
  name: string;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface ProgrammeDay {
  id: string;
  programme_id: string;
  day_of_week: number; // Mon=0 .. Sun=6
  label: string;
  position: number;
  modality: DayModality | null;
}

export interface ExercisePrescription {
  id: string;
  programme_day_id: string;
  exercise_id: string;
  position: number;
  progression_config: ProgressionConfig;
  rep_min: number | null;
  rep_max: number | null;
  weight_kg: number | null;
  assistance_kg: number | null;
  time_sec: number | null;
}

export interface WorkoutSession {
  id: string;
  programme_day_id: string | null;
  date: DateStr;
  status: WorkoutStatus;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
}

export interface ExerciseSession {
  id: string;
  workout_session_id: string;
  exercise_id: string | null;
  exercise_name: string;
  category: Category;
  equipment: Equipment;
  pattern: Pattern;
  primary_muscles: string[];
  progression_model: ProgressionModel;
  units: string;
  prescribed_sets: number;
  prescribed_rep_min: number | null;
  prescribed_rep_max: number | null;
  prescribed_weight_kg: number | null;
  prescribed_assistance_kg: number | null;
  prescribed_time_sec: number | null;
  prescribed_progression_config: ProgressionConfig | null;
  position: number;
  notes: string | null;
}

export interface SetRecord {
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

export interface RunSession {
  id: string;
  date: DateStr;
  run_type: RunType;
  duration_sec: number;
  distance_m: number | null;
  notes: string | null;
  created_at: string;
}

export type RunLog = RunSession;

export interface RecoveryCheckin {
  id: string;
  date: DateStr;
  energy: number;
  soreness: number;
  sleep_hours: number | null;
  last_session_felt_hard: number;
  created_at: string;
}

export interface UserGoal {
  id: string;
  title: string;
  goal_type: string;
  target_value: number | null;
  target_date: string | null;
  achieved: number;
  created_at: string;
}

export interface BodyMetric {
  id: string;
  date: DateStr;
  metric: string;
  value: number;
  created_at: string;
}

export interface AppSetting {
  key: string;
  value: string;
}

export interface MigrationRow {
  version: number;
  applied_at: string;
}

// ---- domain input/output types ----

export interface RecoveryInput {
  energy: number; // 1=exhausted .. 5=full
  soreness: number; // 1=none .. 5=very sore
  sleepHours?: number | null;
  lastSessionFeltHard: boolean;
  recentVolumeTrend?: VolumeTrend;
  consecutiveLowEnergy?: number;
}

export type RecoveryLevel = 'RED' | 'AMBER' | 'GREEN';

export interface RecoverySignal {
  level: RecoveryLevel;
  reasons: string[];
  guidance: string[];
}

export interface ProgressionPrescription {
  progression_config: ProgressionConfig;
  rep_min: number | null;
  rep_max: number | null;
  weight_kg: number | null;
  assistance_kg: number | null;
  time_sec: number | null;
  progression_model: ProgressionModel;
  prescribed_sets: number;
}

export interface ProgressionRecommendation {
  action: 'advance' | 'hold';
  next: {
    weightKg?: number;
    assistanceKg?: number;
    repMin?: number;
    repMax?: number;
    timeSec?: number;
  };
  rationale: string;
}

export interface WeekPoint {
  weekStart: DateStr;
  tonnageKg: number;
  totalReps: number;
  timedSec: number;
  sessions: number;
}

export interface GoalStatus {
  progress: number; // 0..1
  achieved: boolean;
  detail: string;
}

export interface PrescriptionWithExercise extends ExercisePrescription {
  exercise: Exercise;
}

export interface ProgrammeDayWithPrescriptions extends ProgrammeDay {
  prescriptions: PrescriptionWithExercise[];
}

export interface ProgrammeTree {
  programme: Programme;
  days: ProgrammeDayWithPrescriptions[];
}

export interface ExerciseHistoryEntry {
  session: ExerciseSession;
  sets: SetRecord[];
  date: DateStr;
}

export type SessionTemplate = Omit<ExerciseSession, 'id' | 'workout_session_id'>;

export interface ProgrammeSaveInput {
  name: string;
  days: {
    day_of_week: number;
    label: string;
    modality: DayModality | null;
    prescriptions: {
      exercise_id: string;
      progression_config: ProgressionConfig;
      rep_min: number | null;
      rep_max: number | null;
      weight_kg: number | null;
      assistance_kg: number | null;
      time_sec: number | null;
    }[];
  }[];
}
