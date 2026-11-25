import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { RunSession, RunType } from '@/types';

interface RunRow {
  id: string;
  date: string;
  run_type: string;
  duration_sec: number;
  distance_m: number | null;
  notes: string | null;
  created_at: string;
}

export interface RunInput {
  date: string;
  run_type: RunType;
  duration_sec: number;
  distance_m: number | null;
  notes: string | null;
}

const COLS = 'id, date, run_type, duration_sec, distance_m, notes, created_at';

function mapRow(r: RunRow): RunSession {
  return {
    id: r.id,
    date: r.date,
    run_type: r.run_type as RunType,
    duration_sec: r.duration_sec,
    distance_m: r.distance_m,
    notes: r.notes,
    created_at: r.created_at,
  };
}

export async function listRuns(adapter: DbAdapter, limit?: number): Promise<RunSession[]> {
  const sql = `SELECT ${COLS} FROM run_sessions ORDER BY date DESC, created_at DESC${limit ? ' LIMIT ' + limit : ''}`;
  const rows = await adapter.getAllAsync<RunRow>(sql);
  return rows.map(mapRow);
}

export async function insertRun(adapter: DbAdapter, input: RunInput): Promise<RunSession> {
  const id = newId();
  const createdAt = nowIso();
  await adapter.runAsync(
    `INSERT INTO run_sessions (id, date, run_type, duration_sec, distance_m, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.date, input.run_type, input.duration_sec, input.distance_m, input.notes, createdAt],
  );
  return {
    id,
    date: input.date,
    run_type: input.run_type,
    duration_sec: input.duration_sec,
    distance_m: input.distance_m,
    notes: input.notes,
    created_at: createdAt,
  };
}

export async function deleteRun(adapter: DbAdapter, id: string): Promise<void> {
  await adapter.runAsync('DELETE FROM run_sessions WHERE id = ?', [id]);
}
