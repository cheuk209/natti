import { useEffect, useState } from 'react';
import { useDb } from '@/lib/dbProvider';
import { emit } from '@/lib/bus';
import { deleteRun, insertRun, listRuns, type RunInput } from '@/lib/repositories/runs';
import { useRefresh } from './useRefresh';
import type { RunSession } from '@/types';

export function useRuns(limit?: number) {
  const db = useDb();
  const tick = useRefresh();
  const [runs, setRuns] = useState<RunSession[]>([]);

  useEffect(() => {
    let cancelled = false;
    void listRuns(db, limit).then((result) => {
      if (!cancelled) setRuns(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick, limit]);

  const addRun = async (input: RunInput): Promise<RunSession> => {
    const run = await insertRun(db, input);
    emit('data-changed');
    return run;
  };

  const removeRun = async (id: string): Promise<void> => {
    await deleteRun(db, id);
    emit('data-changed');
  };

  return { runs, addRun, removeRun };
}
