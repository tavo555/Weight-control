import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CustomFood, CustomFoodDraft } from '@/domain/entities/customFood';
import { UNIT_LABELS, type FoodUnit } from '@/domain/food/ports';
import { Button } from '@/presentation/components/Button';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { formatKcal, parseDecimal } from '@/presentation/utils/format';

interface CustomFoodFormProps {
  initial?: CustomFood;
  submitLabel: string;
  onSubmit: (draft: CustomFoodDraft) => Promise<void>;
  onDelete?: () => void;
}

type Field = 'name' | 'quantity' | 'calories' | 'protein' | 'carbs' | 'fat' | 'piece';

function initialText(value: number | null | undefined): string {
  return value == null ? '' : String(Math.round(value * 100) / 100);
}

/** The figures of one portion as the label prints them; the app scales them to what is eaten. */
export function CustomFoodForm({ initial, submitLabel, onSubmit, onDelete }: CustomFoodFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [unit, setUnit] = useState<FoodUnit>(initial?.unit ?? 'g');
  const [quantity, setQuantity] = useState(initialText(initial?.quantity ?? 100));
  const [calories, setCalories] = useState(initialText(initial?.calories));
  const [protein, setProtein] = useState(initialText(initial?.proteinG));
  const [carbs, setCarbs] = useState(initialText(initial?.carbsG));
  const [fat, setFat] = useState(initialText(initial?.fatG));
  const [piece, setPiece] = useState(initialText(initial?.gramsPerPiece));

  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const unitLabel = UNIT_LABELS[unit];
  const portion = parseDecimal(quantity);
  const kcal = parseDecimal(calories);
  const per100 =
    portion != null && portion > 0 && portion !== 100 && kcal != null && kcal >= 0
      ? `Son ${formatKcal((kcal / portion) * 100)} kcal por 100 ${unitLabel}`
      : undefined;

  const handleSubmit = async () => {
    // Pieces are counted in grams only, the way the rest of the app reads them.
    const pieceWeight = unit === 'g' ? parseDecimal(piece) : null;
    const typed = { protein, carbs, fat };
    const macros = {
      protein: parseDecimal(protein),
      carbs: parseDecimal(carbs),
      fat: parseDecimal(fat),
    };

    const nextErrors: Partial<Record<Field, string>> = {};
    if (name.trim() === '') nextErrors.name = 'Ponle un nombre para encontrarlo después';
    if (portion == null || portion <= 0) nextErrors.quantity = 'Escribe la porción de la etiqueta';
    if (kcal == null || kcal < 0) nextErrors.calories = 'Escribe las calorías de esa porción';
    for (const field of ['protein', 'carbs', 'fat'] as const) {
      const value = macros[field];
      if (typed[field].trim() !== '' && (value == null || value < 0)) {
        nextErrors[field] = 'Revisa el número';
      }
    }
    if (unit === 'g' && piece.trim() !== '' && (pieceWeight == null || pieceWeight <= 0)) {
      nextErrors.piece = 'Debe ser mayor que cero';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || portion == null || kcal == null) return;

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        brand: brand.trim() || null,
        quantity: portion,
        unit,
        gramsPerPiece: pieceWeight != null && pieceWeight > 0 ? pieceWeight : null,
        calories: kcal,
        proteinG: macros.protein,
        carbsG: macros.carbs,
        fatG: macros.fat,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.helper}>
          Copia los datos de la etiqueta. Al agregarlo a una comida, las calorías y los macros se
          ajustan a la cantidad que comas.
        </Text>

        <TextField
          label="Nombre"
          value={name}
          onChangeText={setName}
          placeholder="Yogur griego natural"
          error={errors.name}
        />
        <TextField
          label="Marca"
          value={brand}
          onChangeText={setBrand}
          placeholder="La que dice el empaque"
          optional
        />

        <View style={styles.group}>
          <Text style={styles.label}>Se mide en</Text>
          <SegmentedControl
            options={[
              { value: 'g', label: 'Gramos' },
              { value: 'ml', label: 'Mililitros' },
            ]}
            value={unit}
            onChange={setUnit}
          />
        </View>

        <TextField
          label="Porción de la etiqueta"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="decimal-pad"
          unit={unitLabel}
          hint={`La que usa la tabla de la etiqueta: 100 ${unitLabel} o una porción`}
          error={errors.quantity}
        />
        <TextField
          label="Calorías de esa porción"
          value={calories}
          onChangeText={setCalories}
          keyboardType="decimal-pad"
          unit="kcal"
          hint={per100}
          error={errors.calories}
        />

        <View style={styles.group}>
          <View style={styles.row}>
            <TextField
              style={styles.flex}
              label="Proteína"
              value={protein}
              onChangeText={setProtein}
              keyboardType="decimal-pad"
              unit="g"
              error={errors.protein}
            />
            <TextField
              style={styles.flex}
              label="Carbos"
              value={carbs}
              onChangeText={setCarbs}
              keyboardType="decimal-pad"
              unit="g"
              error={errors.carbs}
            />
            <TextField
              style={styles.flex}
              label="Grasa"
              value={fat}
              onChangeText={setFat}
              keyboardType="decimal-pad"
              unit="g"
              error={errors.fat}
            />
          </View>
          <Text style={styles.hint}>De la misma porción. Puedes dejarlos vacíos.</Text>
        </View>

        {unit === 'g' && (
          <TextField
            label="Peso de una pieza"
            value={piece}
            onChangeText={setPiece}
            keyboardType="decimal-pad"
            unit="g"
            optional
            hint="Para contarlo por piezas. Si la etiqueta dice 3 galletas (30 g), pon 10."
            error={errors.piece}
          />
        )}

        <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />
        {onDelete && <Button label="Borrar de Mis alimentos" variant="danger" onPress={onDelete} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  group: {
    gap: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
});
