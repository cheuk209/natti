import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';

export async function getBodyweight(adapter: DbAdapter, date: string): Promise<number | null> {
  const rows = await adapter.getAllAsync<{ value: number }>(
    'SELECT value FROM body_metrics WHERE date = ? AND metric = ?',
    [date, 'bodyweight'],
  );
  return rows.length ? Number(rows[0].value) : null;
}

export async function upsertBodyweight(adapter: DbAdapter, date: string, value: number): Promise<void> {
  const existing = await adapter.getAllAsync<{ id: string }>(
    'SELECT id FROM body_metrics WHERE date = ? AND metric = ?',
    [date, 'bodyweight'],
  );
  if (existing.length) {
    await adapter.runAsync('UPDATE body_metrics SET value = ?, created_at = ? WHERE id = ?', [
      value,
      nowIso(),
      existing[0].id,
    ]);
  } else {
    await adapter.runAsync(
      'INSERT INTO body_metrics (id, date, metric, value, created_at) VALUES (?, ?, ?, ?, ?)',
      [newId(), date, 'bodyweight', value, nowIso()],
    );
  }
}
