import { StyleSheet, Text, View } from 'react-native';

import type { DailyNutrition } from '@/domain/entities/foodLog';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatKcal } from '@/presentation/utils/format';

/** Energy per gram, used to turn grams of each macro into its share of calories. */
const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

const MACRO_COLORS = {
  carbs: '#F59E0B',
  protein: colors.accent,
  fat: colors.accentStrong,
} as const;

interface MacroBreakdownProps {
  totals: DailyNutrition;
}

/**
 * Splits the day by macro the way a nutrition label does: by the calories each
 * one contributes, not by its weight. A gram of fat carries more than twice the
 * energy of a gram of carbohydrate, so weights alone would mislead.
 */
export function MacroBreakdown({ totals }: MacroBreakdownProps) {
  const energy = {
    carbs: totals.carbsG * KCAL_PER_GRAM.carbs,
    protein: totals.proteinG * KCAL_PER_GRAM.protein,
    fat: totals.fatG * KCAL_PER_GRAM.fat,
  };
  const tracked = energy.carbs + energy.protein + energy.fat;

  if (tracked <= 0) {
    return (
      <Text style={styles.empty}>
        Registra alimentos con información de macros para ver el desglose.
      </Text>
    );
  }

  const share = {
    carbs: energy.carbs / tracked,
    protein: energy.protein / tracked,
    fat: energy.fat / tracked,
  };

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        {(['carbs', 'protein', 'fat'] as const).map((key) =>
          share[key] > 0 ? (
            <View
              key={key}
              style={{ flex: share[key], backgroundColor: MACRO_COLORS[key], height: '100%' }}
            />
          ) : null
        )}
      </View>

      <View style={styles.legend}>
        <Entry
          color={MACRO_COLORS.carbs}
          label="Carbohidratos"
          grams={totals.carbsG}
          share={share.carbs}
        />
        <Entry
          color={MACRO_COLORS.protein}
          label="Proteína"
          grams={totals.proteinG}
          share={share.protein}
        />
        <Entry color={MACRO_COLORS.fat} label="Grasa" grams={totals.fatG} share={share.fat} />
      </View>

      {tracked < totals.calories * 0.9 && (
        <Text style={styles.note}>
          El desglose cubre {formatKcal(tracked)} de {formatKcal(totals.calories)} kcal: algunos
          alimentos no traían macros.
        </Text>
      )}
    </View>
  );
}

function Entry({
  color,
  label,
  grams,
  share,
}: {
  color: string;
  label: string;
  grams: number;
  share: number;
}) {
  return (
    <View style={styles.entry}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.entryLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.entryGrams}>{Math.round(grams)} g</Text>
      <Text style={styles.entryShare}>{Math.round(share * 100)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  bar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  legend: {
    gap: spacing.sm,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
  },
  entryLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  entryGrams: {
    ...typography.label,
    color: colors.textPrimary,
  },
  entryShare: {
    ...typography.caption,
    color: colors.textMuted,
    minWidth: 40,
    textAlign: 'right',
  },
  empty: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17,
  },
  note: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17,
  },
});
