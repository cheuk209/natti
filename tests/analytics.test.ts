import { describe, expect, it } from 'vitest';
import { volumeTrend, weeklyVolumes } from '@/lib/engines/analytics';
import type { WeekPoint } from '@/types';

describe('weeklyVolumes', () => {
  it('excludes the current week and a partial earliest week', () => {
    const sessions = [
      { date: '2024-01-03', sets: [{ reps: 10, weight_kg: 40, duration_sec: null }] }, // week 01-01, partial
      { date: '2024-01-08', sets: [{ reps: 10, weight_kg: 40, duration_sec: null }] }, // week 01-08, full
      { date: '2024-01-12', sets: [{ reps: 5, weight_kg: 50, duration_sec: null }] }, // week 01-08
      { date: '2024-01-15', sets: [{ reps: 8, weight_kg: 40, duration_sec: null }] }, // week 01-15, full
      { date: '2024-01-22', sets: [{ reps: 8, weight_kg: 40, duration_sec: null }] }, // current week
    ];
    const weeks = weeklyVolumes(sessions, '2024-01-22');
    expect(weeks.map((w) => w.weekStart)).toEqual(['2024-01-08', '2024-01-15']);
    expect(weeks[0].tonnageKg).toBe(650);
    expect(weeks[0].totalReps).toBe(15);
    expect(weeks[0].sessions).toBe(2);
  });

  it('sums timed seconds separately and excludes them from tonnage', () => {
    const sessions = [
      {
        date: '2024-01-08',
        sets: [
          { reps: 10, weight_kg: 40, duration_sec: null },
          { reps: null, weight_kg: null, duration_sec: 60 },
        ],
      },
    ];
    const weeks = weeklyVolumes(sessions, '2024-01-22');
    expect(weeks[0].tonnageKg).toBe(400);
    expect(weeks[0].timedSec).toBe(60);
  });
});

describe('volumeTrend', () => {
  const wk = (tonnageKg: number, weekStart = '2024-01-01'): WeekPoint => ({
    weekStart,
    tonnageKg,
    totalReps: 0,
    timedSec: 0,
    sessions: 1,
  });

  it('is none with fewer than two weeks', () => {
    expect(volumeTrend([])).toBe('none');
    expect(volumeTrend([wk(100)])).toBe('none');
  });

  it('is up at +10% tonnage', () => {
    expect(volumeTrend([wk(100, '2024-01-01'), wk(110, '2024-01-08')])).toBe('up');
  });

  it('is flat inside the band', () => {
    expect(volumeTrend([wk(100, '2024-01-01'), wk(109, '2024-01-08')])).toBe('flat');
    expect(volumeTrend([wk(100, '2024-01-01'), wk(91, '2024-01-08')])).toBe('flat');
  });

  it('is down at -10% tonnage', () => {
    expect(volumeTrend([wk(100, '2024-01-01'), wk(89, '2024-01-08')])).toBe('down');
  });
});
