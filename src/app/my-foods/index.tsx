import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CustomFood } from '@/domain/entities/customFood';
import { Button } from '@/presentation/components/Button';
import { EmptyState } from '@/presentation/components/EmptyState';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatKcal, formatPortion } from '@/presentation/utils/format';
import { useCustomFoods } from '@/presentation/viewmodels/useCustomFoods';

export default function MyFoodsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { foods, loading } = useCustomFoods();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (foods.length === 0) {
    return (
      <EmptyState
        icon="nutrition-outline"
        title="Todavía no guardas alimentos"
        message="Guarda lo que comes seguido con los datos de su etiqueta. Después lo agregas con un toque, sin Gemini, y las calorías se ajustan a la cantidad."
        actionLabel="Nuevo alimento"
        onAction={() => router.push('/my-foods/new')}
      />
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
      data={foods}
      keyExtractor={(food) => food.foodId}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.intro}>
            Aparecen al agregar comida y se encuentran al describirla, antes que tu historial y la
            tabla del USDA.
          </Text>
          <Button
            label="Nuevo alimento"
            icon="add-outline"
            onPress={() => router.push('/my-foods/new')}
          />
        </View>
      }
      renderItem={({ item }) => (
        <FoodRow
          food={item}
          onPress={() => router.push({ pathname: '/my-foods/[id]', params: { id: item.foodId } })}
        />
      )}
    />
  );
}

function FoodRow({ food, onPress }: { food: CustomFood; onPress: () => void }) {
  const portion = formatPortion(food.quantity, food.unit, food.gramsPerPiece);
  const macros = [
    food.proteinG != null ? `P ${Math.round(food.proteinG)} g` : null,
    food.carbsG != null ? `C ${Math.round(food.carbsG)} g` : null,
    food.fatG != null ? `G ${Math.round(food.fatG)} g` : null,
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre el alimento para editarlo"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {food.name}
        </Text>
        <Text style={styles.rowDetail} numberOfLines={1}>
          {food.brand ? `${portion} · ${food.brand}` : portion}
        </Text>
        {macros.length > 0 && <Text style={styles.rowDetail}>{macros.join(' · ')}</Text>}
      </View>
      <Text style={styles.rowCalories}>{`${formatKcal(food.calories)} kcal`}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  intro: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    ...typography.body,
    color: colors.textPrimary,
  },
  rowDetail: {
    ...typography.caption,
    color: colors.textMuted,
  },
  rowCalories: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
