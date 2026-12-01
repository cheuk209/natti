export const DDL_M1 = `
CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE exercises (
  id TEXT PRIMARY KEY, name TEXT NOT NULL,
  category TEXT NOT NULL, equipment TEXT NOT NULL, pattern TEXT NOT NULL,
  primary_muscles TEXT NOT NULL,
  progression_model TEXT NOT NULL,
  units TEXT NOT NULL DEFAULT 'kg',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE programmes (
  id TEXT PRIMARY KEY, name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE programme_days (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  label TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0,
  UNIQUE (programme_id, day_of_week)
);
CREATE TABLE exercise_prescriptions (
  id TEXT PRIMARY KEY,
  programme_day_id TEXT NOT NULL REFERENCES programme_days(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL DEFAULT 0,
  progression_config TEXT NOT NULL,
  rep_min INTEGER, rep_max INTEGER,
  weight_kg REAL, assistance_kg REAL, time_sec INTEGER
);
CREATE TABLE workout_sessions (
  id TEXT PRIMARY KEY,
  programme_day_id TEXT REFERENCES programme_days(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  started_at TEXT NOT NULL, ended_at TEXT,
  notes TEXT
);
CREATE TABLE exercise_sessions (
  id TEXT PRIMARY KEY,
  workout_session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id TEXT,
  exercise_name TEXT NOT NULL, category TEXT NOT NULL, equipment TEXT NOT NULL,
  pattern TEXT NOT NULL, primary_muscles TEXT NOT NULL, progression_model TEXT NOT NULL,
  units TEXT NOT NULL DEFAULT 'kg',
  prescribed_sets INTEGER NOT NULL,
  prescribed_rep_min INTEGER, prescribed_rep_max INTEGER,
  prescribed_weight_kg REAL, prescribed_assistance_kg REAL, prescribed_time_sec INTEGER,
  prescribed_progression_config TEXT,
  position INTEGER NOT NULL DEFAULT 0, notes TEXT
);
CREATE TABLE set_records (
  id TEXT PRIMARY KEY,
  exercise_session_id TEXT NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL,
  reps INTEGER,
  weight_kg REAL, assistance_kg REAL,
  duration_sec INTEGER,
  rir INTEGER,
  is_max_rep_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  CHECK ((reps IS NOT NULL OR duration_sec IS NOT NULL)
     AND NOT (reps IS NOT NULL AND duration_sec IS NOT NULL))
);
CREATE TABLE run_sessions (
  id TEXT PRIMARY KEY, date TEXT NOT NULL,
  run_type TEXT NOT NULL CHECK (run_type IN ('easy','interval')),
  duration_sec INTEGER NOT NULL CHECK (duration_sec > 0),
  distance_m REAL, notes TEXT, created_at TEXT NOT NULL
);
CREATE TABLE recovery_checkins (
  id TEXT PRIMARY KEY, date TEXT NOT NULL,
  energy INTEGER NOT NULL CHECK (energy BETWEEN 1 AND 5),
  soreness INTEGER NOT NULL CHECK (soreness BETWEEN 1 AND 5),
  sleep_hours REAL, last_session_felt_hard INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE user_goals (
  id TEXT PRIMARY KEY, title TEXT NOT NULL,
  goal_type TEXT NOT NULL,
  target_value REAL, target_date TEXT, achieved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE body_metrics (
  id TEXT PRIMARY KEY, date TEXT NOT NULL,
  metric TEXT NOT NULL,
  value REAL NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE INDEX idx_es_ws ON exercise_sessions(workout_session_id);
CREATE INDEX idx_es_eid ON exercise_sessions(exercise_id);
CREATE INDEX idx_sr_es ON set_records(exercise_session_id);
CREATE INDEX idx_ws_date ON workout_sessions(date);
CREATE INDEX idx_runs_date ON run_sessions(date);
CREATE INDEX idx_rc_date ON recovery_checkins(date);
`;

export interface TableDef {
  name: string;
  columns: string[];
}

/**
 * The 12 data tables in parent-first (INSERT) order, with explicit column
 * lists. Repositories and export/import use these lists, never `SELECT *`.
 * DELETE order is the reverse of this list (child-first).
 */
export const TABLES: TableDef[] = [
  {
    name: 'exercises',
    columns: ['id', 'name', 'category', 'equipment', 'pattern', 'primary_muscles', 'progression_model', 'units', 'created_at', 'updated_at'],
  },
  {
    name: 'programmes',
    columns: ['id', 'name', 'active', 'created_at', 'updated_at'],
  },
  {
    name: 'programme_days',
    columns: ['id', 'programme_id', 'day_of_week', 'label', 'position', 'modality'],
  },
  {
    name: 'exercise_prescriptions',
    columns: ['id', 'programme_day_id', 'exercise_id', 'position', 'progression_config', 'rep_min', 'rep_max', 'weight_kg', 'assistance_kg', 'time_sec'],
  },
  {
    name: 'workout_sessions',
    columns: ['id', 'programme_day_id', 'date', 'status', 'started_at', 'ended_at', 'notes'],
  },
  {
    name: 'exercise_sessions',
    columns: ['id', 'workout_session_id', 'exercise_id', 'exercise_name', 'category', 'equipment', 'pattern', 'primary_muscles', 'progression_model', 'units', 'prescribed_sets', 'prescribed_rep_min', 'prescribed_rep_max', 'prescribed_weight_kg', 'prescribed_assistance_kg', 'prescribed_time_sec', 'prescribed_progression_config', 'position', 'notes'],
  },
  {
    name: 'set_records',
    columns: ['id', 'exercise_session_id', 'set_number', 'reps', 'weight_kg', 'assistance_kg', 'duration_sec', 'rir', 'is_max_rep_test', 'created_at'],
  },
  {
    name: 'run_sessions',
    columns: ['id', 'date', 'run_type', 'duration_sec', 'distance_m', 'notes', 'created_at'],
  },
  {
    name: 'recovery_checkins',
    columns: ['id', 'date', 'energy', 'soreness', 'sleep_hours', 'last_session_felt_hard', 'created_at'],
  },
  {
    name: 'user_goals',
    columns: ['id', 'title', 'goal_type', 'target_value', 'target_date', 'achieved', 'created_at'],
  },
  {
    name: 'body_metrics',
    columns: ['id', 'date', 'metric', 'value', 'created_at'],
  },
  {
    name: 'app_settings',
    columns: ['key', 'value'],
  },
];

export const tableByName = (name: string): TableDef => {
  const t = TABLES.find((x) => x.name === name);
  if (!t) throw new Error(`Unknown table: ${name}`);
  return t;
};
