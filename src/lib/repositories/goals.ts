import type { DbAdapter } from '@/lib/adapter';
import { newId } from '@/lib/id';
import { nowIso } from '@/lib/dates';
import type { UserGoal } from '@/types';

interface GoalRow {
  id: string;
  title: string;
  goal_type: string;
  target_value: number | null;
  target_date: string | null;
  achieved: number;
  created_at: string;
}

const COLS = 'id, title, goal_type, target_value, target_date, achieved, created_at';

function mapRow(r: GoalRow): UserGoal {
  return {
    id: r.id,
    title: r.title,
    goal_type: r.goal_type,
    target_value: r.target_value,
    target_date: r.target_date,
    achieved: r.achieved,
    created_at: r.created_at,
  };
}

export async function listGoals(adapter: DbAdapter): Promise<UserGoal[]> {
  const rows = await adapter.getAllAsync<GoalRow>(`SELECT ${COLS} FROM user_goals ORDER BY created_at`);
  return rows.map(mapRow);
}

export interface GoalInput {
  title: string;
  goal_type: string;
  target_value: number | null;
  target_date: string | null;
}

export async function insertGoal(adapter: DbAdapter, input: GoalInput): Promise<void> {
  await adapter.runAsync(
    `INSERT INTO user_goals (id, title, goal_type, target_value, target_date, achieved, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [newId(), input.title, input.goal_type, input.target_value, input.target_date, nowIso()],
  );
}

export async function updateGoalAchieved(adapter: DbAdapter, id: string, achieved: boolean): Promise<void> {
  await adapter.runAsync('UPDATE user_goals SET achieved = ? WHERE id = ?', [achieved ? 1 : 0, id]);
}
