import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { Category, DayModality, Equipment, Pattern, ProgressionModel } from '@/types';

interface SeedExercise {
  name: string;
  category: Category;
  equipment: Equipment;
  pattern: Pattern;
  primary_muscles: string[];
  progression_model: ProgressionModel;
}

const LIBRARY: SeedExercise[] = [
  { name: 'Barbell Bench Press', category: 'push', equipment: 'barbell', pattern: 'horizontal_push', primary_muscles: ['chest', 'triceps', 'shoulders'], progression_model: 'double' },
  { name: 'Barbell Back Squat', category: 'legs', equipment: 'barbell', pattern: 'squat', primary_muscles: ['quads', 'glutes'], progression_model: 'double' },
  { name: 'Barbell Deadlift', category: 'legs', equipment: 'barbell', pattern: 'hinge', primary_muscles: ['hamstrings', 'glutes', 'back'], progression_model: 'double' },
  { name: 'Overhead Press', category: 'push', equipment: 'barbell', pattern: 'vertical_push', primary_muscles: ['shoulders', 'triceps'], progression_model: 'double' },
  { name: 'Barbell Row', category: 'pull', equipment: 'barbell', pattern: 'horizontal_pull', primary_muscles: ['back', 'biceps'], progression_model: 'double' },
  { name: 'Assisted Pull-Up', category: 'pull', equipment: 'assisted', pattern: 'vertical_pull', primary_muscles: ['back', 'biceps'], progression_model: 'assisted' },
  { name: 'Lat Pulldown', category: 'pull', equipment: 'cable', pattern: 'vertical_pull', primary_muscles: ['back', 'biceps'], progression_model: 'weight' },
  { name: 'DB Shoulder Press', category: 'push', equipment: 'dumbbell', pattern: 'vertical_push', primary_muscles: ['shoulders', 'triceps'], progression_model: 'double' },
  { name: 'DB Curl', category: 'pull', equipment: 'dumbbell', pattern: 'elbow_flex', primary_muscles: ['biceps'], progression_model: 'weight' },
  { name: 'Triceps Pushdown', category: 'push', equipment: 'cable', pattern: 'elbow_ext', primary_muscles: ['triceps'], progression_model: 'weight' },
  { name: 'Push-Up', category: 'push', equipment: 'bodyweight', pattern: 'horizontal_push', primary_muscles: ['chest', 'triceps'], progression_model: 'test_max' },
  { name: 'Strict Pull-Up', category: 'pull', equipment: 'bodyweight', pattern: 'vertical_pull', primary_muscles: ['back', 'biceps'], progression_model: 'test_max' },
  { name: 'Plank', category: 'core', equipment: 'bodyweight', pattern: 'core', primary_muscles: ['core'], progression_model: 'fixed' },
  { name: 'RDL', category: 'legs', equipment: 'barbell', pattern: 'hinge', primary_muscles: ['hamstrings', 'glutes'], progression_model: 'double' },
  { name: 'DB Split Squat', category: 'legs', equipment: 'dumbbell', pattern: 'lunge', primary_muscles: ['quads', 'glutes'], progression_model: 'double' },
  { name: 'Face Pull', category: 'pull', equipment: 'cable', pattern: 'horizontal_pull', primary_muscles: ['shoulders', 'back'], progression_model: 'weight' },
  { name: 'Farmer Carry', category: 'full_body', equipment: 'dumbbell', pattern: 'carry', primary_muscles: ['grip', 'core', 'traps'], progression_model: 'fixed' },
  { name: 'Hip Thrust', category: 'legs', equipment: 'barbell', pattern: 'hinge', primary_muscles: ['glutes'], progression_model: 'double' },
  { name: 'Box Jump', category: 'legs', equipment: 'bodyweight', pattern: 'squat', primary_muscles: ['quads', 'glutes'], progression_model: 'manual' },
  { name: 'Broad Jump', category: 'legs', equipment: 'bodyweight', pattern: 'squat', primary_muscles: ['quads', 'glutes'], progression_model: 'manual' },
  { name: 'Med Ball Chest Throw', category: 'push', equipment: 'medicine_ball', pattern: 'horizontal_push', primary_muscles: ['chest', 'triceps'], progression_model: 'manual' },
  { name: '90/90 Hip Mobility', category: 'mobility', equipment: 'none', pattern: 'mobility', primary_muscles: ['hips'], progression_model: 'fixed' },
  { name: 'Couch Stretch', category: 'mobility', equipment: 'none', pattern: 'mobility', primary_muscles: ['hips', 'quads'], progression_model: 'fixed' },
  { name: 'Brisk Walk', category: 'cardio', equipment: 'none', pattern: 'walk', primary_muscles: [], progression_model: 'time_distance' },
  { name: 'Easy Run', category: 'cardio', equipment: 'none', pattern: 'run', primary_muscles: [], progression_model: 'time_distance' },
  { name: 'Interval Run', category: 'cardio', equipment: 'none', pattern: 'run', primary_muscles: [], progression_model: 'time_distance' },
  { name: 'Chest-Supported Row', category: 'pull', equipment: 'machine', pattern: 'horizontal_pull', primary_muscles: ['back', 'biceps'], progression_model: 'weight' },
  { name: 'Lateral Raise', category: 'push', equipment: 'dumbbell', pattern: 'lateral_raise', primary_muscles: ['shoulders'], progression_model: 'double' },
  { name: 'Back Extension', category: 'legs', equipment: 'bodyweight', pattern: 'hinge', primary_muscles: ['hamstrings', 'glutes', 'back'], progression_model: 'manual' },
  { name: 'Rhythmic Barbell Drill', category: 'full_body', equipment: 'barbell', pattern: 'rotation', primary_muscles: ['core', 'shoulders', 'back'], progression_model: 'manual' },
  { name: 'Kettlebell Swing', category: 'legs', equipment: 'kettlebell', pattern: 'hinge', primary_muscles: ['hamstrings', 'glutes', 'back'], progression_model: 'manual' },
  { name: 'Landmine Rotation', category: 'core', equipment: 'barbell', pattern: 'rotation', primary_muscles: ['core', 'back'], progression_model: 'manual' },
  { name: 'Med Ball Rotational Throw', category: 'core', equipment: 'medicine_ball', pattern: 'rotation', primary_muscles: ['core', 'back'], progression_model: 'manual' },
  { name: 'Incline DB Press', category: 'push', equipment: 'dumbbell', pattern: 'horizontal_push', primary_muscles: ['chest', 'shoulders', 'triceps'], progression_model: 'double' },
];

