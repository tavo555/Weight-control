import { useMemo } from 'react';

import type { DailyEnergy } from '@/domain/entities/energy';
import { usualActiveKcal, type PlanInputs } from '@/domain/usecases/calorieBudget';
import { createBmrLookup, type BmrLookup } from '@/domain/usecases/dailyBalance';
import { buildMetricSeries } from '@/domain/usecases/metricSeries';
import { useEnergyLogs } from '@/presentation/viewmodels/useEnergyLogs';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';
import { useProfile } from '@/presentation/viewmodels/useProfile';
import { useToday } from '@/presentation/viewmodels/useToday';

export interface PlanData {
  inputs: PlanInputs;
  energy: DailyEnergy[];
  bmrForDay: BmrLookup;
  usualActive: number | null;
}

/** Today's trend values and usual burn: what the plan and the daily target start from. */
export function usePlanInputs(): PlanData {
  const { profile } = useProfile();
  const { measurements } = useMeasurements();
  const energy = useEnergyLogs(30);
  const today = useToday();

  const bmrForDay = useMemo(() => createBmrLookup(measurements, profile), [measurements, profile]);

  const usualActive = useMemo(
    () => usualActiveKcal(energy, new Date(`${today}T12:00:00`).getTime()),
    [energy, today]
  );

  const inputs = useMemo<PlanInputs>(() => {
    const basal = bmrForDay(today);
    return {
      today,
      basalKcal: basal,
      usualBurnKcal: basal == null ? null : basal + (usualActive ?? 0),
      currentWeightKg: buildMetricSeries(measurements, 'weightKg', 30).latestTrend?.value ?? null,
      currentBodyFatPct:
        buildMetricSeries(measurements, 'bodyFatPct', 30).latestTrend?.value ?? null,
    };
  }, [bmrForDay, today, usualActive, measurements]);

  return { inputs, energy, bmrForDay, usualActive };
}
