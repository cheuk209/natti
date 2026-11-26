import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { Category, Equipment, Pattern, ProgressionModel } from '@/types';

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
  { name: 'Plank', category: 'core', equipment: 'bodyweight', pattern: 'core', primary_muscles: ['core'], progression_model: 'fixed' },
  { name: 'RDL', category: 'legs', equipment: 'barbell', pattern: 'hinge', primary_muscles: ['hamstrings', 'glutes'], progression_model: 'double' },
  { name: 'DB Split Squat', category: 'legs', equipment: 'dumbbell', pattern: 'lunge', primary_muscles: ['quads', 'glutes'], progression_model: 'double' },
  { name: 'Face Pull', category: 'pull', equipment: 'cable', pattern: 'horizontal_pull', primary_muscles: ['shoulders', 'back'], progression_model: 'weight' },
  { name: 'Farmer Carry', category: 'full_body', equipment: 'dumbbell', pattern: 'carry', primary_muscles: ['grip', 'core', 'traps'], progression_model: 'fixed' },
  { name: 'Hip Thrust', category: 'legs', equipment: 'barbell', pattern: 'hinge', primary_muscles: ['glutes'], progression_model: 'double' },
  { name: '90/90 Hip Mobility', category: 'mobility', equipment: 'none', pattern: 'mobility', primary_muscles: ['hips'], progression_model: 'fixed' },
  { name: 'Couch Stretch', category: 'mobility', equipment: 'none', pattern: 'mobility', primary_muscles: ['hips', 'quads'], progression_model: 'fixed' },
  { name: 'Brisk Walk', category: 'cardio', equipment: 'none', pattern: 'walk', primary_muscles: [], progression_model: 'time_distance' },
  { name: 'Easy Run', category: 'cardio', equipment: 'none', pattern: 'run', primary_muscles: [], progression_model: 'time_distance' },
];

const GOALS: { title: string; goal_type: string; target_value: number | null }[] = [
  { title: 'Run 5 km', goal_type: 'five_k', target_value: 5000 },
  { title: 'First pull-up', goal_type: 'first_pull_up', target_value: null },
  { title: 'Bench press bodyweight', goal_type: 'bench_bodyweight', target_value: null },
  { title: 'Train 3× per week', goal_type: 'sessions_per_week', target_value: 3 },
  { title: '1800s mobility per week', goal_type: 'mobility_per_week', target_value: 1800 },
];

/** Seed the starter exercise library, programme, and goals if not already seeded. Idempotent. */
export async function seedIfEmpty(adapter: DbAdapter): Promise<void> {
  const existing = await adapter.getAllAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'seeded'",
  );
  if (existing.length) return;

  await adapter.transactionAsync(async () => {
    const now = nowIso();
    const ids = new Map<string, string>();

    for (const ex of LIBRARY) {
      const id = newId();
      ids.set(ex.name, id);
      await adapter.runAsync(
        `INSERT INTO exercises (id, name, category, equipment, pattern, primary_muscles, progression_model, units, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'kg', ?, ?)`,
        [id, ex.name, ex.category, ex.equipment, ex.pattern, JSON.stringify(ex.primary_muscles), ex.progression_model, now, now],
      );
    }

    const programmeId = newId();
    await adapter.runAsync(
      'INSERT INTO programmes (id, name, active, created_at, updated_at) VALUES (?, ?, 1, ?, ?)',
      [programmeId, 'Foundations 4-Day', now, now],
    );

    const days: { label: string; day_of_week: number; prescriptions: unknown[][] }[] = [
      {
        label: 'Push',
        day_of_week: 0,
        prescriptions: [
          ['Barbell Bench Press', 5, 8, 40, null, null, { sets: 3, incrementKg: 2.5 }],
          ['Overhead Press', 6, 10, 25, null, null, { sets: 3, incrementKg: 2.5 }],
          ['Push-Up', 10, 10, null, null, null, { sets: 3, testEveryDays: 21 }],
        ],
      },
      {
        label: 'Pull',
        day_of_week: 1,
        prescriptions: [
          ['Barbell Row', 6, 10, 40, null, null, { sets: 3, incrementKg: 2.5 }],
          ['Lat Pulldown', 8, 12, 35, null, null, { sets: 3, incrementKg: 2.5 }],
          ['Assisted Pull-Up', 3, 5, null, 30, null, { sets: 3, assistDecrementKg: 2.5 }],
          ['Face Pull', 15, 20, null, null, null, { sets: 3, incrementKg: 2.5 }],
        ],
      },
      {
        label: 'Legs',
        day_of_week: 3,
        prescriptions: [
          ['Barbell Back Squat', 5, 8, 50, null, null, { sets: 3, incrementKg: 2.5 }],
          ['RDL', 6, 10, 40, null, null, { sets: 3, incrementKg: 2.5 }],
          ['DB Split Squat', 8, 12, 10, null, null, { sets: 3, incrementKg: 2.5 }],
          ['Plank', null, null, null, null, 60, { sets: 3 }],
        ],
      },
      {
        label: 'Conditioning + Mobility',
        day_of_week: 5,
        prescriptions: [
          ['Brisk Walk', null, null, null, null, 1800, {}],
          ['Couch Stretch', null, null, null, null, 60, { sets: 2 }],
          ['90/90 Hip Mobility', null, null, null, null, 60, { sets: 2 }],
        ],
      },
    ];

    for (const day of days) {
      const dayId = newId();
      await adapter.runAsync(
        'INSERT INTO programme_days (id, programme_id, day_of_week, label, position) VALUES (?, ?, ?, ?, ?)',
        [dayId, programmeId, day.day_of_week, day.label, day.day_of_week],
      );
      for (let i = 0; i < day.prescriptions.length; i++) {
        const [name, repMin, repMax, weightKg, assistanceKg, timeSec, config] = day.prescriptions[i] as [
          string, number | null, number | null, number | null, number | null, number | null, Record<string, number>,
        ];
        await adapter.runAsync(
          `INSERT INTO exercise_prescriptions (id, programme_day_id, exercise_id, position, progression_config, rep_min, rep_max, weight_kg, assistance_kg, time_sec)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [newId(), dayId, ids.get(name)!, i, JSON.stringify(config), repMin, repMax, weightKg, assistanceKg, timeSec],
        );
      }
    }

    for (const g of GOALS) {
      await adapter.runAsync(
        'INSERT INTO user_goals (id, title, goal_type, target_value, target_date, achieved, created_at) VALUES (?, ?, ?, ?, NULL, 0, ?)',
        [newId(), g.title, g.goal_type, g.target_value, now],
      );
    }

    await adapter.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', ['seeded', '1']);
  });
}
