import type { DbAdapter } from '@/lib/adapter';

export async function getSetting(adapter: DbAdapter, key: string): Promise<string | null> {
  const rows = await adapter.getAllAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]);
  return rows.length ? rows[0].value : null;
}

export async function setSetting(adapter: DbAdapter, key: string, value: string): Promise<void> {
  await adapter.runAsync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}
