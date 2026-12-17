import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { wholeKcal } from '@/domain/entities/energy';
import {
  MEAL_LABELS,
  MEAL_ORDER,
  caloriesPer100,
  type FoodLog,
  type MealType,
} from '@/domain/entities/foodLog';
import { UNIT_LABELS } from '@/domain/food/ports';
import { Button } from '@/presentation/components/Button';
import { Card } from '@/presentation/components/Card';
import { DateTimeField } from '@/presentation/components/DateTimeField';
import { EmptyState } from '@/presentation/components/EmptyState';
import { PortionField } from '@/presentation/components/PortionField';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { TextField } from '@/presentation/components/TextField';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatKcal, parseDecimal } from '@/presentation/utils/format';
import { useFoodLogs } from '@/presentation/viewmodels/useFoodLogs';

export default function EditFoodScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { foodLogs } = useAppData();
  const { editFood, removeFood } = useFoodLogs(new Date());

  const [log, setLog] = useState<FoodLog | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    foodLogs
      .getById(id)
      .then((found) => {
        if (!cancelled) setLog(found);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [foodLogs, id]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!log) {
    return (
      <EmptyState
        icon="help-circle-outline"
        title="Registro no encontrado"
        message="Es posible que se haya eliminado desde otra pantalla."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <EditForm
      log={log}
      onSave={async (draft) => {
        await editFood(log.logId, draft);
        router.back();
      }}
      onDelete={async () => {
        await removeFood(log.logId);
        router.back();
      }}
    />
  );
}

interface EditFormProps {
  log: FoodLog;
  onSave: (draft: Omit<FoodLog, 'logId' | 'profileId'>) => Promise<void>;
  onDelete: () => Promise<void>;
}

function EditForm({ log, onSave, onDelete }: EditFormProps) {
  const [meal, setMeal] = useState<MealType>(log.mealType);
  const [timestamp, setTimestamp] = useState(log.timestamp);
  const [amount, setAmount] = useState<number | null>(log.quantity);
  const [kcal, setKcal] = useState(String(wholeKcal(log.calories)));
  const [description, setDescription] = useState(log.description ?? '');
  const [saving, setSaving] = useState(false);

  const unitLabel = UNIT_LABELS[log.quantityUnit];

  // When the original entry recorded a portion, its per-100 density is known, so
  // changing the amount rescales everything instead of asking for calories again.
  const density = caloriesPer100(log);
  const quantity = amount;

  const calories =
    density != null && quantity != null ? (density * quantity) / 100 : (parseDecimal(kcal) ?? 0);

  const scale = log.quantity != null && quantity != null ? quantity / log.quantity : 1;
  const scaled = (value: number | null) => (value == null ? null : value * scale);

  const save = async () => {
    if (!(calories >= 0)) return;

    setSaving(true);
    try {
      await onSave({
        timestamp,
        mealType: meal,
        foodName: log.foodName,
        brand: log.brand,
        quantity,
        quantityUnit: log.quantityUnit,
        gramsPerPiece: log.gramsPerPiece,
        calories,
        proteinG: scaled(log.proteinG),
        carbsG: scaled(log.carbsG),
        fatG: scaled(log.fatG),
        sourceType: log.sourceType,
        externalId: log.externalId,
        photoUri: log.photoUri,
        description: description.trim() || null,
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(`¿Eliminar ${log.foodName}?`)) void onDelete();
      return;
    }
    void onDelete();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      {log.photoUri && (
        <Image source={{ uri: log.photoUri }} style={styles.photo} contentFit="cover" />
      )}

      <Card title={log.foodName} subtitle={log.brand ?? 'Entrada manual'}>
        <View style={styles.summary}>
          <Text style={styles.calories}>{formatKcal(calories)}</Text>
          <Text style={styles.caloriesUnit}>kcal</Text>
        </View>
        {density != null && (
          <Text style={styles.density}>
            {formatKcal(density)} kcal por 100 {unitLabel}
          </Text>
        )}
      </Card>

      <SegmentedControl
        options={MEAL_ORDER.map((value) => ({ value, label: MEAL_LABELS[value] }))}
        value={meal}
        onChange={setMeal}
      />

      {density != null ? (
        <PortionField
          amount={amount}
          unit={log.quantityUnit}
          gramsPerPiece={log.gramsPerPiece}
          onChange={setAmount}
          hint="Las calorías y los macros se recalculan solos"
        />
      ) : (
        <TextField
          label="Calorías"
          value={kcal}
          onChangeText={setKcal}
          keyboardType="decimal-pad"
          unit="kcal"
          hint="Esta entrada no guardó una porción, así que se edita el total"
        />
      )}

      <TextField
        label="Descripción"
        value={description}
        onChangeText={setDescription}
        placeholder="Cómo estaba preparado, con qué lo acompañaste…"
        multiline
        optional
      />

      <DateTimeField label="Fecha y hora" value={timestamp} onChange={setTimestamp} />

      <Button label="Guardar cambios" onPress={save} loading={saving} />
      <Button label="Eliminar del registro" variant="danger" onPress={confirmDelete} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  calories: {
    ...typography.display,
    color: colors.textPrimary,
  },
  caloriesUnit: {
    ...typography.heading,
    color: colors.textMuted,
  },
  density: {
    ...typography.caption,
    color: colors.textMuted,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
  },
});
