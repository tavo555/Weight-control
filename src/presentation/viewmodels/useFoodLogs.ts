import { useCallback, useEffect, useState } from 'react';

import {
  summarizeDay,
  type DailyNutrition,
  type FoodLog,
  type FoodLogDraft,
} from '@/domain/entities/foodLog';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

export interface FoodLogsViewModel {
  logs: FoodLog[];
  totals: DailyNutrition;
  addFood: (draft: FoodLogDraft) => Promise<void>;
  editFood: (logId: string, draft: FoodLogDraft) => Promise<void>;
  removeFood: (logId: string) => Promise<void>;
}

function dayBounds(day: Date): { start: number; end: number } {
  const start = new Date(day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.getTime(), end: end.getTime() };
}

export function useFoodLogs(day: Date): FoodLogsViewModel {
  const { foodLogs, revision } = useAppData();
  const { profile } = useProfile();

  const [logs, setLogs] = useState<FoodLog[]>([]);

  const dayKey = dayBounds(day).start;

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    const { start, end } = dayBounds(new Date(dayKey));

    void foodLogs.listByDay(profile.profileId, start, end).then((dayLogs) => {
      if (!cancelled) setLogs(dayLogs);
    });

    return () => {
      cancelled = true;
    };
  }, [foodLogs, profile, revision, dayKey]);

  const addFood = useCallback(
    async (draft: FoodLogDraft) => {
      if (!profile) throw new Error('Crea un perfil antes de registrar comida');
      await foodLogs.create(profile.profileId, draft);
    },
    [foodLogs, profile]
  );

  const editFood = useCallback(
    async (logId: string, draft: FoodLogDraft) => {
      await foodLogs.update(logId, draft);
    },
    [foodLogs]
  );

  const removeFood = useCallback(
    (logId: string) => foodLogs.remove(logId),
    [foodLogs]
  );

  return { logs, totals: summarizeDay(logs), addFood, editFood, removeFood };
}
