import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { BodyMeasurement, MeasurementDraft } from '@/domain/entities/measurement';
import { Button } from '@/presentation/components/Button';
import { DateTimeField } from '@/presentation/components/DateTimeField';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { parseDecimal } from '@/presentation/utils/format';

interface MeasurementFormProps {
  initial?: BodyMeasurement | null;
  submitLabel: string;
  onSubmit: (draft: MeasurementDraft) => Promise<void>;
  onDelete?: () => void;
}

/** Which of the two fat fields the user typed last; the other one follows it. */
type FatSource = 'kg' | 'pct' | null;

function initialText(value: number | null | undefined): string {
  return value == null ? '' : String(value);
}

function round1(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

export function MeasurementForm({
  initial,
  submitLabel,
  onSubmit,
  onDelete,
}: MeasurementFormProps) {
  const [recordedAt, setRecordedAt] = useState(() => initial?.recordedAt ?? Date.now());
  const [weight, setWeight] = useState(initialText(initial?.weightKg));
  const [fatKg, setFatKg] = useState(initialText(initial?.fatMassKg));
  const [fatPct, setFatPct] = useState(initialText(initial?.bodyFatPct));
  const [muscle, setMuscle] = useState(initialText(initial?.skeletalMuscleKg));
  const [water, setWater] = useState(initialText(initial?.bodyWaterKg));
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [fatSource, setFatSource] = useState<FatSource>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Fat mass and fat percentage are the same measurement in two units, so typing
  // either one fills the other as long as the weight is known.
  const handleWeightChange = (text: string) => {
    setWeight(text);
    const kg = parseDecimal(text);
    if (kg == null || kg <= 0) return;

    if (fatSource === 'kg') {
      const fat = parseDecimal(fatKg);
      if (fat != null) setFatPct(round1((fat / kg) * 100));
    } else if (fatSource === 'pct') {
      const pct = parseDecimal(fatPct);
      if (pct != null) setFatKg(round1((kg * pct) / 100));
    }
  };

  const handleFatKgChange = (text: string) => {
    setFatKg(text);
    setFatSource('kg');

    const kg = parseDecimal(weight);
    const fat = parseDecimal(text);
    if (fat == null) setFatPct('');
    else if (kg != null && kg > 0) setFatPct(round1((fat / kg) * 100));
  };

  const handleFatPctChange = (text: string) => {
    setFatPct(text);
    setFatSource('pct');

    const kg = parseDecimal(weight);
    const pct = parseDecimal(text);
    if (pct == null) setFatKg('');
    else if (kg != null && kg > 0) setFatKg(round1((kg * pct) / 100));
  };

  const handleSubmit = async () => {
    const weightKg = parseDecimal(weight);
    const fatMassKg = parseDecimal(fatKg);
    const bodyFatPct = parseDecimal(fatPct);
    const skeletalMuscleKg = parseDecimal(muscle);
    const bodyWaterKg = parseDecimal(water);

    const nextErrors: Record<string, string> = {};
    if (weightKg == null) nextErrors.weight = 'Ingresa tu peso';
    else if (weightKg <= 0 || weightKg > 500) nextErrors.weight = 'Debe estar entre 0 y 500 kg';

    if (bodyFatPct != null && (bodyFatPct < 0 || bodyFatPct > 100)) {
      nextErrors.fatPct = 'Debe estar entre 0 y 100 %';
    }
    if (fatMassKg != null && weightKg != null && fatMassKg > weightKg) {
      nextErrors.fatKg = 'No puede superar el peso total';
    }
    if (skeletalMuscleKg != null && weightKg != null && skeletalMuscleKg > weightKg) {
      nextErrors.muscle = 'No puede superar el peso total';
    }
    if (bodyWaterKg != null && weightKg != null && bodyWaterKg > weightKg) {
      nextErrors.water = 'No puede superar el peso total';
    }
    if (
      skeletalMuscleKg != null &&
      fatMassKg != null &&
      weightKg != null &&
      skeletalMuscleKg + fatMassKg > weightKg
    ) {
      nextErrors.muscle = 'Músculo y grasa juntos superan el peso total';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || weightKg == null) return;

    setSubmitting(true);
    try {
      await onSubmit({
        recordedAt,
        weightKg,
        fatMassKg,
        bodyFatPct,
        skeletalMuscleKg,
        bodyWaterKg,
        // Not captured by hand; preserved so editing an imported reading keeps it.
        boneMassKg: initial?.boneMassKg ?? null,
        notes: notes.trim() === '' ? null : notes.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const leanPreview = previewLeanMass(weight, fatKg);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <DateTimeField label="Fecha y hora" value={recordedAt} onChange={setRecordedAt} />

        <TextField
          label="Peso"
          value={weight}
          onChangeText={handleWeightChange}
          keyboardType="decimal-pad"
          placeholder="0.0"
          unit="kg"
          error={errors.weight}
        />

        <View style={styles.row}>
          <TextField
            style={styles.flex}
            label="Masa grasa"
            value={fatKg}
            onChangeText={handleFatKgChange}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="kg"
            optional
            error={errors.fatKg}
          />
          <TextField
            style={styles.flex}
            label="Grasa corporal"
            value={fatPct}
            onChangeText={handleFatPctChange}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="%"
            optional
            error={errors.fatPct}
          />
        </View>

        <Text style={styles.helper}>
          Captura cualquiera de los dos y el otro se calcula solo.
          {leanPreview ? ` Masa magra: ${leanPreview} kg.` : ''}
        </Text>

        <View style={styles.row}>
          <TextField
            style={styles.flex}
            label="Músculo esquelético"
            value={muscle}
            onChangeText={setMuscle}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="kg"
            optional
            error={errors.muscle}
          />
          <TextField
            style={styles.flex}
            label="Agua corporal"
            value={water}
            onChangeText={setWater}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="kg"
            optional
            error={errors.water}
          />
        </View>

        <TextField
          label="Notas"
          value={notes}
          onChangeText={setNotes}
          placeholder="Ayuno, después de entrenar, ropa ligera…"
          multiline
          optional
        />

        <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />

        {onDelete && <Button label="Eliminar medición" variant="danger" onPress={onDelete} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function previewLeanMass(weight: string, fatKg: string): string | null {
  const kg = parseDecimal(weight);
  const fat = parseDecimal(fatKg);
  if (kg == null || fat == null || fat > kg) return null;
  return round1(kg - fat);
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
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: -spacing.sm,
  },
});
