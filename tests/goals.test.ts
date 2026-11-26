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
});
