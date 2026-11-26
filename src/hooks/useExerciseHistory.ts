import { useEffect, useState } from 'react';
import { useDb } from '@/lib/dbProvider';
import { getExerciseHistory } from '@/lib/repositories/sessions';
import { useRefresh } from './useRefresh';
import type { ExerciseHistoryEntry } from '@/types';

export function useExerciseHistory(exerciseId: string | undefined): ExerciseHistoryEntry[] {
  const db = useDb();
  const tick = useRefresh();
  const [entries, setEntries] = useState<ExerciseHistoryEntry[]>([]);

  useEffect(() => {
    if (!exerciseId) return;
    let cancelled = false;
    void getExerciseHistory(db, exerciseId).then((result) => {
      if (!cancelled) setEntries(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, exerciseId, tick]);

  return entries;
}
