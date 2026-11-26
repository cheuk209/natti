import { useEffect, useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { useDb } from '@/lib/dbProvider';
import { emit } from '@/lib/bus';
import { todayLocal } from '@/lib/dates';
import { exportData, importData } from '@/lib/repositories/backup';
import { getBodyweight, upsertBodyweight } from '@/lib/repositories/metrics';
import { useRefresh } from './useRefresh';

export interface ImportResult {
  ok: boolean;
  message: string;
}

export function useSettings() {
  const db = useDb();
  const tick = useRefresh();
  const [bodyweight, setBodyweight] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getBodyweight(db, todayLocal()).then((value) => {
      if (!cancelled) setBodyweight(value);
    });
    return () => {
      cancelled = true;
    };
  }, [db, tick]);

  const saveBodyweight = async (value: number): Promise<void> => {
    await upsertBodyweight(db, todayLocal(), value);
    emit('data-changed');
  };

  /** Write the export payload to a cache file and return its URI for sharing. */
  const exportToFile = async (): Promise<string> => {
    const payload = await exportData(db);
    const file = new File(Paths.cache, `natti-export-${Date.now()}.json`);
    file.create({ overwrite: true });
    await file.write(JSON.stringify(payload, null, 2));
    return file.uri;
  };

  /** Pick a file, validate it, and replace the database contents. */
  const importFromPicker = async (): Promise<ImportResult> => {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });
    if (result.canceled) {
      return { ok: false, message: 'Import cancelled' };
    }
    const asset = result.assets[0];
    try {
      const text = await new File(asset.uri).text();
      const parsed: unknown = JSON.parse(text);

      // Snapshot the current database before replacing it. If this fails we
      // abort the import rather than risk losing the user's data.
      const backupPayload = await exportData(db);
      const backupFile = new File(Paths.cache, `natti-backup-${Date.now()}.json`);
      backupFile.create({ overwrite: true });
      await backupFile.write(JSON.stringify(backupPayload, null, 2));

      await importData(db, parsed);
      emit('data-changed');
      return { ok: true, message: `Data imported (backup saved as ${backupFile.name})` };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Import failed';
      return { ok: false, message };
    }
  };

  return { bodyweight, saveBodyweight, exportToFile, importFromPicker };
}
