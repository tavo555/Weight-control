import { createHealthConnectSource } from '@/data/health/healthConnectSource.android';

import { hc } from './stubs/healthConnect';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

let passed = 0;
let failed = 0;
let finished = false;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}
process.on('exit', () => {
  if (!finished) {
    console.log('FALLA: las pruebas no terminaron');
    process.exitCode = 1;
  }
});

const MIN = 60_000;
const HOUR = 60 * MIN;
const iso = (ms: number) => new Date(ms).toISOString();

/** A record measured at one time and written to Health Connect at another. */
const record = (measuredAt: number, writtenAt: number | null) => ({
  time: iso(measuredAt),
  metadata: { id: `r${measuredAt}`, ...(writtenAt == null ? {} : { lastModifiedTime: iso(writtenAt) }) },
});

const COMPOSITION = ['BodyFat', 'BodyWaterMass', 'BoneMass', 'LeanBodyMass', 'Weight'];

async function anythingNew(since: number) {
  return createHealthConnectSource().hasNewMeasurements(since);
}

async function main() {
  const now = Date.now();
  const lastImport = now - 3 * MIN;

  hc.records = {
    Weight: [record(now - 10 * HOUR, now - 9 * HOUR)],
    BodyFat: [record(now - 10 * HOUR, now - 9 * HOUR)],
  };
  check('lo que ya estaba al importar no es nuevo', (await anythingNew(lastImport)) === false);

  hc.records = { Weight: [record(now - HOUR, now - MIN)] };
  check(
    'una medición de hace una hora que llegó después de importar sí es nueva',
    (await anythingNew(lastImport)) === true
  );

  hc.records = {
    Weight: [record(now - 5 * MIN, now - 4 * MIN)],
    BodyFat: [record(now - 5 * MIN, now - 30_000)],
  };
  check('la grasa que llega después del peso también cuenta', (await anythingNew(lastImport)) === true);

  hc.reads.length = 0;
  hc.records = {};
  await anythingNew(lastImport);
  check(
    'solo lee los registros de composición corporal',
    JSON.stringify(hc.reads.map((read) => read.recordType).sort()) === JSON.stringify(COMPOSITION),
    hc.reads.map((read) => read.recordType)
  );
  check(
    'de los dos últimos días, por lo que el reloj entrega tarde',
    hc.reads.every(
      (read) =>
        Date.parse(read.endTime) - Date.parse(read.startTime) === 48 * HOUR &&
        Date.parse(read.endTime) >= now
    ),
    hc.reads
  );

  hc.records = { Weight: [record(now - HOUR, null)] };
  check('un registro sin hora de escritura no cuenta', (await anythingNew(lastImport)) === false);

  hc.records = { Weight: [record(now - HOUR, now - MIN)] };
  hc.denied = COMPOSITION;
  check('sin permiso, nada es nuevo', (await anythingNew(lastImport)) === false);
  hc.denied = ['Weight'];
  hc.records = { Weight: [record(now - HOUR, now - MIN)], BodyFat: [record(now - HOUR, now - MIN)] };
  check('un tipo sin permiso no impide ver los demás', (await anythingNew(lastImport)) === true);
  hc.denied = [];

  hc.available = false;
  hc.reads.length = 0;
  check(
    'sin Health Connect, nada es nuevo y no lee nada',
    (await anythingNew(lastImport)) === false && hc.reads.length === 0
  );
  hc.available = true;
}

void main()
  .catch((error: unknown) => check('las pruebas terminan sin error', false, String(error)))
  .then(() => {
    finished = true;
    console.log(`\n${passed} correctas, ${failed} fallidas`);
    if (failed > 0) process.exitCode = 1;
  });
