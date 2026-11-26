import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import type { DbAdapter } from '@/lib/adapter';
import { getAppDb } from '@/lib/db';
import { seedIfEmpty } from '@/lib/repositories/seed';

// Keep the native splash screen visible until the DB is migrated and seeded.
void SplashScreen.preventAutoHideAsync();

interface DbContextValue {
  db: DbAdapter;
  ready: boolean;
}

const DbContext = createContext<DbContextValue | null>(null);

export function DbProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<DbContextValue | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const db = await getAppDb();
      await seedIfEmpty(db);
      if (mounted) setValue({ db, ready: true });
    })().catch((err) => {
      // Surface fatal init errors rather than hanging on the splash screen.
      console.error('Failed to initialise database', err);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (value?.ready) {
      void SplashScreen.hideAsync();
    }
  }, [value?.ready]);

  if (!value) {
    return null;
  }

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>;
}

export function useDb(): DbAdapter {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb must be used within a DbProvider');
  return ctx.db;
}
