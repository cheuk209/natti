import { describe, expect, it } from 'vitest';
import { suggestSubstitutes } from '@/lib/engines/programme-service';
import type { Exercise } from '@/types';

function exercise(over: Partial<Exercise>): Exercise {
  return {
    id: 'e',
    name: 'Exercise',
    category: 'push',
    equipment: 'barbell',
    pattern: 'horizontal_push',
    primary_muscles: [],
    progression_model: 'double',
    units: 'kg',
    created_at: '2024-01-01T00:00:00',
    updated_at: '2024-01-01T00:00:00',
    ...over,
  };
}

describe('suggestSubstitutes', () => {
  it('excludes the current exercise and other patterns', () => {
    const current = exercise({ id: 'a', name: 'Bench', pattern: 'horizontal_push' });
    const all = [
      current,
      exercise({ id: 'b', name: 'Squat', pattern: 'squat' }),
      exercise({ id: 'c', name: 'DB Press', pattern: 'horizontal_push' }),
    ];
    const subs = suggestSubstitutes(current, all);
    expect(subs.map((s) => s.id)).toEqual(['c']);
  });

  it('ranks by equipment match first, then muscle overlap', () => {
    const current = exercise({
      id: 'a',
      name: 'Bench',
      pattern: 'horizontal_push',
      equipment: 'barbell',
      primary_muscles: ['chest', 'triceps'],
    });
    const all = [
      current,
      exercise({
        id: 'cable',
        name: 'Cable Press',
        pattern: 'horizontal_push',
        equipment: 'cable',
        primary_muscles: ['chest', 'triceps', 'shoulders'],
      }),
      exercise({
        id: 'db',
        name: 'DB Press',
        pattern: 'horizontal_push',
        equipment: 'dumbbell',
        primary_muscles: ['chest', 'triceps'],
      }),
      exercise({
        id: 'bb',
        name: 'Barbell Press',
        pattern: 'horizontal_push',
        equipment: 'barbell',
        primary_muscles: ['chest'],
      }),
      exercise({
        id: 'bb2',
        name: 'Barbell Close-Grip',
        pattern: 'horizontal_push',
        equipment: 'barbell',
        primary_muscles: ['chest', 'triceps', 'shoulders'],
      }),
    ];
    const subs = suggestSubstitutes(current, all);
    // Equipment matches come first, ordered by muscle overlap.
    expect(subs[0].id).toBe('bb2');
    expect(subs[1].id).toBe('bb');
    expect(subs[2].id).toBe('cable');
  });

  it('respects the limit', () => {
    const current = exercise({ id: 'a', name: 'Bench', pattern: 'horizontal_push' });
    const all = [
      current,
      exercise({ id: 'b', name: 'B', pattern: 'horizontal_push' }),
      exercise({ id: 'c', name: 'C', pattern: 'horizontal_push' }),
      exercise({ id: 'd', name: 'D', pattern: 'horizontal_push' }),
      exercise({ id: 'e', name: 'E', pattern: 'horizontal_push' }),
    ];
    const subs = suggestSubstitutes(current, all, 2);
    expect(subs).toHaveLength(2);
  });
});
