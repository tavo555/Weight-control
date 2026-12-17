import { useCallback, useEffect, useState } from 'react';

import type { BodyMeasurement, MeasurementDraft } from '@/domain/entities/measurement';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

export interface MeasurementsViewModel {
  measurements: BodyMeasurement[];
  loading: boolean;
  addMeasurement: (draft: MeasurementDraft) => Promise<BodyMeasurement>;
  editMeasurement: (measurementId: string, draft: MeasurementDraft) => Promise<BodyMeasurement>;
  deleteMeasurement: (measurementId: string) => Promise<void>;
}

/** Ordered newest first, matching the `idx_measurements_profile_time` index. */
export function useMeasurements(): MeasurementsViewModel {
  const { measurements: repository, revision } = useAppData();
  const { profile } = useProfile();
  // Cached together with the profile it belongs to, so switching profiles never
  // shows the previous owner's rows while the new query is in flight.
  const [cache, setCache] = useState<{ profileId: string; rows: BodyMeasurement[] } | null>(null);

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    repository.listByProfile(profile.profileId).then((rows) => {
      if (!cancelled) setCache({ profileId: profile.profileId, rows });
    });

    return () => {
      cancelled = true;
    };
  }, [repository, profile, revision]);

  const isCurrent = profile != null && cache?.profileId === profile.profileId;
  const measurements = isCurrent ? cache.rows : [];
  const loading = profile != null && !isCurrent;

  const addMeasurement = useCallback(
    (draft: MeasurementDraft) => {
      if (!profile) throw new Error('Crea un perfil antes de registrar mediciones');
      return repository.create(profile.profileId, draft);
    },
    [repository, profile]
  );

  const editMeasurement = useCallback(
    (measurementId: string, draft: MeasurementDraft) => repository.update(measurementId, draft),
    [repository]
  );

  const deleteMeasurement = useCallback(
    (measurementId: string) => repository.remove(measurementId),
    [repository]
  );

  return { measurements, loading, addMeasurement, editMeasurement, deleteMeasurement };
}
