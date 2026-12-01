import { addDays, isoWeekStart, type DateStr } from '@/lib/dates';
import type { ExerciseHistoryEntry, GoalStatus, RunSession, UserGoal, WeekPoint } from '@/types';
import { derivePaceSecPerKm, fiveKProgress } from './running-service';

export interface GoalsContext {
  runs: RunSession[];
  exerciseSessions: ExerciseHistoryEntry[];
  bodyweightKg?: number | null;
  weeklyVolumes: WeekPoint[];
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function fmtMinSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const GOAL_GUIDANCE: Record<string, string> = {
  strict_pull_ups: 'Build submaximal volume, then gradually increase repetitions and reduce assistance.',
  bench_kg_reps: 'Two weekly exposures: one strength-oriented and one volume-oriented.',
  five_k_time: 'One aerobic session and one quality session each week.',
};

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

    case 'strict_pull_ups': {
      const target = goal.target_value ?? 10;
      let best = 0;
      for (const e of ctx.exerciseSessions) {
        if (e.session.pattern !== 'vertical_pull') continue;
        if (e.session.equipment !== 'bodyweight' && e.session.equipment !== 'assisted') continue;
        for (const s of e.sets) {
          if (s.assistance_kg != null && s.assistance_kg > 0) continue;
          if (s.reps != null) best = Math.max(best, s.reps);
        }
      }
      const achieved = best >= target;
      return {
        progress: clamp01(best / target),
        achieved,
        detail: achieved ? `${best} strict pull-ups` : `Best ${best} of ${target} strict pull-ups`,
      };
    }

    case 'bench_kg_reps': {
      const target = goal.target_value ?? 85;
      let best = 0;
      for (const e of ctx.exerciseSessions) {
        if (e.session.pattern !== 'horizontal_push' || e.session.equipment !== 'barbell') continue;
        const name = e.session.exercise_name.toLowerCase();
        if (!name.includes('bench')) continue;
        // Flat barbell bench only: incline/decline/close-grip variants are different lifts.
        if (name.includes('incline') || name.includes('decline') || name.includes('close')) continue;
        for (const s of e.sets) {
          if (s.weight_kg != null && s.reps != null && s.reps >= 2) best = Math.max(best, s.weight_kg);
        }
      }
      const achieved = best >= target;
      return {
        progress: clamp01(best / target),
        achieved,
        detail: achieved ? `Bench ${best}kg` : `Best bench ${best}kg of ${target}kg`,
      };
    }

    case 'five_k_time': {
      const target = goal.target_value ?? 1680;
      const targetPace = target / 5;
      let bestPace: number | null = null;
      let bestFiveKDuration: number | null = null;
      for (const r of ctx.runs) {
        // Only full-distance attempts count: a fast 1 km says nothing about a 5 km time.
        if (r.distance_m == null || r.distance_m < 5000) continue;
        if (bestFiveKDuration == null || r.duration_sec < bestFiveKDuration) bestFiveKDuration = r.duration_sec;
        if (r.duration_sec <= target) {
          return {
            progress: 1,
            achieved: true,
            detail: `5 km in ${fmtMinSec(bestFiveKDuration ?? r.duration_sec)}`,
          };
        }
        const pace = derivePaceSecPerKm(r);
        if (pace != null && (bestPace == null || pace < bestPace)) bestPace = pace;
      }
      if (bestPace == null) {
        return { progress: 0, achieved: false, detail: 'No 5 km runs yet' };
      }
      return {
        // Cap below 1: the bar must never read as complete before the time is actually achieved.
        progress: Math.min(clamp01(targetPace / bestPace), 0.99),
        achieved: false,
        detail: `Best 5 km pace ${fmtMinSec(bestPace)}/km (target ${fmtMinSec(targetPace)}/km)`,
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
