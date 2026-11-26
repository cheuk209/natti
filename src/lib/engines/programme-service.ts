import type { DateStr } from '@/lib/dates';
import { toDate, weekdayIndex } from '@/lib/dates';
import type {
  Exercise,
  ProgrammeDayWithPrescriptions,
  ProgrammeTree,
  SessionTemplate,
} from '@/types';

/** Map a calendar date to the programme day for that weekday (Mon=0..Sun=6). */
export function resolveDay(
  programme: ProgrammeTree,
  date: DateStr,
): ProgrammeDayWithPrescriptions | null {
  const index = weekdayIndex(toDate(date));
  return programme.days.find((d) => d.day_of_week === index) ?? null;
}

function prescribedSets(p: ProgrammeDayWithPrescriptions['prescriptions'][number]): number {
  const configured = p.progression_config.sets;
  if (configured != null && configured > 0) return configured;
  return p.time_sec != null ? 1 : 3;
}

/** Build full per-exercise history snapshots for a session (Locked decision 2). */
export function buildSessionTemplate(day: ProgrammeDayWithPrescriptions): SessionTemplate[] {
  return day.prescriptions.map((p) => {
    const ex = p.exercise;
    return {
      exercise_id: ex.id,
      exercise_name: ex.name,
      category: ex.category,
      equipment: ex.equipment,
      pattern: ex.pattern,
      primary_muscles: ex.primary_muscles,
      progression_model: ex.progression_model,
      units: ex.units,
      prescribed_sets: prescribedSets(p),
      prescribed_rep_min: p.rep_min,
      prescribed_rep_max: p.rep_max,
      prescribed_weight_kg: p.weight_kg,
      prescribed_assistance_kg: p.assistance_kg,
      prescribed_time_sec: p.time_sec,
      prescribed_progression_config: p.progression_config,
      position: p.position,
      notes: null,
    };
  });
}

function muscleOverlap(a: Exercise, b: Exercise): number {
  const set = new Set(b.primary_muscles);
  return a.primary_muscles.filter((m) => set.has(m)).length;
}

/** Same-pattern substitutes, ranked by equipment match then primary-muscle overlap. */
export function suggestSubstitutes(current: Exercise, all: Exercise[], limit = 3): Exercise[] {
  return all
    .filter((e) => e.id !== current.id && e.pattern === current.pattern)
    .map((e) => ({
      exercise: e,
      equipmentMatch: e.equipment === current.equipment ? 1 : 0,
      overlap: muscleOverlap(current, e),
    }))
    .sort((a, b) => b.equipmentMatch - a.equipmentMatch || b.overlap - a.overlap || a.exercise.name.localeCompare(b.exercise.name))
    .slice(0, limit)
    .map((x) => x.exercise);
}