const GOALS: { title: string; goal_type: string; target_value: number | null }[] = [
  { title: '10 strict pull-ups', goal_type: 'strict_pull_ups', target_value: 10 },
  { title: 'Bench 85 kg', goal_type: 'bench_kg_reps', target_value: 85 },
  { title: '5 km in 28:00', goal_type: 'five_k_time', target_value: 1680 },
];

const PROGRAMME_NAME = 'Foundations 5-Day';

type SeedPrescription = [
  exercise: string,
  repMin: number | null,
  repMax: number | null,
  weightKg: number | null,
  assistanceKg: number | null,
  timeSec: number | null,
  config: Record<string, number>,
];

interface SeedDay {
  label: string;
  day_of_week: number;
  modality: DayModality | null;
  prescriptions: SeedPrescription[];
}

// The programme definition in code is the source of truth: when this changes,
// existing installs adopt the new version on the next app start.
const PROGRAMME_DAYS: SeedDay[] = [
  {
    label: 'Strength + Upper-Body',
    day_of_week: 0,
    modality: 'strength',
    prescriptions: [
      ['Barbell Bench Press', 4, 6, 40, null, null, { sets: 3, incrementKg: 2.5, rirTarget: 3 }],
      ['Strict Pull-Up', 2, 2, null, null, null, { sets: 4, testEveryDays: 21 }],
      ['Barbell Back Squat', 5, 6, 50, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 3 }],
      ['Chest-Supported Row', 6, 10, 35, null, null, { sets: 3, incrementKg: 2.5, rirTarget: 2 }],
      ['Lateral Raise', 12, 15, 5, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 2 }],
      ['Triceps Pushdown', 10, 12, 25, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 2 }],
      ['Back Extension', 10, 15, null, null, null, { sets: 3 }],
    ],
  },
  {
    label: 'Ballistic',
    day_of_week: 2,
    modality: 'ballistic',
    prescriptions: [
      ['Broad Jump', 3, 3, null, null, null, { sets: 3, restSec: 120 }],
      ['Rhythmic Barbell Drill', null, null, null, null, 20, { sets: 3, restSec: 90 }],
      ['Kettlebell Swing', 8, 8, null, null, null, { sets: 3, restSec: 90 }],
      ['Landmine Rotation', 5, 5, null, null, null, { sets: 3, restSec: 90 }],
      ['Med Ball Rotational Throw', 4, 4, null, null, null, { sets: 2, restSec: 60 }],
      ['Farmer Carry', null, null, null, null, 30, { sets: 2, restSec: 90 }],
    ],
  },
  {
    label: 'Intervals',
    day_of_week: 3,
    modality: 'conditioning',
    prescriptions: [
      ['Interval Run', null, null, null, null, 120, { sets: 6, restSec: 90 }],
    ],
  },
  {
    label: 'Hypertrophy',
    day_of_week: 4,
    modality: 'hypertrophy',
    prescriptions: [
      ['Barbell Bench Press', 6, 8, 40, null, null, { sets: 3, incrementKg: 2.5, rirTarget: 1 }],
      ['Assisted Pull-Up', 6, 8, null, 30, null, { sets: 3, assistDecrementKg: 2.5, rirTarget: 2 }],
      ['RDL', 6, 8, 40, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 1 }],
      ['Incline DB Press', 8, 12, 10, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 1 }],
      ['Chest-Supported Row', 8, 12, 35, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 1 }],
      ['Lateral Raise', 12, 20, 5, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 1 }],
      ['DB Curl', 10, 15, 10, null, null, { sets: 2, incrementKg: 2.5, rirTarget: 1 }],
    ],
  },
  {
    label: 'Conditioning + Mobility',
    day_of_week: 5,
    modality: 'conditioning',
    prescriptions: [
      ['Easy Run', null, null, null, null, 1800, {}],
      ['Couch Stretch', null, null, null, null, 60, { sets: 2 }],
      ['90/90 Hip Mobility', null, null, null, null, 60, { sets: 2 }],
    ],
  },
];

