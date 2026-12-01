import { describe, expect, it } from 'vitest';
import { defaultRirTarget, INTENSITY_RULES, trainingTypeForModality, trainingTypeForRun } from '@/lib/intensity';

describe('intensity engine', () => {
  it('maps modality to training type', () => {
    expect(trainingTypeForModality('strength')).toBe('main_strength_lift');
    expect(trainingTypeForModality('ballistic')).toBe('ballistic');
    expect(trainingTypeForModality('hypertrophy')).toBe('hypertrophy_accessory');
    expect(trainingTypeForModality('conditioning')).toBeNull();
  });

  it('maps null modality to null', () => {
    expect(trainingTypeForModality(null)).toBeNull();
  });

  it('maps run type to training type', () => {
    expect(trainingTypeForRun('easy')).toBe('easy_run');
    expect(trainingTypeForRun('interval')).toBe('interval');
  });

  it('returns default RIR targets', () => {
    expect(defaultRirTarget('strength')).toBe(2);
    expect(defaultRirTarget('hypertrophy')).toBe(1);
    expect(defaultRirTarget('ballistic')).toBeNull();
    expect(defaultRirTarget('conditioning')).toBeNull();
    expect(defaultRirTarget(null)).toBeNull();
  });

  it('exposes the intensity guidance registry', () => {
    expect(INTENSITY_RULES.main_strength_lift.guidance).toBe('No grinding, clean reps, submaximal load');
    expect(INTENSITY_RULES.ballistic.guidance).toContain('not a conditioning circuit');
    expect(INTENSITY_RULES.easy_run.guidance).toBe('Conversational');
  });
});
