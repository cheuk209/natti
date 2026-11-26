import type {
  ExerciseHistoryEntry,
  ProgressionPrescription,
  ProgressionRecommendation,
} from '@/types';
import { addDays, daysBetween, todayLocal } from '@/lib/dates';

const DEFAULTS = {
  incrementKg: 2.5,
  assistDecrementKg: 2.5,
  rirTarget: 1,
  testEveryDays: 21,
  restSec: 90,
};

interface ResolvedConfig {
  incrementKg: number;
  assistDecrementKg: number;
  rirTarget: number;
  testEveryDays: number;
  restSec: number;
}

function config(p: ProgressionPrescription): ResolvedConfig {
  return {
    incrementKg: p.progression_config.incrementKg ?? DEFAULTS.incrementKg,
    assistDecrementKg: p.progression_config.assistDecrementKg ?? DEFAULTS.assistDecrementKg,
    rirTarget: p.progression_config.rirTarget ?? DEFAULTS.rirTarget,
    testEveryDays: p.progression_config.testEveryDays ?? DEFAULTS.testEveryDays,
    restSec: p.progression_config.restSec ?? DEFAULTS.restSec,
  };
}

function mirror(p: ProgressionPrescription): ProgressionRecommendation['next'] {
  const next: ProgressionRecommendation['next'] = {};
  if (p.weight_kg != null) next.weightKg = p.weight_kg;
  if (p.assistance_kg != null) next.assistanceKg = p.assistance_kg;
  if (p.rep_min != null) next.repMin = p.rep_min;
  if (p.rep_max != null) next.repMax = p.rep_max;
  if (p.time_sec != null) next.timeSec = p.time_sec;
  return next;
}

function lastSessionSummary(p: ProgressionPrescription, history: ExerciseHistoryEntry[]): string {
  if (!history.length) return 'No history yet';
  const last = history[0];
  const sets = last.sets;
  if (!sets.length) return 'Last session: no sets logged';
  const timed = sets.every((s) => s.duration_sec != null);
  if (timed) {
    const total = sets.reduce((a, s) => a + (s.duration_sec ?? 0), 0);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `Last session: ${sets.length} set(s), ${mins}m${secs.toString().padStart(2, '0')}s total`;
  }
  const reps = sets.map((s) => s.reps ?? '—').join(', ');
  const weight = sets[0]?.weight_kg;
  const assist = sets[0]?.assistance_kg;
  if (assist != null && weight == null) {
    return `Last session: ${sets.length}×${reps} @ ${assist}kg assist`;
  }
  if (weight != null) {
    return `Last session: ${sets.length}×${reps} @ ${weight}kg`;
  }
  return `Last session: ${sets.length}×${reps}`;
}

/**
 * Evaluate progression for one prescription against its history (most recent
 * first). Pure; mirrors Locked decision 7.
 */
export function evaluateProgression(
  prescription: ProgressionPrescription,
  history: ExerciseHistoryEntry[],
): ProgressionRecommendation {
  const cfg = config(prescription);
  const model = prescription.progression_model;

  if (model === 'test_max') {
    const lastTest = history
      .map((h) => ({ date: h.date, sets: h.sets }))
      .filter((h) => h.sets.some((s) => s.is_max_rep_test === 1))
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (lastTest) {
      const daysSince = daysBetween(lastTest.date, todayLocal());
      if (daysSince < cfg.testEveryDays) {
        const due = addDays(lastTest.date, cfg.testEveryDays);
        return {
          action: 'hold',
          next: mirror(prescription),
          rationale: `Max-rep test suppressed until ${due}; track assisted/working sets instead`,
        };
      }
    }
    return {
      action: 'advance',
      next: mirror(prescription),
      rationale: 'Max-rep test due — go for a new max',
    };
  }

  if (model === 'fixed' || model === 'manual') {
    return {
      action: 'hold',
      next: mirror(prescription),
      rationale: lastSessionSummary(prescription, history),
    };
  }

  if (model === 'time_distance') {
    const last = history[0];
    if (last && last.sets.some((s) => s.duration_sec != null)) {
      const duration = last.sets.reduce((a, s) => a + (s.duration_sec ?? 0), 0);
      return {
        action: 'hold',
        next: mirror(prescription),
        rationale: `Last duration ${duration}s (${(duration / 60).toFixed(1)} min)`,
      };
    }
    return { action: 'hold', next: mirror(prescription), rationale: lastSessionSummary(prescription, history) };
  }

  // rep-based progression models: double, weight, assisted
  if (!history.length) {
    return { action: 'hold', next: mirror(prescription), rationale: 'no history yet' };
  }

  const last = history[0];
  const sets = last.sets;
  const prescribedSets = prescription.prescribed_sets ?? 0;
  const checkSets = sets.slice(0, prescribedSets);

  if (prescribedSets === 0 || checkSets.length < prescribedSets) {
    return {
      action: 'hold',
      next: mirror(prescription),
      rationale: `${checkSets.length}/${prescribedSets} prescribed sets logged`,
    };
  }

  const repMax = prescription.rep_max;
  if (repMax == null) {
    return { action: 'hold', next: mirror(prescription), rationale: 'No rep target configured' };
  }

  if (model === 'assisted') {
    const allMet = checkSets.every((s) => s.reps != null && s.reps >= repMax && s.rir != null && s.rir >= 2);
    if (!allMet) {
      return {
        action: 'hold',
        next: mirror(prescription),
        rationale: 'Need all sets at top reps with RIR ≥ 2 to reduce assistance',
      };
    }
    const current = prescription.assistance_kg ?? 0;
    if (current <= 0) {
      return {
        action: 'hold',
        next: { ...mirror(prescription), assistanceKg: 0 },
        rationale: 'Assistance at 0 — consider trying unassisted next session',
      };
    }
    const nextAssist = Math.max(0, current - cfg.assistDecrementKg);
    if (nextAssist <= 0) {
      return {
        action: 'hold',
        next: { ...mirror(prescription), assistanceKg: 0 },
        rationale: 'Assistance at 0 — consider trying unassisted next session',
      };
    }
    return {
      action: 'advance',
      next: { ...mirror(prescription), assistanceKg: nextAssist },
      rationale: `Reduce assistance by ${cfg.assistDecrementKg}kg`,
    };
  }

  // double and weight
  const allMet = checkSets.every(
    (s) => s.reps != null && s.reps >= repMax && s.rir != null && s.rir >= cfg.rirTarget,
  );
  if (!allMet) {
    return {
      action: 'hold',
      next: mirror(prescription),
      rationale: 'Not all sets reached top reps, or RIR was missing/too low',
    };
  }
  const weight = prescription.weight_kg;
  if (weight == null) {
    return { action: 'hold', next: mirror(prescription), rationale: 'No working weight configured' };
  }
  const nextWeight = weight + cfg.incrementKg;
  const next: ProgressionRecommendation['next'] = { weightKg: nextWeight };
  if (prescription.rep_min != null) next.repMin = prescription.rep_min;
  if (prescription.rep_max != null) next.repMax = prescription.rep_max;
  return {
    action: 'advance',
    next,
    rationale: `All sets at top reps with RIR ≥ ${cfg.rirTarget} — add ${cfg.incrementKg}kg`,
  };
}
