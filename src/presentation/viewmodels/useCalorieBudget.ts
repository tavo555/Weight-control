import { useEffect, useMemo, useState } from 'react';

import { calorieBudget, resolvePlan, type CalorieBudget } from '@/domain/usecases/calorieBudget';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { usePlanInputs } from '@/presentation/viewmodels/usePlanInputs';
import { useProfile } from '@/presentation/viewmodels/useProfile';

export interface CalorieBudgetViewModel {
  budget: CalorieBudget | null;
  /** Steps the watch reported for the day, when it did. */
  steps: number | null;
  /** Last time watch data was read from Health Connect. */
  syncedAt: number | null;
}

/** The day's calorie target and how much of it is left; null without a measurement to base it on. */
export function useCalorieBudget(dayKey: string, eatenKcal: number): CalorieBudgetViewModel {
  const { healthStore, revision } = useAppData();
  const { profile } = useProfile();
  const { inputs, energy, bmrForDay, usualActive } = usePlanInputs();
  const [syncedAt, setSyncedAt] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    healthStore
      .read()
      .then((state) => {
        if (!cancelled) setSyncedAt(state.lastImportedAt);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [healthStore, revision]);

  const plan = useMemo(() => (profile ? resolvePlan(profile, inputs) : null), [profile, inputs]);

  return useMemo(() => {
    const entry = energy.find((item) => item.day === dayKey);
    const steps = entry?.steps ?? null;
    const basalKcal = bmrForDay(dayKey);
    if (basalKcal == null || !profile || !plan) return { budget: null, steps, syncedAt };

    return {
      budget: calorieBudget({
        basalKcal,
        entry,
        usualActiveKcal: usualActive,
        plan,
        gender: profile.gender,
        eatenKcal,
      }),
      steps,
      syncedAt,
    };
  }, [energy, dayKey, bmrForDay, profile, plan, usualActive, eatenKcal, syncedAt]);
}
