import { describe, expect, it } from 'vitest';
import { addDays, todayLocal } from '@/lib/dates';
import { evaluateProgression } from '@/lib/engines/progression';
import { makeHistory, makePrescription, makeSet } from './helpers';

describe('progression engine', () => {
  it('holds with "no history yet" when history is empty', () => {
    const rec = evaluateProgression(makePrescription(), []);
    expect(rec.action).toBe('hold');
    expect(rec.rationale).toBe('no history yet');
  });

  it('double: advances when all sets hit top reps with RIR >= 1', () => {
    const sets = [makeSet({ set_number: 1, reps: 8, weight_kg: 40, rir: 1 }), makeSet({ set_number: 2, reps: 8, weight_kg: 40, rir: 1 }), makeSet({ set_number: 3, reps: 8, weight_kg: 40, rir: 1 })];
    const rec = evaluateProgression(makePrescription(), [makeHistory('2024-01-08', sets)]);
    expect(rec.action).toBe('advance');
    expect(rec.next.weightKg).toBe(42.5);
    expect(rec.next.repMin).toBe(5);
    expect(rec.next.repMax).toBe(8);
  });

  it('missing RIR blocks advance (unknown never satisfies threshold)', () => {
    const sets = [makeSet({ reps: 8, weight_kg: 40, rir: null }), makeSet({ reps: 8, weight_kg: 40, rir: null }), makeSet({ reps: 8, weight_kg: 40, rir: null })];
    const rec = evaluateProgression(makePrescription(), [makeHistory('2024-01-08', sets)]);
    expect(rec.action).toBe('hold');
  });

  it('RIR below target blocks advance', () => {
    const sets = [makeSet({ reps: 8, weight_kg: 40, rir: 0 }), makeSet({ reps: 8, weight_kg: 40, rir: 0 }), makeSet({ reps: 8, weight_kg: 40, rir: 0 })];
    const rec = evaluateProgression(makePrescription(), [makeHistory('2024-01-08', sets)]);
    expect(rec.action).toBe('hold');
  });

  it('assisted: advances with RIR >= 2 and decrements assistance', () => {
    const p = makePrescription({ progression_model: 'assisted', rep_min: 3, rep_max: 5, assistance_kg: 30, weight_kg: null, progression_config: { assistDecrementKg: 2.5 } });
    const sets = [makeSet({ reps: 5, assistance_kg: 30, rir: 2 }), makeSet({ reps: 5, assistance_kg: 30, rir: 2 }), makeSet({ reps: 5, assistance_kg: 30, rir: 2 })];
    const rec = evaluateProgression(p, [makeHistory('2024-01-08', sets, { prescribed_sets: 3 })]);
    expect(rec.action).toBe('advance');
    expect(rec.next.assistanceKg).toBe(27.5);
  });

  it('assisted: floors at 0 with a hold and unassisted suggestion', () => {
    const p = makePrescription({ progression_model: 'assisted', rep_min: 3, rep_max: 5, assistance_kg: 2.5, weight_kg: null, progression_config: { assistDecrementKg: 2.5 } });
    const sets = [makeSet({ reps: 5, assistance_kg: 2.5, rir: 2 }), makeSet({ reps: 5, assistance_kg: 2.5, rir: 2 }), makeSet({ reps: 5, assistance_kg: 2.5, rir: 2 })];
    const rec = evaluateProgression(p, [makeHistory('2024-01-08', sets, { prescribed_sets: 3 })]);
    expect(rec.action).toBe('hold');
    expect(rec.next.assistanceKg).toBe(0);
    expect(rec.rationale).toContain('Assistance at 0');
  });

  it('test_max: suppressed inside the testEveryDays window', () => {
    const testDate = addDays(todayLocal(), -10);
    const p = makePrescription({ progression_model: 'test_max', rep_min: null, rep_max: null, weight_kg: null, progression_config: { testEveryDays: 21 } });
    const sets = [makeSet({ reps: 12, is_max_rep_test: 1 })];
    const rec = evaluateProgression(p, [makeHistory(testDate, sets, { progression_model: 'test_max' })]);
    expect(rec.action).toBe('hold');
    expect(rec.rationale).toContain('suppressed until');
  });

  it('test_max: allowed once the window has passed', () => {
    const testDate = addDays(todayLocal(), -30);
    const p = makePrescription({ progression_model: 'test_max', rep_min: null, rep_max: null, weight_kg: null, progression_config: { testEveryDays: 21 } });
    const sets = [makeSet({ reps: 12, is_max_rep_test: 1 })];
    const rec = evaluateProgression(p, [makeHistory(testDate, sets, { progression_model: 'test_max' })]);
    expect(rec.action).toBe('advance');
    expect(rec.rationale).toContain('Max-rep test due');
  });

  it('weight model: advance keeps the rep range unchanged', () => {
    const p = makePrescription({ progression_model: 'weight', rep_min: 8, rep_max: 12, weight_kg: 35, progression_config: { incrementKg: 2.5 } });
    const sets = [makeSet({ reps: 12, weight_kg: 35, rir: 1 }), makeSet({ reps: 12, weight_kg: 35, rir: 1 }), makeSet({ reps: 12, weight_kg: 35, rir: 1 })];
    const rec = evaluateProgression(p, [makeHistory('2024-01-08', sets)]);
    expect(rec.action).toBe('advance');
    expect(rec.next.weightKg).toBe(37.5);
    expect(rec.next.repMin).toBe(8);
    expect(rec.next.repMax).toBe(12);
  });

  it('fixed model: holds and mirrors with a summary', () => {
    const p = makePrescription({ progression_model: 'fixed', rep_min: null, rep_max: null, weight_kg: null, time_sec: 60 });
    const rec = evaluateProgression(p, [makeHistory('2024-01-08', [makeSet({ duration_sec: 60 })], { progression_model: 'fixed', prescribed_time_sec: 60 })]);
    expect(rec.action).toBe('hold');
    expect(rec.next.timeSec).toBe(60);
    expect(rec.rationale).toContain('Last session');
  });
});
