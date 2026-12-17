import { useCallback, useState } from 'react';

import type { StepsCheck } from '@/domain/health/ports';
import { useAppData } from '@/presentation/providers/AppDataProvider';

export interface StepsCheckResult {
  checkedAt: number;
  /** Null when Health Connect could not hand over the records. */
  check: StepsCheck | null;
}

/** Today's steps from each app, read on demand for the breakdown in Ajustes. */
export function useStepsCheck() {
  const { health } = useAppData();
  const [result, setResult] = useState<StepsCheckResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    const now = Date.now();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    try {
      setResult({ checkedAt: now, check: await health.checkSteps(midnight.getTime(), now) });
    } catch {
      setResult({ checkedAt: now, check: null });
    } finally {
      setBusy(false);
    }
  }, [health]);

  return { result, busy, run };
}
