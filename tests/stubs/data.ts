import { USDA_FOODS } from '@/data/food/usdaFoods';
import type { CustomFood, CustomFoodDraft } from '@/domain/entities/customFood';
import { summarizeDay, type FoodLog, type PastFood } from '@/domain/entities/foodLog';
import type { RecognizedFood } from '@/domain/food/recognition';
import type { ActivityStatus, HealthRecordKind } from '@/domain/health/ports';
import type { DaySummary } from '@/domain/usecases/dailyBalance';
import type { HealthImportResult } from '@/domain/usecases/importHealthData';
import { toIsoDate } from '@/presentation/utils/date';

/** What the stubbed view models return; each test sets it before rendering. */
export const state = {
  today: '2026-10-21',
  photoItems: [] as RecognizedFood[],
  offerManual: false,
  frequent: [] as PastFood[],
  mine: [] as CustomFood[],
  saved: [] as unknown[],
  /** Every day a screen asked logs for, in order. */
  foodDays: [] as string[],
  days: [] as DaySummary[],
  /** Calls to the saved-food actions, in order. */
  customFoodCalls: [] as [string, ...unknown[]][],
  watch: null as ActivityStatus | null,
  lastResult: null as HealthImportResult | null,
  /** Calls to the Health Connect card's actions, in order. */
  healthCalls: [] as string[],
};

export function useHealthConnect() {
  return {
    availability: 'AVAILABLE' as const,
    grantedKinds: ['WEIGHT', 'ENERGY_ACTIVE'] as HealthRecordKind[],
    watch: state.watch,
    state: { lastImportedAt: null, lastError: null },
    lastResult: state.lastResult,
    busy: false,
    connect: async () => {
      state.healthCalls.push('connect');
    },
    connectWatch: async () => {
      state.healthCalls.push('connectWatch');
    },
    importNow: async () => {
      state.healthCalls.push('importNow');
    },
    openSettings: () => {
      state.healthCalls.push('openSettings');
    },
  };
}

export function useStepsCheck() {
  return { result: null, busy: false, run: async () => {} };
}

export function useCaloriesCheck() {
  return { result: null, busy: false, run: async () => {} };
}

export function useToday() {
  return state.today;
}

export function useFoodHistory() {
  return {
    frequent: state.frequent,
    known: state.frequent,
    mine: state.mine,
    plates: new Map(),
    table: USDA_FOODS,
  };
}

export function useFoodPhoto() {
  return {
    photo: null,
    items: state.photoItems,
    summary: null,
    local: false,
    analyzing: false,
    error: null,
    errorDetail: null,
    offerManual: state.offerManual,
    isConfigured: true,
    takePhoto: async () => {},
    pickPhoto: async () => {},
    analyze: async () => null,
    reset: () => {},
  };
}

export function useFoodLogs(day: Date) {
  state.foodDays.push(toIsoDate(day));
  return {
    logs: [] as FoodLog[],
    totals: summarizeDay([]),
    addFood: async (draft: unknown) => {
      state.saved.push(draft);
    },
    editFood: async () => {},
    removeFood: async () => {},
  };
}

export function useCustomFoods() {
  return {
    foods: state.mine,
    loading: false,
    addCustomFood: async (draft: CustomFoodDraft) => {
      state.customFoodCalls.push(['add', draft]);
      return { ...draft, foodId: 'nuevo', profileId: 'p1', createdAt: 0, updatedAt: 0 };
    },
    editCustomFood: async (foodId: string, draft: CustomFoodDraft) => {
      state.customFoodCalls.push(['edit', foodId, draft]);
      return { ...draft, foodId, profileId: 'p1', createdAt: 0, updatedAt: 0 };
    },
    removeCustomFood: async (foodId: string) => {
      state.customFoodCalls.push(['remove', foodId]);
    },
  };
}

export function useAppData() {
  return {
    customFoods: {
      getById: async (foodId: string) => state.mine.find((food) => food.foodId === foodId) ?? null,
    },
  };
}

export function useCalorieBudget() {
  return { budget: null, steps: null, syncedAt: null };
}

export function useDailyHistory() {
  return state.days;
}

export function useMeasurements() {
  return { measurements: [], loading: false };
}
