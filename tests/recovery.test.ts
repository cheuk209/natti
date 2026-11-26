import { describe, expect, it } from 'vitest';
import { evaluateRecovery } from '@/lib/engines/recovery';

describe('recovery engine', () => {
  it('GREEN when everything is fine', () => {
    const r = evaluateRecovery({ energy: 5, soreness: 1, lastSessionFeltHard: false });
    expect(r.level).toBe('GREEN');
    expect(r.guidance).toContain('Proceed as planned');
  });

  it('RED: energy<=2 and soreness>=4', () => {
    const r = evaluateRecovery({ energy: 2, soreness: 4, lastSessionFeltHard: false });
    expect(r.level).toBe('RED');
    expect(r.guidance).toContain('Reduce intensity or take a rest day');
  });

  it('RED: energy<=2 and last session felt hard', () => {
    const r = evaluateRecovery({ energy: 2, soreness: 1, lastSessionFeltHard: true });
    expect(r.level).toBe('RED');
  });

  it('RED: energy === 1 always', () => {
    const r = evaluateRecovery({ energy: 1, soreness: 1, lastSessionFeltHard: false });
    expect(r.level).toBe('RED');
  });

  it('AMBER: two of the amber flags', () => {
    const r = evaluateRecovery({ energy: 3, soreness: 4, lastSessionFeltHard: false });
    expect(r.level).toBe('AMBER');
    expect(r.guidance).toContain('Consider a lighter session (reduce weight or volume)');
  });

  it('AMBER: lastSessionFeltHard + volume trend up', () => {
    const r = evaluateRecovery({ energy: 4, soreness: 2, lastSessionFeltHard: true, recentVolumeTrend: 'up' });
    expect(r.level).toBe('AMBER');
  });

  it('GREEN with only one amber flag', () => {
    const r = evaluateRecovery({ energy: 3, soreness: 2, lastSessionFeltHard: false, recentVolumeTrend: 'none' });
    expect(r.level).toBe('GREEN');
  });

  it('appends healthcare referral after 3 consecutive low-energy days', () => {
    const r = evaluateRecovery({ energy: 2, soreness: 2, lastSessionFeltHard: false, consecutiveLowEnergy: 3 });
    expect(r.guidance.some((g) => g.includes('healthcare professional'))).toBe(true);
  });

  it('does not add referral below the threshold', () => {
    const r = evaluateRecovery({ energy: 2, soreness: 2, lastSessionFeltHard: false, consecutiveLowEnergy: 2 });
    expect(r.guidance.some((g) => g.includes('healthcare professional'))).toBe(false);
  });
});
