import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isoWeekStart, toDate, weekdayIndex } from '@/lib/dates';

describe('dates', () => {
  it('weekdayIndex is Monday=0 .. Sunday=6', () => {
    expect(weekdayIndex(new Date(2024, 0, 1))).toBe(0); // Monday
    expect(weekdayIndex(new Date(2024, 0, 7))).toBe(6); // Sunday
    expect(weekdayIndex(new Date(2024, 0, 3))).toBe(2); // Wednesday
  });

  it('isoWeekStart returns the Monday of the week', () => {
    expect(isoWeekStart('2024-01-01')).toBe('2024-01-01'); // Monday stays
    expect(isoWeekStart('2024-01-03')).toBe('2024-01-01'); // Wednesday -> Monday
    expect(isoWeekStart('2024-01-07')).toBe('2024-01-01'); // Sunday -> Monday
    expect(isoWeekStart('2024-02-01')).toBe('2024-01-29'); // Thursday
  });

  it('addDays and daysBetween roundtrip', () => {
    expect(addDays('2024-01-01', 3)).toBe('2024-01-04');
    expect(addDays('2024-01-01', -1)).toBe('2023-12-31');
    expect(daysBetween('2024-01-01', '2024-01-08')).toBe(7);
  });

  it('toDate parses as local date', () => {
    const d = toDate('2024-03-15');
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(15);
  });
});
