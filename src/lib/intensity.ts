import type { DayModality, RunType } from '@/types';

export type TrainingType =
  | 'main_strength_lift'
  | 'hypertrophy_accessory'
  | 'ballistic'
  | 'easy_run'
  | 'interval';

export interface IntensityRule {
  label: string;
  guidance: string;
  rirMin?: number;
  rirMax?: number;
  defaultRirTarget?: number;
}

export const INTENSITY_RULES: Record<TrainingType, IntensityRule> = {
  main_strength_lift: {
    label: 'Main strength lift',
    guidance: 'No grinding, clean reps, submaximal load',
    rirMin: 2,
    rirMax: 3,
    defaultRirTarget: 2,
  },
  hypertrophy_accessory: {
    label: 'Hypertrophy accessory',
    guidance: '1–3 reps in reserve; chase the stimulus, not failure',
    rirMin: 1,
    rirMax: 3,
    defaultRirTarget: 1,
  },
  ballistic: {
    label: 'Ballistic',
    guidance: 'Stop before speed deteriorates — high quality, low repetitions. Athletic, not exhausted — not a conditioning circuit.',
  },
  easy_run: {
    label: 'Easy run',
    guidance: 'Conversational',
  },
  interval: {
    label: 'Interval',
    guidance: 'Challenging, not all-out',
  },
};

export function trainingTypeForModality(modality: DayModality | null): TrainingType | null {
  switch (modality) {
    case 'strength':
      return 'main_strength_lift';
    case 'ballistic':
      return 'ballistic';
    case 'hypertrophy':
      return 'hypertrophy_accessory';
    case 'conditioning':
    case null:
      return null;
  }
}

export function trainingTypeForRun(runType: RunType): TrainingType {
  return runType === 'interval' ? 'interval' : 'easy_run';
}

export function defaultRirTarget(modality: DayModality | null): number | null {
  const type = trainingTypeForModality(modality);
  if (!type) return null;
  return INTENSITY_RULES[type].defaultRirTarget ?? null;
}
