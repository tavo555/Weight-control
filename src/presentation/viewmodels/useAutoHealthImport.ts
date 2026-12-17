import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { importHealthData } from '@/domain/usecases/importHealthData';
import { useAppData } from '@/presentation/providers/AppDataProvider';
import { useProfile } from '@/presentation/viewmodels/useProfile';

/**
 * Switching between apps is frequent; re-reading Health Connect every time adds
 * nothing when the last import is only minutes old, unless a measurement
 * reached it since.
 */
const MIN_INTERVAL_MS = 5 * 60_000;

/**
 * While the app stays open, how often it asks about new measurements: the
 * watch's reach Health Connect a while after they are taken.
 */
const CHECK_INTERVAL_MS = 60_000;

/** A week covers any gap between visits; the manual import still reaches 30 days. */
const WINDOW_DAYS = 7;

/**
 * Pulls watch data whenever the app is opened or brought back to the front, and
 * while it stays open, so the daily ratings and the deficit never depend on
 * remembering to import and a new measurement shows up on its own.
 *
 * Failures stay silent: this runs unprompted, and the manual import in Settings
 * is where errors are shown.
 */
export function useAutoHealthImport(): void {
  const { health, activity, healthStore, measurements, energyLogs } = useAppData();
  const { profile } = useProfile();
  // Keyed on the id, not the object: the profile is re-read after every write,
  // and each of those would otherwise restart this effect.
  const profileId = profile?.profileId ?? null;
  const running = useRef(false);

  useEffect(() => {
    if (!profileId) return;

    const run = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const { lastImportedAt } = await healthStore.read();
        if (lastImportedAt != null && Date.now() - lastImportedAt < MIN_INTERVAL_MS) {
          if (!(await health.hasNewMeasurements(lastImportedAt))) return;
        }
        if ((await health.checkAvailability()) !== 'AVAILABLE') return;
        if ((await health.getGrantedKinds()).length === 0) return;

        // Anything Health Connect receives from here on counts as new.
        const startedAt = Date.now();
        await importHealthData(
          { source: health, activity, measurements, energy: energyLogs },
          profileId,
          WINDOW_DAYS,
          startedAt
        );
        await healthStore.write({ lastImportedAt: startedAt, lastError: null });
      } catch {
        // Surfaced by the manual import instead.
      } finally {
        running.current = false;
      }
    };

    let timer: ReturnType<typeof setInterval> | undefined;
    const follow = (status: AppStateStatus) => {
      clearInterval(timer);
      timer = undefined;
      if (status !== 'active') return;
      void run();
      timer = setInterval(() => void run(), CHECK_INTERVAL_MS);
    };

    follow('active');
    const subscription = AppState.addEventListener('change', follow);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [profileId, health, activity, healthStore, measurements, energyLogs]);
}
