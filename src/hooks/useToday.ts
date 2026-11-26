import { useEffect, useState } from 'react';
import type { DbAdapter } from '@/lib/adapter';
import { useDb } from '@/lib/dbProvider';
import { todayLocal } from '@/lib/dates';
import { volumeTrend, weeklyVolumes } from '@/lib/engines/analytics';
import { resolveDay } from '@/lib/engines/programme-service';
import { consecutiveLowEnergyBefore, getCheckin, listCheckins } from '@/lib/repositories/recovery';
import { listCompletedWorkoutVolume } from '@/lib/repositories/sessions';
import { getActiveProgrammeTree } from '@/lib/repositories/programmes';
import { useRefresh } from './useRefresh';
import type {
  ProgrammeDayWithPrescriptions,
  ProgrammeTree,
  RecoveryCheckin,
  VolumeTrend,
  WeekPoint,
} from '@/types';

export interface TodayData {
  today: string;
  checkin: RecoveryCheckin | null;
  checkins: RecoveryCheckin[];
  consecutiveLowEnergy: number;
  weeks: WeekPoint[];
  trend: VolumeTrend;
  programmeTree: ProgrammeTree | null;
  todayDay: ProgrammeDayWithPrescriptions | null;
}

async function load(db: DbAdapter): Promise<TodayData> {
  const today = todayLocal();
  const [checkin, checkins, consecutiveLowEnergy, volume, programmeTree] = await Promise.all([
    getCheckin(db, today),
    listCheckins(db, 30),
    consecutiveLowEnergyBefore(db, today),
    listCompletedWorkoutVolume(db),
    getActiveProgrammeTree(db),
  ]);

  const sessions = volume.map((v) => ({ date: v.date, sets: v.sets }));
  const weeks = weeklyVolumes(sessions, today);
  const trend = volumeTrend(weeks);
  const todayDay = programmeTree ? resolveDay(programmeTree, today) : null;

  return {
    today,
    checkin,
    checkins,
    consecutiveLowEnergy,
    weeks,
    trend,
    programmeTree,
    todayDay,
  };
}

export function useToday(): TodayData | null {
  const db = useDb();
  const tick = useRefresh();
  const [data, setData] = useState<TodayData | null>(null);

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
