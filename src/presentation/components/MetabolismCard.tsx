import { StyleSheet, Text } from 'react-native';

import type { BodyMeasurement } from '@/domain/entities/measurement';
import { leanMassOf } from '@/domain/entities/measurement';
import type { CalorieBudget } from '@/domain/usecases/calorieBudget';
import { BMR_METHOD_LABELS } from '@/domain/usecases/energyMetrics';
import type { ObservedMaintenance } from '@/domain/usecases/observedMaintenance';
import { CalorieBudgetView } from '@/presentation/components/CalorieBudgetView';
import { Card } from '@/presentation/components/Card';
import { ObservedMaintenanceView } from '@/presentation/components/ObservedMaintenanceView';
import { colors, radius, spacing, typography } from '@/presentation/theme';

interface MetabolismCardProps {
  latest: BodyMeasurement;
  budget: CalorieBudget;
  steps: number | null;
  syncedAt: number | null;
  observed: ObservedMaintenance;
}

export function MetabolismCard({ latest, budget, steps, syncedAt, observed }: MetabolismCardProps) {
  const usesLeanMass = leanMassOf(latest) != null;

  return (
    <Card title="Calorías de hoy" subtitle="Tu meta según lo que gastas y hacia dónde vas">
      <CalorieBudgetView budget={budget} steps={steps} isToday syncedAt={syncedAt} />
      <Text style={styles.note}>
        {usesLeanMass
          ? `El gasto en reposo usa ${BMR_METHOD_LABELS.KATCH_MCARDLE}, con tu masa magra medida: más fiel que estimarlo solo con peso y estatura.`
          : `El gasto en reposo usa ${BMR_METHOD_LABELS.MIFFLIN_ST_JEOR} (peso, estatura, edad y sexo). Con una medición de grasa corporal se vuelve más preciso.`}
      </Text>
      <ObservedMaintenanceView observed={observed} />
    </Card>
  );
}

const styles = StyleSheet.create({
  note: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
    lineHeight: 17,
  },
});
