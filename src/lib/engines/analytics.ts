import type { DateStr } from '@/lib/dates';
import { isoWeekStart } from '@/lib/dates';
import type { VolumeTrend, WeekPoint } from '@/types';

export interface VolumeSetInput {
  reps: number | null;
  weight_kg: number | null;
  duration_sec: number | null;
}

export interface VolumeSessionInput {
  date: DateStr;
  sets: VolumeSetInput[];
}

/**
 * Weekly volume over COMPLETED full ISO weeks only. The current week is
 * excluded; the earliest data week is excluded iff its first session falls
 * after that week's Monday (partial week).
 */
export function weeklyVolumes(sessions: VolumeSessionInput[], today: DateStr): WeekPoint[] {
  if (!sessions.length) return [];

  const byWeek = new Map<string, VolumeSessionInput[]>();
  for (const s of sessions) {
    const week = isoWeekStart(s.date);
    const list = byWeek.get(week) ?? [];
    list.push(s);
    byWeek.set(week, list);
  }

  const currentWeek = isoWeekStart(today);
  const weeks = [...byWeek.keys()].sort();

  const points: WeekPoint[] = weeks
    .filter((w) => w !== currentWeek)
    .map((week) => {
      const list = byWeek.get(week)!;
      let tonnageKg = 0;
      let totalReps = 0;
      let timedSec = 0;
      for (const s of list) {
        for (const set of s.sets) {
          if (set.reps != null && set.weight_kg != null) {
            tonnageKg += set.reps * set.weight_kg;
            totalReps += set.reps;
          } else if (set.reps != null) {
            totalReps += set.reps;
          }
          if (set.duration_sec != null) timedSec += set.duration_sec;
        }
      }
      return { weekStart: week, tonnageKg, totalReps, timedSec, sessions: list.length };
    });

  if (!points.length) return [];

  // Exclude the earliest week if it is partial (first session after Monday).
  const firstDate = sessions.map((s) => s.date).sort()[0];
  const firstWeek = isoWeekStart(firstDate);
  if (firstDate > firstWeek && points[0].weekStart === firstWeek) {
    points.shift();
  }

  return points;
}

/** ±10% tonnage movement between the last two full weeks. */
export function volumeTrend(weeks: WeekPoint[]): VolumeTrend {
  if (weeks.length < 2) return 'none';
  const prev = weeks[weeks.length - 2].tonnageKg;
  const last = weeks[weeks.length - 1].tonnageKg;
  if (prev <= 0) return 'none';
  const ratio = last / prev;
  if (ratio >= 1.1) return 'up';
  if (ratio <= 0.9) return 'down';
  return 'flat';
}
