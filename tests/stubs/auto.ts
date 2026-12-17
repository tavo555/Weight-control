import type { HealthImportState } from '@/data/local/healthImportStore';
import type { ActivityStatus } from '@/domain/health/ports';

const WATCH_GRANTED: ActivityStatus = {
  access: 'GRANTED',
  bodyComposition: true,
  problem: null,
  detail: null,
};

/** The health hooks' world: what Health Connect and Samsung Health say, and what the app stored. */
export const auto = {
  store: { lastImportedAt: null, lastError: null } as HealthImportState,
  available: 'AVAILABLE' as 'AVAILABLE' | 'UNAVAILABLE',
  newMeasurements: false,
  /** Each import's start, as the window end it read up to. */
  imports: [] as number[],
  /** The `since` of each "anything new?" question. */
  checks: [] as number[],
  /** When set, every import waits on it before reading Health Connect. */
  gate: null as Promise<void> | null,
  /** When set, Samsung Health's answer to "what can the app read?". */
  watchStatus: null as Promise<ActivityStatus> | null,
  reset(store: Partial<HealthImportState> = {}) {
    auto.store = { lastImportedAt: null, lastError: null, ...store };
    auto.available = 'AVAILABLE';
    auto.newMeasurements = false;
    auto.imports = [];
    auto.checks = [];
    auto.gate = null;
    auto.watchStatus = null;
  },
};

const health = {
  checkAvailability: async () => auto.available,
  getGrantedKinds: async () => ['WEIGHT'],
  read: async (_since: number, until: number) => {
    auto.imports.push(until);
    if (auto.gate) await auto.gate;
    // An import takes a moment, so its start and its end are different times.
    await new Promise((resolve) => setTimeout(resolve, 3));
    return { measurements: [], energy: [], received: [] };
  },
  hasNewMeasurements: async (since: number) => {
    auto.checks.push(since);
    return auto.newMeasurements;
  },
  openSettings: () => undefined,
};

const activity = {
  status: () => auto.watchStatus ?? Promise.resolve(WATCH_GRANTED),
  requestAccess: async () => WATCH_GRANTED,
  readDaily: async () => null,
  readBodyComposition: async () => null,
};

const appData = {
  health,
  activity,
  measurements: {
    importFromHealthConnect: async () => 0,
    listByProfile: async () => [],
    fillComposition: async () => 0,
  },
  energyLogs: { upsertMany: async () => undefined },
  healthStore: {
    read: async () => ({ ...auto.store }),
    write: async (state: HealthImportState) => {
      auto.store = { ...state };
    },
  },
};

/** The same objects every render, as the real provider's are. */
export function useAppData() {
  return appData;
}

export function useProfile() {
  return { profile: { profileId: 'p1' } };
}
