import { describe, expect, it } from 'vitest';
import { goalStatus } from '@/lib/engines/goals';
import type { UserGoal, WeekPoint } from '@/types';
import { makeHistory, makeRun, makeSet } from './helpers';

function goal(goal_type: string, target_value: number | null = null): UserGoal {
  return {
    id: 'g',
    title: 'Goal',
    goal_type,
    target_value,
    target_date: null,
    achieved: 0,
    created_at: '2024-01-01T00:00:00',
  };
}

const week = (weekStart: string, sessions: number, tonnageKg = 0): WeekPoint => ({
  weekStart,
  tonnageKg,
  totalReps: 0,
  timedSec: 0,
  sessions,
});

describe('goals engine', () => {
  it('five_k is achieved at distance >= 5000m', () => {
    const s = goalStatus(goal('five_k', 5000), {
      runs: [makeRun({ distance_m: 5000 })],
      exerciseSessions: [],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(true);
    expect(s.progress).toBe(1);
  });

  it('first_pull_up is achieved with an unassisted rep', () => {
    const entry = makeHistory('2024-01-08', [makeSet({ assistance_kg: 0, reps: 1 })], {
      pattern: 'vertical_pull',
      equipment: 'assisted',
    });
    const s = goalStatus(goal('first_pull_up'), { runs: [], exerciseSessions: [entry], weeklyVolumes: [] });
    expect(s.achieved).toBe(true);
  });

  it('first_pull_up progress tracks assistance reduction', () => {
    const first = makeHistory('2024-01-08', [makeSet({ assistance_kg: 30, reps: 5 })], {
      pattern: 'vertical_pull',
      equipment: 'assisted',
    });
    const latest = makeHistory('2024-01-29', [makeSet({ assistance_kg: 10, reps: 5 })], {
      pattern: 'vertical_pull',
      equipment: 'assisted',
    });
    const s = goalStatus(goal('first_pull_up'), { runs: [], exerciseSessions: [latest, first], weeklyVolumes: [] });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeCloseTo(1 - 10 / 30, 5);
  });

  it('bench_bodyweight compares best barbell horizontal push to bodyweight', () => {
    const entry = makeHistory('2024-01-08', [makeSet({ weight_kg: 60, reps: 5 })], {
      pattern: 'horizontal_push',
      equipment: 'barbell',
    });
    const s = goalStatus(goal('bench_bodyweight'), {
      runs: [],
      exerciseSessions: [entry],
      weeklyVolumes: [],
      bodyweightKg: 80,
    });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeCloseTo(0.75, 5);
  });

  it('sessions_per_week needs 4 consecutive full weeks at target', () => {
    const weeks = [
      week('2024-01-01', 3),
      week('2024-01-08', 3),
      week('2024-01-15', 4),
      week('2024-01-22', 3),
    ];
    const s = goalStatus(goal('sessions_per_week', 3), { runs: [], exerciseSessions: [], weeklyVolumes: weeks });
    expect(s.achieved).toBe(true);
  });

  it('mobility_per_week uses timed seconds for mobility sessions', () => {
    const mk = (date: string) =>
      makeHistory(date, [makeSet({ duration_sec: 1800 })], { category: 'mobility' });
    const s = goalStatus(goal('mobility_per_week', 1800), {
      runs: [],
      exerciseSessions: [mk('2024-01-01'), mk('2024-01-08'), mk('2024-01-15'), mk('2024-01-22')],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(true);
    expect(s.progress).toBe(1);
  });

  it('strict_pull_ups is achieved at target unbroken reps', () => {
    const entry = makeHistory('2024-01-08', [makeSet({ reps: 10, assistance_kg: null })], {
      pattern: 'vertical_pull',
      equipment: 'bodyweight',
    });
    const s = goalStatus(goal('strict_pull_ups', 10), { runs: [], exerciseSessions: [entry], weeklyVolumes: [] });
    expect(s.achieved).toBe(true);
    expect(s.progress).toBe(1);
  });

  it('strict_pull_ups tracks best unassisted unbroken set', () => {
    const strict = makeHistory('2024-01-08', [makeSet({ reps: 6, assistance_kg: null })], {
      pattern: 'vertical_pull',
      equipment: 'bodyweight',
    });
    const assistedZero = makeHistory('2024-01-15', [makeSet({ reps: 4, assistance_kg: 0 })], {
      pattern: 'vertical_pull',
      equipment: 'assisted',
    });
    const s = goalStatus(goal('strict_pull_ups', 10), {
      runs: [],
      exerciseSessions: [strict, assistedZero],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeCloseTo(0.6, 5);
  });

  it('bench_kg_reps tracks best weight on bench sets with at least 2 reps', () => {
    const entry = makeHistory(
      '2024-01-08',
      [makeSet({ weight_kg: 80, reps: 3 }), makeSet({ weight_kg: 90, reps: 1 })],
      { pattern: 'horizontal_push', equipment: 'barbell', exercise_name: 'Barbell Bench Press' },
    );
    const s = goalStatus(goal('bench_kg_reps', 85), { runs: [], exerciseSessions: [entry], weeklyVolumes: [] });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeCloseTo(80 / 85, 5);
  });

  it('bench_kg_reps is achieved at target weight', () => {
    const entry = makeHistory('2024-01-08', [makeSet({ weight_kg: 85, reps: 2 })], {
      pattern: 'horizontal_push',
      equipment: 'barbell',
      exercise_name: 'Barbell Bench Press',
    });
    const s = goalStatus(goal('bench_kg_reps', 85), { runs: [], exerciseSessions: [entry], weeklyVolumes: [] });
    expect(s.achieved).toBe(true);
  });

  it('five_k_time is achieved when a 5k+ run finishes within target', () => {
    const s = goalStatus(goal('five_k_time', 1680), {
      runs: [makeRun({ distance_m: 5000, duration_sec: 1500 })],
      exerciseSessions: [],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(true);
    expect(s.progress).toBe(1);
  });

  it('five_k_time progress is pace-based before achievement', () => {
    const s = goalStatus(goal('five_k_time', 1680), {
      runs: [makeRun({ distance_m: 5000, duration_sec: 2100 })],
      exerciseSessions: [],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(false);
    // 2100s / 5km = 420s/km; target 1680s / 5km = 336s/km => 0.8
    expect(s.progress).toBeCloseTo(0.8, 5);
  });

  it('five_k_time ignores short fast runs until a full 5 km is attempted', () => {
    const s = goalStatus(goal('five_k_time', 1680), {
      runs: [makeRun({ distance_m: 1000, duration_sec: 300 })],
      exerciseSessions: [],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBe(0);
  });

  it('five_k_time progress never reads complete before the time is achieved', () => {
    const s = goalStatus(goal('five_k_time', 1680), {
      runs: [makeRun({ distance_m: 10000, duration_sec: 3312 })],
      exerciseSessions: [],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeLessThan(1);
  });

  it('bench_kg_reps ignores bench variants (incline/close-grip)', () => {
    const flat = makeHistory('2024-01-08', [makeSet({ weight_kg: 80, reps: 3 })], {
      pattern: 'horizontal_push',
      equipment: 'barbell',
      exercise_name: 'Barbell Bench Press',
    });
    const incline = makeHistory('2024-01-09', [makeSet({ weight_kg: 95, reps: 3 })], {
      pattern: 'horizontal_push',
      equipment: 'barbell',
      exercise_name: 'Incline Bench Press',
    });
    const s = goalStatus(goal('bench_kg_reps', 85), {
      runs: [],
      exerciseSessions: [flat, incline],
      weeklyVolumes: [],
    });
    expect(s.achieved).toBe(false);
    expect(s.progress).toBeCloseTo(80 / 85, 5);
  });
});
