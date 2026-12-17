import { useMemo } from 'react';

import {
  OBSERVED_WINDOW_DAYS,
  observedMaintenance,
  type ObservedMaintenance,
} from '@/domain/usecases/observedMaintenance';
import { useDailyHistory } from '@/presentation/viewmodels/useDailyHistory';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';
import { useToday } from '@/presentation/viewmodels/useToday';

/** Maintenance going by the weight and the food logged over the last weeks. */
export function useObservedMaintenance(): ObservedMaintenance {
  // One day more than the window: the history includes today, which does not count.
  const days = useDailyHistory(OBSERVED_WINDOW_DAYS + 1);
  const { measurements } = useMeasurements();
  const today = useToday();

  return useMemo(
    () => observedMaintenance(days, measurements, today),
    [days, measurements, today]
  );
}
