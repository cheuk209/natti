export interface RunResult {
  lastInsertRowId: number;
  changes: number;
}

/**
 * Async SQL adapter, implemented by expo-sqlite (runtime) and sql.js (tests).
 * `transactionAsync` wraps BEGIN/COMMIT/ROLLBACK and reuses the outer
 * transaction when nested.
 */
export interface DbAdapter {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: unknown[]): Promise<RunResult>;
  getAllAsync<T>(sql: string, params?: unknown[]): Promise<T[]>;
  transactionAsync<T>(fn: () => Promise<T>): Promise<T>;
}
