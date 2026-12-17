import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { localDayKey, wholeKcal } from '@/domain/entities/energy';
import {
  MEAL_LABELS,
  MEAL_ORDER,
  formatPieces,
  piecesOf,
  type FoodLog,
  type MealType,
} from '@/domain/entities/foodLog';
import { UNIT_LABELS } from '@/domain/food/ports';
import { CalorieBudgetView } from '@/presentation/components/CalorieBudgetView';
import { Card } from '@/presentation/components/Card';
import { MacroBreakdown } from '@/presentation/components/MacroBreakdown';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatLongDate, fromIsoDate, isValidIsoDate } from '@/presentation/utils/date';
import { formatKcal } from '@/presentation/utils/format';
import { useCalorieBudget } from '@/presentation/viewmodels/useCalorieBudget';
import { useFoodLogs } from '@/presentation/viewmodels/useFoodLogs';
import { useToday } from '@/presentation/viewmodels/useToday';

export default function FoodScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const todayKey = useToday();
  // The history opens a past day through `?day=`; from there the arrows take over.
  const params = useLocalSearchParams<{ day?: string }>();
  const opened =
    params.day && isValidIsoDate(params.day) && params.day < todayKey ? params.day : null;
  // Null follows today, so the screen rolls over to the new day on its own.
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const dayParam = opened ?? pickedDay ?? todayKey;
  const day = fromIsoDate(dayParam);

  const { logs, totals } = useFoodLogs(day);

  const openAddFood = (meal?: MealType) =>
    router.push({ pathname: '/food/add', params: { day: dayParam, meal: meal ?? '' } });

  const isToday = dayParam === todayKey;
  const pickDay = (key: string | null) => {
    setPickedDay(key);
    if (params.day) router.setParams({ day: undefined });
  };
  const shiftDay = (deltaDays: number) => {
    if (deltaDays > 0 && isToday) return;
    const next = new Date(day);
    next.setDate(next.getDate() + deltaDays);
    const key = localDayKey(next.getTime());
    pickDay(key >= todayKey ? null : key);
  };

  const { budget, steps, syncedAt } = useCalorieBudget(dayParam, totals.calories);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.dayBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Día anterior"
            onPress={() => shiftDay(-1)}
            style={styles.dayArrow}>
            <Ionicons name="chevron-back" size={20} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.dayCenter}>
            <Text style={styles.dayLabel}>
              {isToday ? 'Hoy' : formatLongDate(day.getTime())}
            </Text>
            {!isToday && (
              <Pressable accessibilityRole="button" onPress={() => pickDay(null)} hitSlop={8}>
                <Text style={styles.todayLink}>Volver a hoy</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Día siguiente"
            onPress={() => shiftDay(1)}
            disabled={isToday}
            style={[styles.dayArrow, isToday && styles.dayArrowDisabled]}>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        <Card>
          {budget ? (
            <CalorieBudgetView
              budget={budget}
              steps={steps}
              isToday={isToday}
              syncedAt={syncedAt}
            />
          ) : (
            <>
              <Text style={styles.totalLabel}>Consumido</Text>
              <View style={styles.totalRow}>
                <Text style={styles.totalValue}>{formatKcal(totals.calories)}</Text>
                <Text style={styles.totalUnit}>kcal</Text>
              </View>
              <Text style={styles.balanceCaption}>
                Registra tu peso para calcular tu meta de calorías del día
              </Text>
            </>
          )}

          <View style={styles.divider} />
          <MacroBreakdown totals={totals} />
        </Card>

        {MEAL_ORDER.map((meal) => (
          <MealSection
            key={meal}
            meal={meal}
            logs={logs.filter((log) => log.mealType === meal)}
            onSelect={(logId) => router.push(`/food/${logId}`)}
            onAdd={() => openAddFood(meal)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/** Countable food reads as a count; everything else keeps its weight. */
function describePortion(log: FoodLog): string | null {
  const pieces = piecesOf(log);
  if (pieces != null) return formatPieces(pieces);
  if (log.quantity == null) return null;
  return `${Math.round(log.quantity)} ${UNIT_LABELS[log.quantityUnit]}`;
}

/** Always rendered, even with nothing logged, so the day reads as a checklist. */
function MealSection({
  meal,
  logs,
  onSelect,
  onAdd,
}: {
  meal: MealType;
  logs: FoodLog[];
  onSelect: (logId: string) => void;
  onAdd: () => void;
}) {
  const subtotal = logs.reduce((sum, log) => sum + wholeKcal(log.calories), 0);

  return (
    <Card
      title={MEAL_LABELS[meal]}
      subtitle={logs.length > 0 ? `${formatKcal(subtotal)} kcal` : 'Sin registrar'}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Agregar a ${MEAL_LABELS[meal]}`}
          onPress={onAdd}
          // Extends the touch target past the visible pill so it never needs aiming.
          hitSlop={12}
          style={({ pressed }) => [styles.mealAdd, pressed && styles.entryPressed]}>
          <Ionicons name="add" size={26} color={colors.accent} />
        </Pressable>
      }>
      {logs.length === 0 ? (
        <Text style={styles.mealEmpty}>Nada en este tiempo de comida.</Text>
      ) : (
        <View style={styles.entries}>
          {logs.map((log) => (
            <Pressable
              key={log.logId}
              accessibilityRole="button"
              accessibilityLabel={`Editar ${log.foodName}`}
              onPress={() => onSelect(log.logId)}
              style={({ pressed }) => [styles.entry, pressed && styles.entryPressed]}>
              <View style={styles.entryText}>
                <Text style={styles.entryName} numberOfLines={1}>
                  {log.foodName}
                </Text>
                <Text style={styles.entryMeta} numberOfLines={1}>
                  {[log.brand, describePortion(log)].filter(Boolean).join(' · ') ||
                    'Entrada manual'}
                </Text>
              </View>
              <Text style={styles.entryKcal}>{formatKcal(log.calories)}</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  dayBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayArrow: {
    padding: spacing.sm,
  },
  dayArrowDisabled: {
    opacity: 0.3,
  },
  dayCenter: {
    alignItems: 'center',
    gap: 2,
  },
  dayLabel: {
    ...typography.title,
    color: colors.textPrimary,
  },
  todayLink: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: '600',
  },
  totalLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  totalValue: {
    ...typography.display,
    color: colors.textPrimary,
  },
  totalUnit: {
    ...typography.heading,
    color: colors.textMuted,
  },
  balanceCaption: {
    ...typography.caption,
    color: colors.textMuted,
  },
  mealAdd: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealEmpty: {
    ...typography.caption,
    color: colors.textMuted,
  },
  entries: {
    gap: spacing.md,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  entryPressed: {
    opacity: 0.6,
  },
  entryText: {
    flex: 1,
    gap: 1,
  },
  entryName: {
    ...typography.body,
    color: colors.textPrimary,
  },
  entryMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  entryKcal: {
    ...typography.label,
    color: colors.textPrimary,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
});
