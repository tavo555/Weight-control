/** What the fake Health Connect holds; each test sets it. */
export const hc = {
  available: true,
  records: {} as Record<string, unknown[]>,
  /** Record types that fail to read, as one the user did not grant does. */
  denied: [] as string[],
  reads: [] as { recordType: string; startTime: string; endTime: string }[],
};

export const SdkAvailabilityStatus = {
  SDK_UNAVAILABLE: 1,
  SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2,
  SDK_AVAILABLE: 3,
};

export async function getSdkStatus() {
  return hc.available ? SdkAvailabilityStatus.SDK_AVAILABLE : SdkAvailabilityStatus.SDK_UNAVAILABLE;
}

export async function initialize() {
  return true;
}

export async function readRecords(
  recordType: string,
  options: { timeRangeFilter: { startTime: string; endTime: string } }
) {
  const { startTime, endTime } = options.timeRangeFilter;
  hc.reads.push({ recordType, startTime, endTime });
  if (hc.denied.includes(recordType)) throw new Error('SecurityException');
  return { records: hc.records[recordType] ?? [] };
}

export async function aggregateGroupByPeriod() {
  return [];
}

export async function aggregateRecord() {
  return null;
}

export async function getGrantedPermissions() {
  return [];
}

export async function requestPermission() {
  return [];
}

export function openHealthConnectSettings() {}
