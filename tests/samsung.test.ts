import { createSamsungHealthSource } from '@/data/health/samsungHealthSource.android';
import type { DailyActivity } from '@/domain/health/watchActivity';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

// A read left waiting forever ends the process without a word; that is a failure too.
let finished = false;
process.on('exit', () => {
  if (!finished) {
    console.log('FALLA: las pruebas no terminaron');
    process.exitCode = 1;
  }
});

type Kind = 'ACTIVITY' | 'BODY_COMPOSITION';
interface NativeComposition {
  uid: string;
  recordedAt: number;
  weightKg: number | null;
  skeletalMuscleKg: number | null;
  bodyWaterLiters: number | null;
}
interface Fake {
  linked?: boolean;
  access?: () => Promise<Kind[]>;
  request?: () => Promise<Kind[]>;
  daily?: (startDay: string, endDay: string) => Promise<DailyActivity[]>;
  composition?: (startMs: number, endMs: number) => Promise<NativeComposition[]>;
}

const calls: string[] = [];
const BOTH: Kind[] = ['ACTIVITY', 'BODY_COMPOSITION'];

function install(fake: Fake | null) {
  calls.length = 0;
  (globalThis as { __nativeModules?: Record<string, unknown> }).__nativeModules = fake
    ? {
        SamsungHealth: {
          isLinked: () => fake.linked ?? true,
          getAccess: () => {
            calls.push('getAccess');
            return (fake.access ?? (async () => BOTH))();
          },
          requestAccess: () => {
            calls.push('requestAccess');
            return (fake.request ?? (async () => BOTH))();
          },
          readDailyActivity: (startDay: string, endDay: string) => {
            calls.push(`readDailyActivity ${startDay} ${endDay}`);
            return (fake.daily ?? (async () => []))(startDay, endDay);
          },
          readBodyComposition: (startMs: number, endMs: number) => {
            calls.push(`readBodyComposition ${startMs} ${endMs}`);
            return (fake.composition ?? (async () => []))(startMs, endMs);
          },
        },
      }
    : {};
  return createSamsungHealthSource();
}

