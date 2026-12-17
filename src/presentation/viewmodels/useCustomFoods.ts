import { useCallback, useEffect, useState } from 'react';

import type { CustomFood, CustomFoodDraft } from '@/domain/entities/customFood';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

export interface CustomFoodsViewModel {
  /** Sorted by name. */
  foods: CustomFood[];
  loading: boolean;
  addCustomFood: (draft: CustomFoodDraft) => Promise<CustomFood>;
  editCustomFood: (foodId: string, draft: CustomFoodDraft) => Promise<CustomFood>;
  removeCustomFood: (foodId: string) => Promise<void>;
}

/** The foods in Mis alimentos, read again after every change. */
export function useCustomFoods(): CustomFoodsViewModel {
  const { customFoods, revision } = useAppData();
  const { profile } = useProfile();

  const [foods, setFoods] = useState<CustomFood[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    void customFoods
      .listByProfile(profile.profileId)
      .then((saved) => {
        if (!cancelled) setFoods(saved);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customFoods, profile, revision]);

  const addCustomFood = useCallback(
    async (draft: CustomFoodDraft) => {
      if (!profile) throw new Error('Crea un perfil antes de guardar alimentos');
      return customFoods.create(profile.profileId, draft);
    },
    [customFoods, profile]
  );

  const editCustomFood = useCallback(
    (foodId: string, draft: CustomFoodDraft) => customFoods.update(foodId, draft),
    [customFoods]
  );

  const removeCustomFood = useCallback(
    (foodId: string) => customFoods.remove(foodId),
    [customFoods]
  );

  return { foods, loading, addCustomFood, editCustomFood, removeCustomFood };
}
