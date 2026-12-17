import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localDayKey } from '@/domain/entities/energy';

/**
 * Today's `YYYY-MM-DD`, kept current.
 *
 * Android keeps the app alive in the background for days, so a value read once
 * at mount goes stale; this re-reads it at midnight and whenever the app returns.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDayKey(Date.now()));

  useEffect(() => {
    const refresh = () => setToday(localDayKey(Date.now()));

    const nextMidnight = new Date();
    nextMidnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(refresh, nextMidnight.getTime() - Date.now());

    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);

  return today;
}
