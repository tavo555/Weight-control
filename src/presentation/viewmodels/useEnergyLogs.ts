import { useEffect, useState } from 'react';

import { localDayKey, type DailyEnergy } from '@/domain/entities/energy';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

const MS_PER_DAY = 86_400_000;

export function useEnergyLogs(days: number = 30): DailyEnergy[] {
  const { energyLogs, revision } = useAppData();
  const { profile } = useProfile();
  const [entries, setEntries] = useState<DailyEnergy[]>([]);

  useEffect(() => {
    if (!profile) return;

    let cancelled = false;
    const sinceDay = localDayKey(Date.now() - days * MS_PER_DAY);
    energyLogs.listByProfile(profile.profileId, sinceDay).then((rows) => {
      if (!cancelled) setEntries(rows);
    });

    return () => {
      cancelled = true;
    };
  }, [energyLogs, profile, revision, days]);

  return profile ? entries : [];
}
