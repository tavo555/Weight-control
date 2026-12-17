import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { Gender, ProfileDraft, UserProfile } from '@/domain/entities/profile';
import {
  DEFICIT_CHOICES,
  MIN_DEFICIT_PCT,
  resolvePlan,
  type PlanInputs,
} from '@/domain/usecases/calorieBudget';
import { Button } from '@/presentation/components/Button';
import { DateTimeField } from '@/presentation/components/DateTimeField';
import { GoalPlanPreview } from '@/presentation/components/GoalPlanPreview';
import { SegmentedControl } from '@/presentation/components/SegmentedControl';
import { TextField } from '@/presentation/components/TextField';
import { colors, radius, spacing, typography } from '@/presentation/theme';
import { fromIsoDate, toIsoDate } from '@/presentation/utils/date';
import { parseDecimal } from '@/presentation/utils/format';

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'FEMALE', label: 'Mujer' },
  { value: 'MALE', label: 'Hombre' },
  { value: 'OTHER', label: 'Otro' },
];

type DeficitChoice = 'auto' | `${(typeof DEFICIT_CHOICES)[number]}`;

/** Sensible default so the birth-date picker does not open on today's date. */
function defaultBirthDate(): number {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 30);
  return date.getTime();
}

/** Three months out: a pace most people can hold. */
function defaultGoalDate(): number {
  const date = new Date();
  date.setMonth(date.getMonth() + 3);
  return date.getTime();
}

interface ProfileFormProps {
  initial?: UserProfile | null;
  submitLabel: string;
  onSubmit: (draft: ProfileDraft) => Promise<void>;
  /** Today's trend and usual burn; without them the plan cannot be previewed yet. */
  planInputs?: PlanInputs | null;
}

