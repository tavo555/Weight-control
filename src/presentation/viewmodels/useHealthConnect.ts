import { useCallback, useEffect, useState } from 'react';

import type { HealthImportState } from '@/data/local/healthImportStore';
import type { ActivityStatus, HealthAvailability, HealthRecordKind } from '@/domain/health/ports';
import { importHealthData, type HealthImportResult } from '@/domain/usecases/importHealthData';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

/** How far back each import reaches. Upserts make the overlap harmless. */
const IMPORT_WINDOW_DAYS = 30;

export interface HealthConnectViewModel {
  availability: HealthAvailability;
  grantedKinds: HealthRecordKind[];
  /** What Samsung Health lets the app read directly; null while it is being checked. */
  watch: ActivityStatus | null;
  state: HealthImportState;
  lastResult: HealthImportResult | null;
  busy: boolean;
  connect: () => Promise<void>;
  /** Asks Samsung Health for activity and body composition, and imports right away when it says yes. */
  connectWatch: () => Promise<void>;
  importNow: () => Promise<void>;
  openSettings: () => void;
}

export function useHealthConnect(): HealthConnectViewModel {
  const { health, activity, healthStore, measurements, energyLogs } = useAppData();
  const { profile } = useProfile();

  const [availability, setAvailability] = useState<HealthAvailability>('UNAVAILABLE');
  const [grantedKinds, setGrantedKinds] = useState<HealthRecordKind[]>([]);
  const [watch, setWatch] = useState<ActivityStatus | null>(null);
  const [state, setState] = useState<HealthImportState>({
    lastImportedAt: null,
    lastError: null,
  });
  const [lastResult, setLastResult] = useState<HealthImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const [status, granted, persisted] = await Promise.all([
        health.checkAvailability(),
        health.getGrantedKinds(),
        healthStore.read(),
      ]);
      if (cancelled) return;
      setAvailability(status);
      setGrantedKinds(granted);
      setState(persisted);
    })();
    // Apart: Samsung Health can take seconds to start up, and the Health Connect
    // part of the card, with its import button, does not depend on it.
    void activity.status().then((watchStatus) => {
      if (!cancelled) setWatch(watchStatus);
    });

    return () => {
      cancelled = true;
    };
  }, [health, activity, healthStore]);

  const runImport = useCallback(async () => {
    if (!profile) return;

    setBusy(true);
    try {
      // When it started, so the automatic import counts whatever arrives meanwhile as new.
      const startedAt = Date.now();
      const result = await importHealthData(
        { source: health, activity, measurements, energy: energyLogs },
        profile.profileId,
        IMPORT_WINDOW_DAYS,
        startedAt
      );
      const next: HealthImportState = { lastImportedAt: startedAt, lastError: null };
      await healthStore.write(next);
      setState(next);
      setLastResult(result);
    } catch (error) {
      const next: HealthImportState = {
        lastImportedAt: state.lastImportedAt,
        lastError: error instanceof Error ? error.message : String(error),
      };
      await healthStore.write(next);
      setState(next);
    } finally {
      setBusy(false);
    }
  }, [profile, health, activity, measurements, energyLogs, healthStore, state.lastImportedAt]);

  const connect = useCallback(async () => {
    setBusy(true);
    try {
      const granted = await health.requestAccess();
      setGrantedKinds(granted);
      if (granted.length > 0) await runImport();
    } finally {
      setBusy(false);
    }
  }, [health, runImport]);

  const connectWatch = useCallback(async () => {
    setBusy(true);
    try {
      const status = await activity.requestAccess();
      setWatch(status);
      if (status.access === 'GRANTED') await runImport();
    } finally {
      setBusy(false);
    }
  }, [activity, runImport]);

  const openSettings = useCallback(() => health.openSettings(), [health]);

  return {
    availability,
    grantedKinds,
    watch,
    state,
    lastResult,
    busy,
    connect,
    connectWatch,
    importNow: runImport,
    openSettings,
  };
}
