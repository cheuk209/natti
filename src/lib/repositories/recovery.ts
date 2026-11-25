import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { RecoveryCheckin, RecoveryInput } from '@/types';

interface CheckinRow {
  id: string;
  date: string;
  energy: number;
  soreness: number;
  sleep_hours: number | null;
  last_session_felt_hard: number;
  created_at: string;
}

const COLS = 'id, date, energy, soreness, sleep_hours, last_session_felt_hard, created_at';

function mapRow(r: CheckinRow): RecoveryCheckin {
  return {
    id: r.id,
    date: r.date,
    energy: r.energy,
    soreness: r.soreness,
    sleep_hours: r.sleep_hours,
    last_session_felt_hard: r.last_session_felt_hard,
    created_at: r.created_at,
  };
}

export async function getCheckin(adapter: DbAdapter, date: string): Promise<RecoveryCheckin | null> {
  const rows = await adapter.getAllAsync<CheckinRow>(`SELECT ${COLS} FROM recovery_checkins WHERE date = ?`, [date]);
  return rows.length ? mapRow(rows[0]) : null;
}

export async function listCheckins(adapter: DbAdapter, limit?: number): Promise<RecoveryCheckin[]> {
  const sql = `SELECT ${COLS} FROM recovery_checkins ORDER BY date DESC, created_at DESC${limit ? ' LIMIT ' + limit : ''}`;
  const rows = await adapter.getAllAsync<CheckinRow>(sql);
  return rows.map(mapRow);
}

export async function upsertCheckin(adapter: DbAdapter, date: string, input: RecoveryInput): Promise<RecoveryCheckin> {
  const existing = await getCheckin(adapter, date);
  if (existing) {
    await adapter.runAsync(
      'UPDATE recovery_checkins SET energy = ?, soreness = ?, sleep_hours = ?, last_session_felt_hard = ? WHERE id = ?',
      [input.energy, input.soreness, input.sleepHours ?? null, input.lastSessionFeltHard ? 1 : 0, existing.id],
    );
    return (await getCheckin(adapter, date))!;
  }
  const id = newId();
  const createdAt = nowIso();
  await adapter.runAsync(
    `INSERT INTO recovery_checkins (id, date, energy, soreness, sleep_hours, last_session_felt_hard, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, date, input.energy, input.soreness, input.sleepHours ?? null, input.lastSessionFeltHard ? 1 : 0, createdAt],
  );
  return {
    id,
    date,
    energy: input.energy,
    soreness: input.soreness,
    sleep_hours: input.sleepHours ?? null,
    last_session_felt_hard: input.lastSessionFeltHard ? 1 : 0,
    created_at: createdAt,
  };
}

/** Number of consecutive check-ins with energy <= 2 immediately before `date`. */
export async function consecutiveLowEnergyBefore(adapter: DbAdapter, date: string): Promise<number> {
  const rows = await adapter.getAllAsync<{ date: string; energy: number }>(
    'SELECT date, energy FROM recovery_checkins WHERE date < ? ORDER BY date DESC',
    [date],
  );
  let count = 0;
  for (const r of rows) {
    if (r.energy <= 2) count += 1;
    else break;
  }
  return count;
}