function rejecting(error: unknown) {
  return () => Promise.reject(error);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Local times, so the day keys do not depend on the machine's zone.
const SINCE = new Date(2026, 9, 20, 15, 30).getTime();
const UNTIL = new Date(2026, 9, 23, 10, 0).getTime();

async function main() {
  const notLinked = { access: 'UNAVAILABLE', bodyComposition: false, problem: 'NOT_LINKED', detail: null };

  let source = install(null);
  check('sin el módulo nativo: no disponible, sin SDK', same(await source.status(), notLinked), await source.status());
  check('pedir acceso tampoco hace nada', same(await source.requestAccess(), notLinked));
  check('y no lee días', (await source.readDaily(SINCE, UNTIL)) === null);
  check('ni composición', (await source.readBodyComposition(SINCE, UNTIL)) === null);

  source = install({ linked: false });
  check('módulo compilado sin el SDK: no disponible, sin SDK', same(await source.status(), notLinked), await source.status());
  check('ni lee días', (await source.readDaily(SINCE, UNTIL)) === null);
  check('ni composición, sin SDK', (await source.readBodyComposition(SINCE, UNTIL)) === null);
  check('sin llamar al módulo', calls.length === 0, calls);

  source = install({ access: async () => BOTH });
  check('con los dos permisos: GRANTED y composición', same(await source.status(), { access: 'GRANTED', bodyComposition: true, problem: null, detail: null }), await source.status());
  check('revisar el estado no pide permiso', !calls.includes('requestAccess'), calls);

  source = install({ access: async () => ['ACTIVITY'] });
  check('solo actividad: GRANTED, sin composición', same(await source.status(), { access: 'GRANTED', bodyComposition: false, problem: null, detail: null }), await source.status());

  source = install({ access: async () => ['BODY_COMPOSITION'] });
  check('solo composición: la actividad sigue sin permiso', same(await source.status(), { access: 'NOT_GRANTED', bodyComposition: true, problem: null, detail: null }), await source.status());

  source = install({ access: async () => [], request: async () => BOTH });
  check('sin permisos: NOT_GRANTED', same(await source.status(), { access: 'NOT_GRANTED', bodyComposition: false, problem: null, detail: null }), await source.status());
  const requested = await source.requestAccess();
  check('pedir acceso usa requestAccess y devuelve lo que diga', requested.access === 'GRANTED' && requested.bodyComposition && calls.includes('requestAccess'), { requested, calls });

  source = install({ access: rejecting({ code: 'ERR_SAMSUNG_HEALTH_PLATFORM', message: '2002: Samsung Health no está instalado' }) });
  check(
    'un error de plataforma se traduce, con el mensaje de Samsung',
    same(await source.status(), { access: 'UNAVAILABLE', bodyComposition: false, problem: 'PLATFORM', detail: '2002: Samsung Health no está instalado' }),
    await source.status()
  );

  source = install({ request: rejecting({ code: 'ERR_SAMSUNG_HEALTH_AUTHORIZATION', message: '3001: sin autorización' }) });
  check(
    'un error de autorización al pedir acceso',
    same(await source.requestAccess(), { access: 'UNAVAILABLE', bodyComposition: false, problem: 'AUTHORIZATION', detail: '3001: sin autorización' }),
    await source.requestAccess()
  );

  source = install({ access: rejecting({ code: 'ERR_SAMSUNG_HEALTH_NOT_LINKED', message: 'Built without the Samsung Health SDK' }) });
  check('el código de “sin SDK” del módulo también se reconoce', (await source.status()).problem === 'NOT_LINKED');

  source = install({ access: rejecting({ code: 'ERR_SAMSUNG_HEALTH', message: '1001: algo' }) });
  check('cualquier otro código queda como OTHER', same(await source.status(), { access: 'UNAVAILABLE', bodyComposition: false, problem: 'OTHER', detail: '1001: algo' }), await source.status());

  source = install({ access: rejecting('se cayó') });
  check('un error que no es objeto también se muestra', same(await source.status(), { access: 'UNAVAILABLE', bodyComposition: false, problem: 'OTHER', detail: 'se cayó' }), await source.status());

  const days: DailyActivity[] = [
    { day: '2026-10-19', activeKcal: 1, totalKcal: 1 },
    { day: '2026-10-20', activeKcal: 420.5, totalKcal: 2300 },
    { day: '2026-10-21', activeKcal: null, totalKcal: 1900 },
    { day: '2026-10-23', activeKcal: 508, totalKcal: 2010 },
    { day: '2026-10-24', activeKcal: 0, totalKcal: 0 },
  ];
  source = install({ daily: async () => days });
  const read = await source.readDaily(SINCE, UNTIL);
  check('pide desde el día de inicio hasta el día después del final', calls.includes('readDailyActivity 2026-10-20 2026-10-24'), calls);
  check('devuelve los días del rango, tal cual', same(read, days.slice(1, 4)), read);
  check('un día después del final no llega a la importación', !read?.some((entry) => entry.day === '2026-10-24'), read);
  check('ni uno antes del inicio', !read?.some((entry) => entry.day === '2026-10-19'), read);

  source = install({ daily: rejecting({ code: 'ERR_SAMSUNG_HEALTH', message: 'falló' }) });
  check('si la lectura falla, devuelve null', (await source.readDaily(SINCE, UNTIL)) === null);

  source = install({
    composition: async () => [
      { uid: 'u1', recordedAt: SINCE + 1000, weightKg: 80.2, skeletalMuscleKg: 35.84, bodyWaterLiters: 46.12 },
      { uid: 'u2', recordedAt: SINCE + 2000, weightKg: 80.1, skeletalMuscleKg: null, bodyWaterLiters: null },
    ],
  });
  const composition = await source.readBodyComposition(SINCE, UNTIL);
  check('pide la composición en el mismo rango, en milisegundos', calls.includes(`readBodyComposition ${SINCE} ${UNTIL}`), calls);
  check(
    'el agua en litros llega como kilos, y lo que falta queda en null',
    same(composition, [
      { recordedAt: SINCE + 1000, skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 },
      { recordedAt: SINCE + 2000, skeletalMuscleKg: null, bodyWaterKg: null },
    ]),
    composition
  );

  source = install({ composition: rejecting({ code: 'ERR_SAMSUNG_HEALTH_AUTHORIZATION', message: '2000: sin permiso' }) });
  check('sin permiso de composición, devuelve null', (await source.readBodyComposition(SINCE, UNTIL)) === null);

  // A Samsung Health that never answers, with the long waits cut short.
  const realSetTimeout = globalThis.setTimeout;
  const waits: number[] = [];
  globalThis.setTimeout = ((run: () => void, ms?: number) => {
    waits.push(ms ?? 0);
    return realSetTimeout(run, (ms ?? 0) >= 1000 ? 0 : ms);
  }) as typeof setTimeout;
  const never = () => new Promise<never>(() => undefined);
  source = install({ daily: never, composition: never });
  check('si Samsung Health no contesta, la actividad se da por no leída', (await source.readDaily(SINCE, UNTIL)) === null);
  check('y la composición también', (await source.readBodyComposition(SINCE, UNTIL)) === null);
  check('después de esperarlo 30 s', waits.length === 2 && waits.every((ms) => ms === 30_000), waits);
  globalThis.setTimeout = realSetTimeout;

  finished = true;
  console.log(`\n${passed} correctas, ${failed} fallidas`);
  if (failed > 0) process.exitCode = 1;
}

void main().catch((error) => {
  console.log('ERROR', error);
  process.exitCode = 1;
});
