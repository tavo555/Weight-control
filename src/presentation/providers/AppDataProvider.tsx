import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { createBackupStatusStore } from '@/data/local/backupStatusStore';
import { createBackupStore } from '@/data/local/backupStore';
import { createCustomFoodRepository } from '@/data/local/customFoodRepository';
import { createEnergyLogRepository } from '@/data/local/energyLogRepository';
import { createFoodLogRepository } from '@/data/local/foodLogRepository';
import { createHealthImportStore, type HealthImportStore } from '@/data/local/healthImportStore';
import { createMaintenanceRepository } from '@/data/local/maintenanceRepository';
import { createMeasurementRepository } from '@/data/local/measurementRepository';
import { MutationNotifier } from '@/data/local/mutationNotifier';
import { createProfileRepository } from '@/data/local/profileRepository';
import { createHealthConnectSource } from '@/data/health/healthConnectSource';
import { createSamsungHealthSource } from '@/data/health/samsungHealthSource';
import type { ActivityDataSource, HealthDataSource } from '@/domain/health/ports';
import type {
  CustomFoodRepository,
  EnergyLogRepository,
  FoodLogRepository,
  MaintenanceRepository,
  MeasurementRepository,
  ProfileRepository,
} from '@/domain/repositories';
import type { BackupStatusStore, LocalBackupStore } from '@/domain/sync/ports';

interface AppData {
  profiles: ProfileRepository;
  measurements: MeasurementRepository;
  foodLogs: FoodLogRepository;
  customFoods: CustomFoodRepository;
  energyLogs: EnergyLogRepository;
  maintenance: MaintenanceRepository;
  health: HealthDataSource;
  /** The watch's activity straight from Samsung Health, which Health Connect only gets in part. */
  activity: ActivityDataSource;
  healthStore: HealthImportStore;
  backup: LocalBackupStore;
  backupStatus: BackupStatusStore;
  /** Increments on every local write; screens use it to invalidate their reads. */
  revision: number;
}

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [revision, setRevision] = useState(0);

  const container = useMemo(() => {
    const notifier = new MutationNotifier();
    const backupStatus = createBackupStatusStore(db);

    // Flag the change before announcing it, so a screen that re-reads the backup
    // status on this notification already sees it.
    const onMutate = () => {
      void backupStatus
        .markChanged()
        .catch(() => undefined)
        .finally(() => notifier.emit());
    };

    return {
      profiles: createProfileRepository(db, onMutate),
      measurements: createMeasurementRepository(db, onMutate),
      foodLogs: createFoodLogRepository(db, onMutate),
      customFoods: createCustomFoodRepository(db, onMutate),
      energyLogs: createEnergyLogRepository(db, onMutate),
      maintenance: createMaintenanceRepository(db, onMutate),
      health: createHealthConnectSource(),
      activity: createSamsungHealthSource(),
      healthStore: createHealthImportStore(db, () => notifier.emit()),
      backup: createBackupStore(db, () => notifier.emit()),
      backupStatus,
      notifier,
    };
  }, [db]);

  useEffect(
    () => container.notifier.subscribe(() => setRevision((current) => current + 1)),
    [container]
  );

  const value: AppData = {
    profiles: container.profiles,
    measurements: container.measurements,
    foodLogs: container.foodLogs,
    customFoods: container.customFoods,
    energyLogs: container.energyLogs,
    maintenance: container.maintenance,
    health: container.health,
    activity: container.activity,
    healthStore: container.healthStore,
    backup: container.backup,
    backupStatus: container.backupStatus,
    revision,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside <AppDataProvider>');
  return value;
}
