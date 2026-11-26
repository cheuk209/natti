import { useEffect, useState } from 'react';
import type { DbAdapter } from '@/lib/adapter';
import { useDb } from '@/lib/dbProvider';
import { todayLocal } from '@/lib/dates';
import { volumeTrend, weeklyVolumes } from '@/lib/engines/analytics';
import { goalStatus } from '@/lib/engines/goals';
import { listGoals } from '@/lib/repositories/goals';
import { getLatestBodyweight } from '@/lib/repositories/metrics';
import { listCheckins } from '@/lib/repositories/recovery';
import { listRuns } from '@/lib/repositories/runs';
import { listAllExerciseHistory, listCompletedWorkoutVolume } from '@/lib/repositories/sessions';
import { useRefresh } from './useRefresh';
import type { GoalStatus, RecoveryCheckin, UserGoal, VolumeTrend, WeekPoint } from '@/types';

export interface GoalWithStatus {
  goal: UserGoal;
  status: GoalStatus;
}

export interface ProgressData {
  weeks: WeekPoint[];
  trend: VolumeTrend;
  checkins: RecoveryCheckin[];
  goals: GoalWithStatus[];
}

async function load(db: DbAdapter): Promise<ProgressData> {
  const today = todayLocal();
  const [volume, checkins, runs, history, goals, bodyweight] = await Promise.all([
    listCompletedWorkoutVolume(db),
    listCheckins(db, 30),
    listRuns(db),
    listAllExerciseHistory(db),
    listGoals(db),
    getLatestBodyweight(db, today),
  ]);

  const sessions = volume.map((v) => ({ date: v.date, sets: v.sets }));
  const weeks = weeklyVolumes(sessions, today);
  const trend = volumeTrend(weeks);

  const withStatus: GoalWithStatus[] = goals.map((goal) => ({
    goal,
    status: goalStatus(goal, {
      runs,
      exerciseSessions: history,
      bodyweightKg: bodyweight,
      weeklyVolumes: weeks,
    }),
  }));

  return { weeks, trend, checkins, goals: withStatus };
}

export function useProgress(): ProgressData | null {
  const db = useDb();
  const tick = useRefresh();
  const [data, setData] = useState<ProgressData | null>(null);

  useEffect(() => {
    let cancelled = false;
    void load(db).then((result) => {
      if (!cancelled) setData(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick]);

  return data;
}