export function ProfileForm({ initial, submitLabel, onSubmit, planInputs }: ProfileFormProps) {
  const [displayName, setDisplayName] = useState(initial?.displayName ?? '');
  const [heightCm, setHeightCm] = useState(
    initial?.heightCm != null ? String(initial.heightCm) : ''
  );
  const [gender, setGender] = useState<Gender>(initial?.gender ?? 'OTHER');
  const [birthDate, setBirthDate] = useState(() =>
    initial?.dateOfBirth ? fromIsoDate(initial.dateOfBirth).getTime() : defaultBirthDate()
  );
  const [goalWeight, setGoalWeight] = useState(
    initial?.goalWeightKg != null ? String(initial.goalWeightKg) : ''
  );
  const [goalFat, setGoalFat] = useState(
    initial?.goalBodyFatPct != null ? String(initial.goalBodyFatPct) : ''
  );
  const [goalDate, setGoalDate] = useState<number | null>(() =>
    initial?.goalDate ? fromIsoDate(initial.goalDate).getTime() : null
  );
  const [deficitChoice, setDeficitChoice] = useState<DeficitChoice>(() => {
    const fixed = initial?.deficitPct;
    const match = DEFICIT_CHOICES.find((choice) => choice === fixed);
    return match != null ? (String(match) as DeficitChoice) : 'auto';
  });
  const [todayIso] = useState(() => toIsoDate(new Date()));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const goalDateIso = goalDate != null ? toIsoDate(new Date(goalDate)) : null;
  const deficitPct = deficitChoice === 'auto' ? null : Number(deficitChoice);
  const goalWeightKg = parseDecimal(goalWeight);
  const goalBodyFatPct = parseDecimal(goalFat);

  const plan = resolvePlan(
    { goalWeightKg, goalBodyFatPct, goalDate: goalDateIso, deficitPct, gender },
    planInputs ?? {
      today: todayIso,
      basalKcal: null,
      usualBurnKcal: null,
      currentWeightKg: null,
      currentBodyFatPct: null,
    }
  );
  const hasInputs = planInputs?.usualBurnKcal != null;
  const showDeficit = plan.goal != null && (plan.direction === 'LOSE' || !hasInputs);
  const requiredPct = plan.deficit?.requiredPct ?? null;
  const maxSafePct = plan.deficit?.maxSafePct ?? null;
  const suggestedPct =
    requiredPct != null && maxSafePct != null
      ? Math.min(Math.max(MIN_DEFICIT_PCT, requiredPct), maxSafePct)
      : null;
  const deficitChoices = DEFICIT_CHOICES.filter(
    (choice) =>
      maxSafePct == null || choice <= maxSafePct + 0.01 || String(choice) === deficitChoice
  );

  const handleSubmit = async () => {
    const height = parseDecimal(heightCm);

    const nextErrors: Record<string, string> = {};
    if (displayName.trim() === '') nextErrors.displayName = 'Ingresa tu nombre';
    if (height == null) nextErrors.heightCm = 'Ingresa tu estatura';
    else if (height < 80 || height > 250) nextErrors.heightCm = 'Debe estar entre 80 y 250 cm';
    if (goalWeightKg != null && (goalWeightKg < 30 || goalWeightKg > 300)) {
      nextErrors.goalWeight = 'Debe estar entre 30 y 300 kg';
    }
    if (goalBodyFatPct != null && (goalBodyFatPct < 3 || goalBodyFatPct > 60)) {
      nextErrors.goalFat = 'Debe estar entre 3 y 60 %';
    }
    if (goalDateIso != null && goalDateIso <= (planInputs?.today ?? todayIso)) {
      nextErrors.goalDate = 'Elige una fecha a partir de mañana';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || height == null) return;

    setSubmitting(true);
    try {
      await onSubmit({
        displayName: displayName.trim(),
        heightCm: height,
        gender,
        dateOfBirth: toIsoDate(new Date(birthDate)),
        goalWeightKg,
        goalBodyFatPct,
        goalDate: goalDateIso,
        deficitPct,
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
        <TextField
          label="Nombre"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="¿Cómo te llamas?"
          autoCapitalize="words"
          error={errors.displayName}
        />

        <TextField
          label="Estatura"
          value={heightCm}
          onChangeText={setHeightCm}
          placeholder="170"
          keyboardType="decimal-pad"
          unit="cm"
          hint="Se usa para calcular tu IMC"
          error={errors.heightCm}
        />

        <SegmentedControl options={GENDER_OPTIONS} value={gender} onChange={setGender} />

        <DateTimeField
          label="Fecha de nacimiento"
          value={birthDate}
          onChange={setBirthDate}
          showTime={false}
        />

        <Text style={styles.section}>Meta</Text>

        <View style={styles.row}>
          <TextField
            style={styles.flex}
            label="Meta de peso"
            value={goalWeight}
            onChangeText={setGoalWeight}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="kg"
            optional
            error={errors.goalWeight}
          />
          <TextField
            style={styles.flex}
            label="Meta de grasa"
            value={goalFat}
            onChangeText={setGoalFat}
            keyboardType="decimal-pad"
            placeholder="0.0"
            unit="%"
            optional
            error={errors.goalFat}
          />
        </View>
        <Text style={styles.helper}>
          Usa una de las dos; si llenas ambas, manda el peso. La de grasa es tu porcentaje de grasa
          corporal deseado (por ejemplo 18 %), no un peso.
        </Text>

        {goalDate != null ? (
          <View style={styles.dateBlock}>
            <DateTimeField
              label="¿Para cuándo?"
              value={goalDate}
              onChange={setGoalDate}
              showTime={false}
              range="future"
            />
            {errors.goalDate && <Text style={styles.error}>{errors.goalDate}</Text>}
            <Pressable
              accessibilityRole="button"
              onPress={() => setGoalDate(null)}
              hitSlop={8}
              style={styles.link}>
              <Text style={styles.linkText}>Quitar fecha</Text>
            </Pressable>
          </View>
        ) : (
          <Button
            label="Elegir fecha para tu meta"
            icon="calendar-outline"
            variant="secondary"
            onPress={() => setGoalDate(defaultGoalDate())}
          />
        )}

        {showDeficit && (
          <View style={styles.dateBlock}>
            <Text style={styles.label}>Déficit diario</Text>
            <SegmentedControl
              scrollable
              value={deficitChoice}
              onChange={setDeficitChoice}
              options={[
                {
                  value: 'auto',
                  label: suggestedPct != null ? `Sugerido ${Math.round(suggestedPct)} %` : 'Automático',
                },
                ...deficitChoices.map((choice) => ({
                  value: String(choice) as DeficitChoice,
                  label: `${choice} %`,
                })),
              ]}
            />
          </View>
        )}

        <GoalPlanPreview plan={plan} goalDate={goalDateIso} hasInputs={hasInputs} />

        <Button label={submitLabel} onPress={handleSubmit} loading={submitting} />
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
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  section: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
  },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: -spacing.sm,
  },
  dateBlock: {
    gap: spacing.sm,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
  },
  link: {
    alignSelf: 'flex-start',
  },
  linkText: {
    ...typography.label,
    color: colors.accent,
  },
});
