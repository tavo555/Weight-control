import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import type { ActivityStatus } from '@/domain/health/ports';
import { useAutoHealthImport } from '@/presentation/viewmodels/useAutoHealthImport';
import { useHealthConnect, type HealthConnectViewModel } from '@/presentation/viewmodels/useHealthConnect';

import { auto } from './stubs/auto';
import { appStateListenerCount, setAppState } from './stubs/react-native';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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
// A step left waiting forever ends the process without a word; that is a failure too.
process.on('exit', () => {
  if (!finished) {
    console.log('FALLA: las pruebas no terminaron');
    process.exitCode = 1;
  }
});

/** The hook's intervals, fired by hand instead of waiting a minute. */
const intervals = new Map<number, { run: () => void; ms: number }>();
let nextInterval = 1;
globalThis.setInterval = ((run: () => void, ms: number) => {
  const id = nextInterval++;
  intervals.set(id, { run, ms });
  return id;
}) as unknown as typeof setInterval;
globalThis.clearInterval = ((id?: number) => {
  if (id != null) intervals.delete(id);
}) as unknown as typeof clearInterval;

/** Longer than a fake import takes. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** React runs effects as `act` ends, so the wait for what they start gets an `act` of its own. */
async function during(step: () => void) {
  await act(async () => {
    step();
  });
  await act(async () => {
    await settle();
  });
}

const minuteLater = () =>
  during(() => {
    for (const { run } of [...intervals.values()]) run();
  });

function AutoImport() {
  useAutoHealthImport();
  return null;
}

let card: HealthConnectViewModel | null = null;
function Card() {
  // eslint-disable-next-line react-hooks/globals -- the tests read what the hook returned
  card = useHealthConnect();
  return null;
}

async function autoImportTests() {
  const MIN = 60_000;

  auto.reset();
  let renderer: ReactTestRenderer | undefined;
  const before = Date.now();
  await during(() => {
    renderer = create(<AutoImport />);
  });
  check('al abrir por primera vez, importa', auto.imports.length === 1, auto);
  check(
    'y guarda cuándo empezó, no cuándo terminó',
    auto.store.lastImportedAt === auto.imports[0] && auto.imports[0] >= before,
    { store: auto.store, imports: auto.imports }
  );
  check(
    'mientras está abierta, revisa cada minuto',
    intervals.size === 1 && [...intervals.values()][0]?.ms === MIN,
    [...intervals.values()].map((entry) => entry.ms)
  );

  await minuteLater();
  check('si no llegó nada, no vuelve a importar', auto.imports.length === 1, auto);
  check(
    'pregunta por lo que llegó desde que empezó la importación',
    auto.checks.length === 1 && auto.checks[0] === auto.store.lastImportedAt,
    auto.checks
  );

  auto.newMeasurements = true;
  await minuteLater();
  check(
    'en cuanto Health Connect recibe una medición, importa sin esperar los 5 minutos',
    auto.imports.length === 2,
    auto
  );
  auto.newMeasurements = false;

  await during(() => setAppState('background'));
  check('en segundo plano deja de revisar', intervals.size === 0, intervals.size);

  auto.newMeasurements = true;
  await during(() => setAppState('active'));
  check(
    'al volver al frente revisa en ese momento, aunque haya importado hace poco',
    auto.imports.length === 3 && auto.checks.length === 3,
    auto
  );
  check('y vuelve a revisar cada minuto', intervals.size === 1, intervals.size);
  auto.newMeasurements = false;

  await during(() => setAppState('active'));
  check('volver al frente dos veces no duplica la revisión', intervals.size === 1, intervals.size);

  auto.store.lastImportedAt = Date.now() - 6 * MIN;
  const checksBefore = auto.checks.length;
  await minuteLater();
  check(
    'pasados 5 minutos importa sin preguntar, para traer también las calorías',
    auto.imports.length === 4 && auto.checks.length === checksBefore,
    auto
  );

  let release!: () => void;
  auto.gate = new Promise((resolve) => {
    release = resolve;
  });
  auto.store.lastImportedAt = Date.now() - 6 * MIN;
  await minuteLater();
  await minuteLater();
  check('una importación lenta no arranca otra encima', auto.imports.length === 5, auto);
  await during(() => release());
  auto.gate = null;

  act(() => renderer!.unmount());
  check(
    'al desmontarse no deja revisiones ni escuchas pendientes',
    intervals.size === 0 && appStateListenerCount() === 0,
    { intervals: intervals.size, listeners: appStateListenerCount() }
  );

  auto.reset();
  auto.available = 'UNAVAILABLE';
  await during(() => {
    renderer = create(<AutoImport />);
  });
  check(
    'sin Health Connect no importa ni anota nada',
    auto.imports.length === 0 && auto.store.lastImportedAt === null,
    auto
  );
  act(() => renderer!.unmount());

  auto.reset({ lastImportedAt: Date.now() - 2 * MIN });
  await during(() => {
    renderer = create(<AutoImport />);
  });
  check(
    'al abrir poco después de importar, solo pregunta',
    auto.imports.length === 0 && auto.checks.length === 1,
    auto
  );
  act(() => renderer!.unmount());
}

async function cardTests() {
  auto.reset();
  let answer!: (status: ActivityStatus) => void;
  auto.watchStatus = new Promise((resolve) => {
    answer = resolve;
  });
  let renderer: ReactTestRenderer | undefined;
  await during(() => {
    renderer = create(<Card />);
  });
  check(
    'Ajustes muestra Health Connect, con su botón, aunque Samsung Health no haya contestado',
    card?.availability === 'AVAILABLE' && card.grantedKinds.length === 1 && card.watch === null,
    card && { availability: card.availability, watch: card.watch }
  );

  await during(() =>
    answer({ access: 'GRANTED', bodyComposition: false, problem: null, detail: null })
  );
  check(
    'y lo de Samsung Health aparece cuando contesta',
    card?.watch?.access === 'GRANTED' && card.watch.bodyComposition === false,
    card?.watch
  );

  await act(async () => {
    await card!.importNow();
  });
  check(
    'la importación manual también guarda cuándo empezó',
    auto.imports.length === 1 && auto.store.lastImportedAt === auto.imports[0],
    { store: auto.store, imports: auto.imports }
  );
  act(() => renderer!.unmount());
}

void autoImportTests()
  .then(cardTests)
  .catch((error: unknown) => check('las pruebas terminan sin error', false, String(error)))
  .then(() => {
    finished = true;
    console.log(`\n${passed} correctas, ${failed} fallidas`);
    if (failed > 0) process.exitCode = 1;
  });