/** Stable fingerprint of the seed programme (djb2 over name + day definitions). */
function stableHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

const PROGRAMME_HASH = stableHash(`${PROGRAMME_NAME}\n${JSON.stringify(PROGRAMME_DAYS)}`);

async function insertGoals(adapter: DbAdapter, now: string): Promise<void> {
  for (const g of GOALS) {
    await adapter.runAsync(
      'INSERT INTO user_goals (id, title, goal_type, target_value, target_date, achieved, created_at) VALUES (?, ?, ?, ?, NULL, 0, ?)',
      [newId(), g.title, g.goal_type, g.target_value, now],
    );
  }
}

/** Insert any seed-library exercises missing from the DB (matched by name); returns name → id for all of LIBRARY. */
async function ensureLibrary(adapter: DbAdapter, now: string): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const rows = await adapter.getAllAsync<{ id: string; name: string }>('SELECT id, name FROM exercises');
  for (const row of rows) ids.set(row.name, row.id);
  for (const ex of LIBRARY) {
    if (ids.has(ex.name)) continue;
    const id = newId();
    ids.set(ex.name, id);
    await adapter.runAsync(
      `INSERT INTO exercises (id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'kg', ?, ?)`,
      [id, ex.name, ex.category, ex.equipment, ex.pattern, JSON.stringify(ex.primary_muscles), ex.progression_model, now, now],
    );
  }
  return ids;
}

/**
 * Insert the seed programme as the only active programme. Existing programmes are
 * deactivated, never deleted, so logged sessions keep their programme-day links.
 */
async function insertSeedProgramme(adapter: DbAdapter, now: string, ids: Map<string, string>): Promise<void> {
  await adapter.runAsync('UPDATE programmes SET active = 0, updated_at = ? WHERE active = 1', [now]);
  const programmeId = newId();
  await adapter.runAsync(
    'INSERT INTO programmes (id, name, active, created_at, updated_at) VALUES (?, ?, 1, ?, ?)',
    [programmeId, PROGRAMME_NAME, now, now],
  );
  for (const day of PROGRAMME_DAYS) {
    const dayId = newId();
    await adapter.runAsync(
      'INSERT INTO programme_days (id, programme_id, day_of_week, label, position, modality) VALUES (?, ?, ?, ?, ?, ?)',
      [dayId, programmeId, day.day_of_week, day.label, day.day_of_week, day.modality ?? null],
    );
    for (let i = 0; i < day.prescriptions.length; i++) {
      const [name, repMin, repMax, weightKg, assistanceKg, timeSec, config] = day.prescriptions[i];
      await adapter.runAsync(
        `INSERT INTO exercise_prescriptions (id, programme_day_id, exercise_id, position, progression_config, rep_min, rep_max, weight_kg, assistance_kg, time_sec)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId(), dayId, ids.get(name)!, i, JSON.stringify(config), repMin, repMax, weightKg, assistanceKg, timeSec],
      );
    }
  }
}

/** Adopt the current seed programme if the stored fingerprint is older. Safe on fresh and existing installs. */
async function adoptCurrentProgramme(adapter: DbAdapter): Promise<void> {
  const rows = await adapter.getAllAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'programme_seed'",
  );
  if (rows.length && rows[0]!.value === PROGRAMME_HASH) return;
  await adapter.transactionAsync(async () => {
    const now = nowIso();
    const ids = await ensureLibrary(adapter, now);
    await insertSeedProgramme(adapter, now, ids);
    await adapter.runAsync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', [
      'programme_seed',
      PROGRAMME_HASH,
    ]);
  });
}

/** Seed the starter exercise library, programme, and goals if not already seeded. Idempotent. */
export async function seedIfEmpty(adapter: DbAdapter): Promise<void> {
  const existing = await adapter.getAllAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'seeded'",
  );

  if (!existing.length) {
    await adapter.transactionAsync(async () => {
      const now = nowIso();
      const ids = await ensureLibrary(adapter, now);
      await insertSeedProgramme(adapter, now, ids);
      await insertGoals(adapter, now);
      await adapter.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['seeded', '1']);
      await adapter.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['goals_v2', '1']);
      await adapter.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['programme_seed', PROGRAMME_HASH]);
    });
    return;
  }

  // Existing installs keep their old goal rows; append the new targets once.
  const goalsV2 = await adapter.getAllAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'goals_v2'",
  );
  if (!goalsV2.length) {
    await adapter.transactionAsync(async () => {
      await insertGoals(adapter, nowIso());
      await adapter.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['goals_v2', '1']);
    });
  }

  // Existing installs adopt the current seed programme whenever it changes in code.
  await adoptCurrentProgramme(adapter);
}
