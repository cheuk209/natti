import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { on } from '@/lib/bus';

/**
 * Returns a monotonically increasing tick that changes on screen focus and on
 * every 'data-changed' event. Data hooks depend on the tick so they re-query
 * after writes and when the user returns to a screen.
 */
export function useRefresh(): number {
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useFocusEffect(
    useCallback(() => {
      setTick((t) => t + 1);
      return on('data-changed', refresh);
    }, [refresh]),
  );

  return tick;
}
