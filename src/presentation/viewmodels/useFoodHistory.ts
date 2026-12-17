import { useEffect, useState } from 'react';

import { USDA_FOODS } from '@/data/food/usdaFoods';
import type { PastFood } from '@/domain/entities/foodLog';
import { pastPlates, type FoodLibrary } from '@/domain/food/library';
import { frequentFoods, pastFoods } from '@/domain/usecases/frequentFoods';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

const MS_PER_DAY = 86_400_000;
/** Search reaches a year back; older entries rarely describe what is eaten now. */
const HISTORY_DAYS = 365;

/**
 * What the user saved and logged in the last year, plus the offline table, to find
 * food without Gemini.
 */
export interface FoodHistory extends FoodLibrary {
  /** Eaten often lately, offered up front. */
  frequent: PastFood[];
  /** Everything logged in the last year, for searching when Gemini cannot help. */
  known: PastFood[];
}

const EMPTY: FoodHistory = {
  frequent: [],
  known: [],
  mine: [],
  plates: new Map(),
  table: USDA_FOODS,
};

/** Recomputed from the log and the saved foods after every change. */
export function useFoodHistory(): FoodHistory {
  const { foodLogs, customFoods, revision } = useAppData();
  const { profile } = useProfile();
  const [history, setHistory] = useState<FoodHistory>(EMPTY);

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    const now = Date.now();
    void Promise.all([
      foodLogs.listByDay(profile.profileId, now - HISTORY_DAYS * MS_PER_DAY, now + MS_PER_DAY),
      customFoods.listByProfile(profile.profileId),
    ]).then(([logs, mine]) => {
      if (cancelled) return;
      setHistory({
        frequent: frequentFoods(logs, now),
        known: pastFoods(logs),
        mine,
        plates: pastPlates(logs),
        table: USDA_FOODS,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [foodLogs, customFoods, profile, revision]);

  return history;
}
