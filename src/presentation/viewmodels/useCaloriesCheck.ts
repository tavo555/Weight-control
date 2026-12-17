import { useCallback, useState } from 'react';

import { localDayKey } from '@/domain/entities/energy';
import type { ActivityStatus, CaloriesCheck } from '@/domain/health/ports';
import type { DailyActivity } from '@/domain/health/watchActivity';
import { useAppData } from '@/presentation/providers/AppDataProvider';

export interface WatchCheck {
  status: ActivityStatus;
  /** Samsung Health's own figures for each day; null when there are none to show. */
  yesterday: DailyActivity | null;
  today: DailyActivity | null;
}

export interface CaloriesCheckResult {
  checkedAt: number;
  /** A whole day, the one worth comparing with the watch. Null when it could not be read. */
  yesterday: CaloriesCheck | null;
  /** So far today. */
  today: CaloriesCheck | null;
  /** Samsung Health read directly, which is what the watch shows. */
  watch: WatchCheck;
}

/** Yesterday's and today's calories from each app, read on demand for the breakdown in Ajustes. */
export function useCaloriesCheck() {
  const { health, activity } = useAppData();
  const [result, setResult] = useState<CaloriesCheckResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    const now = Date.now();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const yesterday = new Date(midnight);
    yesterday.setDate(yesterday.getDate() - 1);
    const check = (start: number, end: number) =>
      health.checkCalories(start, end).catch(() => null);
    try {
      const [past, current, watchStatus, watchDays] = await Promise.all([
        check(yesterday.getTime(), midnight.getTime()),
        check(midnight.getTime(), now),
        activity.status(),
        activity.readDaily(yesterday.getTime(), now).catch(() => null),
      ]);
      const watchDay = (start: Date) =>
        watchDays?.find((entry) => entry.day === localDayKey(start.getTime())) ?? null;
      setResult({
        checkedAt: now,
        yesterday: past,
        today: current,
        watch: { status: watchStatus, yesterday: watchDay(yesterday), today: watchDay(midnight) },
      });
    } finally {
      setBusy(false);
    }
  }, [health, activity]);

  return { result, busy, run };
}
