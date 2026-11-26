import type { RunSession } from '@/types';

/** Seconds per km; null when distance is missing or zero. Never stored. */
export function derivePaceSecPerKm(run: RunSession): number | null {
  if (!run.distance_m || run.distance_m <= 0) return null;
  return run.duration_sec / (run.distance_m / 1000);
}

export function bestDistance(runs: RunSession[]): number {
  return runs.reduce((max, r) => Math.max(max, r.distance_m ?? 0), 0);
}

export function fiveKProgress(runs: RunSession[]): { progress: number; achieved: boolean; bestDistanceM: number } {
  const best = bestDistance(runs);
  return {
    bestDistanceM: best,
    achieved: best >= 5000,
    progress: Math.min(1, best / 5000),
  };
}
