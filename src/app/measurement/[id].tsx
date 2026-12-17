import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, View } from 'react-native';

import type { BodyMeasurement, MeasurementDraft } from '@/domain/entities/measurement';
import { EmptyState } from '@/presentation/components/EmptyState';
import { MeasurementForm } from '@/presentation/components/MeasurementForm';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { colors } from '@/presentation/theme';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';

export default function EditMeasurementScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { measurements: repository } = useAppData();
  const { editMeasurement, deleteMeasurement } = useMeasurements();

  const [measurement, setMeasurement] = useState<BodyMeasurement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    repository
      .getById(id)
      .then((result) => {
        if (!cancelled) setMeasurement(result);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repository, id]);

  const handleSubmit = async (draft: MeasurementDraft) => {
    await editMeasurement(id, draft);
    router.back();
  };

  const handleDelete = () => {
    const remove = async () => {
      await deleteMeasurement(id);
      router.back();
    };

    // `Alert` is a no-op on web, so confirm through the DOM there instead.
    if (Platform.OS === 'web') {
      if (window.confirm('¿Eliminar esta medición?')) void remove();
      return;
    }

    Alert.alert('Eliminar medición', 'Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void remove() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!measurement) {
    return (
      <EmptyState
        icon="help-circle-outline"
        title="Medición no encontrada"
        message="Es posible que se haya eliminado desde otra pantalla."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  return (
    <MeasurementForm
      initial={measurement}
      submitLabel="Guardar cambios"
      onSubmit={handleSubmit}
      onDelete={handleDelete}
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
