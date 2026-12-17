import { useEffect, useMemo, useState } from 'react';

import type { FoodLog } from '@/domain/entities/foodLog';
import { resolvePlan } from '@/domain/usecases/calorieBudget';
import { summarizeDays, type DaySummary } from '@/domain/usecases/dailyBalance';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useEnergyLogs } from '@/presentation/viewmodels/useEnergyLogs';
import { usePlanInputs } from '@/presentation/viewmodels/usePlanInputs';
import { useProfile } from '@/presentation/viewmodels/useProfile';
import { useToday } from '@/presentation/viewmodels/useToday';

const MS_PER_DAY = 86_400_000;

export function useDailyHistory(days: number = 60): DaySummary[] {
  const { foodLogs, revision } = useAppData();
  const { profile } = useProfile();
  const { inputs, bmrForDay, usualActive } = usePlanInputs();
  const energy = useEnergyLogs(days);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const today = useToday();
  // Midday of today: stable between renders, and rolls over with the date.
  const now = useMemo(() => new Date(`${today}T12:00:00`).getTime(), [today]);

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    const start = new Date(now - days * MS_PER_DAY);
    start.setHours(0, 0, 0, 0);
    foodLogs.listByDay(profile.profileId, start.getTime(), now + MS_PER_DAY).then((rows) => {
      if (!cancelled) setLogs(rows);
    });

    return () => {
      cancelled = true;
    };
  }, [foodLogs, profile, revision, days, now]);

  const dayPlan = useMemo(
    () =>
      profile
        ? { plan: resolvePlan(profile, inputs), gender: profile.gender, usualActiveKcal: usualActive }
        : null,
    [profile, inputs, usualActive]
  );

  return useMemo(
    () => (profile ? summarizeDays(logs, energy, bmrForDay, now, dayPlan) : []),
    [profile, logs, energy, bmrForDay, now, dayPlan]
  );
}
