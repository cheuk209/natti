import { useEffect, useState } from 'react';
import { useDb } from '@/lib/dbProvider';
import { emit } from '@/lib/bus';
import { getActiveProgrammeTree, saveProgramme } from '@/lib/repositories/programmes';
import { useRefresh } from './useRefresh';
import type { ProgrammeSaveInput, ProgrammeTree } from '@/types';

export function useProgramme() {
  const db = useDb();
  const tick = useRefresh();
  const [tree, setTree] = useState<ProgrammeTree | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getActiveProgrammeTree(db).then((result) => {
      if (!cancelled) setTree(result);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick]);

  const save = async (input: ProgrammeSaveInput): Promise<void> => {
    await saveProgramme(db, input);
    emit('data-changed');
  };

  return { tree, save };
}
