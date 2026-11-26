import { addDays, isoWeekStart, type DateStr } from '@/lib/dates';
import type { ExerciseHistoryEntry, GoalStatus, RunSession, UserGoal, WeekPoint } from '@/types';
import { fiveKProgress } from './running-service';

export interface GoalsContext {
  runs: RunSession[];
  exerciseSessions: ExerciseHistoryEntry[];
  bodyweightKg?: number | null;
  weeklyVolumes: WeekPoint[];
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function bestStreak(weeks: { weekStart: DateStr; value: number }[], target: number): number {
  const sorted = [...weeks].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  let best = 0;
  let current = 0;
  let prev: DateStr | null = null;
  for (const w of sorted) {
    if (prev && addDays(prev, 7) === w.weekStart) {
      // consecutive calendar week
    } else {
      current = 0;
    }
    if (w.value >= target) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
    prev = w.weekStart;
  }
  return best;
}

export function goalStatus(goal: UserGoal, ctx: GoalsContext): GoalStatus {
  switch (goal.goal_type) {
    case 'five_k': {
      const p = fiveKProgress(ctx.runs);
      return {
        progress: p.progress,
        achieved: p.achieved,
        detail: p.achieved ? '5 km run completed' : `Best run ${(p.bestDistanceM / 1000).toFixed(2)} km`,
      };
    }

    case 'first_pull_up': {
      const assisted = ctx.exerciseSessions
        .filter((e) => e.session.pattern === 'vertical_pull' && e.session.equipment === 'assisted')
        .sort((a, b) => a.date.localeCompare(b.date));

      if (!assisted.length) {
        return { progress: 0, achieved: false, detail: 'No assisted pull-up sessions yet' };
      }

      const achieved = assisted.some((e) =>
        e.sets.some((s) => (s.assistance_kg == null || s.assistance_kg === 0) && s.reps != null && s.reps >= 1),
      );
      if (achieved) {
        return { progress: 1, achieved: true, detail: 'Unassisted pull-up achieved' };
      }

      const assistOf = (e: ExerciseHistoryEntry) =>
        e.sets[0]?.assistance_kg ?? e.session.prescribed_assistance_kg ?? null;
      const firstAssist = assistOf(assisted[0]);
      const lowestAssist = Math.min(...assisted.map((e) => assistOf(e) ?? Infinity));
      if (firstAssist == null || firstAssist <= 0 || lowestAssist === Infinity) {
        return { progress: 0, achieved: false, detail: 'Track assisted pull-ups to see progress' };
      }
      const progress = clamp01(1 - lowestAssist / firstAssist);
      return {
        progress,
        achieved: false,
        detail: `Assistance ${lowestAssist}kg (from ${firstAssist}kg)`,
      };
    }

    case 'bench_bodyweight': {
      const bw = ctx.bodyweightKg;
      if (bw == null || bw <= 0) {
        return { progress: 0, achieved: false, detail: 'Set bodyweight in Settings' };
      }
      let best = 0;
      for (const e of ctx.exerciseSessions) {
        if (e.session.pattern !== 'horizontal_push' || e.session.equipment !== 'barbell') continue;
        for (const s of e.sets) {
          if (s.weight_kg != null) best = Math.max(best, s.weight_kg);
        }
      }
      const achieved = best >= bw;
      return {
        progress: clamp01(best / bw),
        achieved,
        detail: achieved ? `Bench ${best}kg at ${bw}kg bodyweight` : `Best bench ${best}kg of ${bw}kg`,
      };
    }

    case 'sessions_per_week': {
      const target = goal.target_value ?? 3;
      const weeks = ctx.weeklyVolumes.map((w) => ({ weekStart: w.weekStart, value: w.sessions }));
      const streak = bestStreak(weeks, target);
      return {
        progress: clamp01(streak / 4),
        achieved: streak >= 4,
        detail: `${streak}/4 weeks at ${target}+ sessions`,
      };
    }

    case 'mobility_per_week': {
      const target = goal.target_value ?? 1800;
      const byWeek = new Map<string, number>();
      for (const e of ctx.exerciseSessions) {
        if (e.session.category !== 'mobility') continue;
        const week = isoWeekStart(e.date);
        const secs = e.sets.reduce((a, s) => a + (s.duration_sec ?? 0), 0);
        byWeek.set(week, (byWeek.get(week) ?? 0) + secs);
      }
      const weeks = [...byWeek.entries()].map(([weekStart, value]) => ({ weekStart, value }));
      const streak = bestStreak(weeks, target);
      return {
        progress: clamp01(streak / 4),
        achieved: streak >= 4,
        detail: `${streak}/4 weeks at ${target}s mobility`,
      };
    }

    default:
      return { progress: 0, achieved: false, detail: 'Unknown goal type' };
  }
}
