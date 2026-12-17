import { useRouter } from 'expo-router';

import type { MeasurementDraft } from '@/domain/entities/measurement';
import { MeasurementForm } from '@/presentation/components/MeasurementForm';
import { useMeasurements } from '@/presentation/viewmodels/useMeasurements';

export default function NewMeasurementScreen() {
  const router = useRouter();
  const { addMeasurement } = useMeasurements();

  const handleSubmit = async (draft: MeasurementDraft) => {
    await addMeasurement(draft);
    router.back();
  };

  return <MeasurementForm submitLabel="Guardar medición" onSubmit={handleSubmit} />;
}
