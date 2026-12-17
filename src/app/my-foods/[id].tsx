import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { CustomFood } from '@/domain/entities/customFood';
import { CustomFoodForm } from '@/presentation/components/CustomFoodForm';
import { EmptyState } from '@/presentation/components/EmptyState';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { colors } from '@/presentation/theme';
import { confirmAction } from '@/presentation/utils/dialogs';
import { useCustomFoods } from '@/presentation/viewmodels/useCustomFoods';

export default function EditCustomFoodScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customFoods } = useAppData();
  const { editCustomFood, removeCustomFood } = useCustomFoods();

  const [food, setFood] = useState<CustomFood | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    customFoods
      .getById(id)
      .then((found) => {
        if (!cancelled) setFood(found);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customFoods, id]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!food) {
    return (
      <EmptyState
        icon="help-circle-outline"
        title="Alimento no encontrado"
        message="Es posible que se haya borrado desde otra pantalla."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <CustomFoodForm
      initial={food}
      submitLabel="Guardar cambios"
      onSubmit={async (draft) => {
        await editCustomFood(food.foodId, draft);
        router.back();
      }}
      onDelete={() =>
        confirmAction(
          'Borrar alimento',
          `${food.name} dejará de aparecer en Mis alimentos. Lo que ya registraste con él no cambia.`,
          'Borrar',
          () => void removeCustomFood(food.foodId).then(() => router.back()),
          true
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
