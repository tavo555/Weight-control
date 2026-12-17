import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_SRC = path.join(HERE, '..', 'src');
const WORK = path.join(tmpdir(), 'weight-control-mutations');
const COPY = path.join(WORK, 'src');

const MUTATIONS = [
  {
    name: 'la importación espera a Samsung antes de leer Health Connect',
    file: 'domain/usecases/importHealthData.ts',
    from: '  const snapshot = await deps.source.read(since, now);',
    to: '  await watchActivity;\n  await watchComposition;\n  const snapshot = await deps.source.read(since, now);',
    suite: 'domain.test.ts',
  },
  {
    name: 'las calorías de Health Connect se guardan antes de que Samsung conteste',
    file: 'domain/usecases/importHealthData.ts',
    from: '  // The calories do wait',
    to: '  await deps.energy.upsertMany(profileId, snapshot.energy);\n  // The calories do wait',
    suite: 'domain.test.ts',
  },
  {
    name: 'sin límite de tiempo para la actividad de Samsung',
    file: 'data/health/samsungHealthSource.android.ts',
    from: 'await withinTimeout(native.readDailyActivity(range.startDay, range.endDay))',
    to: 'await native.readDailyActivity(range.startDay, range.endDay)',
    suite: 'samsung.test.ts',
  },
  {
    name: 'sin límite de tiempo para la composición de Samsung',
    file: 'data/health/samsungHealthSource.android.ts',
    from: 'await withinTimeout(native.readBodyComposition(since, until))',
    to: 'await native.readBodyComposition(since, until)',
    suite: 'samsung.test.ts',
  },
  {
    name: 'lo nuevo se juzga por cuándo se midió, no por cuándo llegó',
    file: 'data/health/healthConnectSource.android.ts',
    from: 'const writtenAt = record.metadata?.lastModifiedTime;',
    to: 'const writtenAt = (record as { time?: string }).time;',
    suite: 'hc.test.ts',
  },
  {
    name: 'solo un día hacia atrás',
    file: 'data/health/healthConnectSource.android.ts',
    from: 'const LATE_MEASUREMENT_MS = 2 * 86_400_000;',
    to: 'const LATE_MEASUREMENT_MS = 86_400_000;',
    suite: 'hc.test.ts',
  },
  {
    name: 'solo el peso',
    file: 'data/health/healthConnectSource.android.ts',
    from: "          readSafely('BodyFat', startTime, endTime),\n          readSafely('BodyWaterMass', startTime, endTime),",
    to: "          readSafely('BodyWaterMass', startTime, endTime),",
    suite: 'hc.test.ts',
  },
  {
    name: 'con importación reciente ya no pregunta',
    file: 'presentation/viewmodels/useAutoHealthImport.ts',
    from: 'if (!(await health.hasNewMeasurements(lastImportedAt))) return;',
    to: 'return;',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'no revisa mientras está abierta',
    file: 'presentation/viewmodels/useAutoHealthImport.ts',
    from: 'timer = setInterval(() => void run(), CHECK_INTERVAL_MS);',
    to: '',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'sigue revisando en segundo plano',
    file: 'presentation/viewmodels/useAutoHealthImport.ts',
    from: "      if (status !== 'active') return;\n",
    to: '',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'la automática guarda cuándo terminó',
    file: 'presentation/viewmodels/useAutoHealthImport.ts',
    from: 'await healthStore.write({ lastImportedAt: startedAt, lastError: null });',
    to: 'await healthStore.write({ lastImportedAt: Date.now(), lastError: null });',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'Ajustes vuelve a esperar a Samsung',
    file: 'presentation/viewmodels/useHealthConnect.ts',
    from: '      if (cancelled) return;\n      setAvailability(status);',
    to: '      await activity.status();\n      if (cancelled) return;\n      setAvailability(status);',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'la manual guarda cuándo terminó',
    file: 'presentation/viewmodels/useHealthConnect.ts',
    from: 'const next: HealthImportState = { lastImportedAt: startedAt, lastError: null };',
    to: 'const next: HealthImportState = { lastImportedAt: Date.now(), lastError: null };',
    suite: 'hooks.test.tsx',
  },
  {
    name: 'el mantenimiento cuenta hoy, que va a medias',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'day.day >= since && day.day < today && day.intakeKcal > 0',
    to: 'day.day >= since && day.day <= today && day.intakeKcal > 0',
    suite: 'domain.test.ts',
  },
  {
    name: 'el mantenimiento cuenta días de antes de las 4 semanas',
    file: 'domain/usecases/observedMaintenance.ts',
    from: '(day) => day.day >= since && day.day < today',
    to: '(day) => day.day < today',
    suite: 'domain.test.ts',
  },
  {
    name: 'el mantenimiento cuenta los días incompletos',
    file: 'domain/usecases/observedMaintenance.ts',
    from: '(day) => day.burnedKcal == null || day.intakeKcal >= day.burnedKcal * INCOMPLETE_DAY_SHARE',
    to: '() => true',
    suite: 'domain.test.ts',
  },
  {
    name: 'bajar de peso resta en vez de sumar',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'wholeKcal(-slope * KCAL_PER_KG_FAT)',
    to: 'wholeKcal(slope * KCAL_PER_KG_FAT)',
    suite: 'domain.test.ts',
  },
  {
    name: 'los pesajes cuentan desde el inicio de las 4 semanas, no desde el primer día con comida',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'const from = new Date(`${firstDay}T00:00:00`).getTime();',
    to: 'const from = new Date(`${since}T00:00:00`).getTime();',
    suite: 'domain.test.ts',
  },
  {
    name: 'el ritmo sale solo del primer y el último pesaje',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'const slope = fit.slope;',
    to: 'const slope = (weighIns[weighIns.length - 1].value - weighIns[0].value) / (weighIns[weighIns.length - 1].day - weighIns[0].day);',
    suite: 'domain.test.ts',
  },
  {
    name: 'dos pesajes el mismo día cuentan como dos',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'const weighIns = averageByDay(',
    to: 'const weighIns = (',
    suite: 'domain.test.ts',
  },
  {
    name: 'un rango de hasta ±20 % cuenta como estrecho',
    file: 'domain/usecases/observedMaintenance.ts',
    from: "return marginKcal <= kcal * MAINTENANCE_BAND ? 'FITS' : 'UNCLEAR';",
    to: "return marginKcal <= kcal * 0.2 ? 'FITS' : 'UNCLEAR';",
    suite: 'domain.test.ts',
  },
  {
    name: 'el rango usa 1.96 aunque haya pocos pesajes',
    file: 'domain/usecases/observedMaintenance.ts',
    from: 'const t = T_95[Math.min(weighIns.length - 3, T_95.length - 1)];',
    to: 'const t = 1.96;',
    suite: 'domain.test.ts',
  },
  {
    name: 'el error estándar divide entre n en vez de n − 2',
    file: 'domain/usecases/linearFit.ts',
    from: 'residuals / (points.length - 2) / variance',
    to: 'residuals / points.length / variance',
    suite: 'domain.test.ts',
  },
  {
    name: 'dice que va bien aunque el rango sea muy amplio',
    file: 'domain/usecases/observedMaintenance.ts',
    from: "return marginKcal <= kcal * MAINTENANCE_BAND ? 'FITS' : 'UNCLEAR';",
    to: "return 'FITS';",
    suite: 'domain.test.ts',
  },
  {
    name: 'dice que se pasa por el margen de 10 % aunque quede dentro del rango',
    file: 'domain/usecases/observedMaintenance.ts',
    from: "if (estimatedKcal > kcal + marginKcal) return 'OVER';",
    to: "if (estimatedKcal > kcal * (1 + MAINTENANCE_BAND)) return 'OVER';",
    suite: 'domain.test.ts',
  },
  {
    name: 'solo dice que se queda corta pasando el margen de 10 %',
    file: 'domain/usecases/observedMaintenance.ts',
    from: "if (estimatedKcal < kcal - marginKcal) return 'UNDER';",
    to: "if (estimatedKcal < kcal * (1 - MAINTENANCE_BAND)) return 'UNDER';",
    suite: 'domain.test.ts',
  },
  {
    name: 'confunde quedarse corta con pasarse',
    file: 'domain/usecases/observedMaintenance.ts',
    from: "if (estimatedKcal < kcal - marginKcal) return 'UNDER';",
    to: "if (estimatedKcal < kcal - marginKcal) return 'OVER';",
    suite: 'domain.test.ts',
  },
  {
    name: 'la tendencia vuelve a dar un paso por pesaje en vez de uno por día',
    file: 'domain/usecases/ema.ts',
    from: 'for (let day = 1; day <= days; day += 1) {',
    to: 'for (let day = days; day <= days; day += 1) {',
    suite: 'domain.test.ts',
  },
  {
    name: 'los días sin pesaje toman el pesaje nuevo en vez de una línea recta',
    file: 'domain/usecases/ema.ts',
    from: 'const value = before.value + ((point.value - before.value) * day) / days;',
    to: 'const value = point.value;',
    suite: 'domain.test.ts',
  },
  {
    name: 'la tendencia cuenta horas en vez de días de calendario',
    file: 'domain/usecases/ema.ts',
    from: 'localDayNumber(point.t) - localDayNumber(before.t)',
    to: '(point.t - before.t) / 86_400_000',
    suite: 'domain.test.ts',
  },
  {
    name: 'el ritmo semanal vuelve a comparar los extremos de la tendencia',
    file: 'domain/usecases/metricSeries.ts',
    from: 'weeklyRate: fit && enough ? fit.slope * 7 : null,',
    to: 'weeklyRate: fit && enough && trend.length > 1 ? ((trend[trend.length - 1].value - trend[0].value) / spanDays) * 7 : null,',
    suite: 'domain.test.ts',
  },
  {
    name: 'el cambio del periodo vuelve a comparar los extremos de la tendencia',
    file: 'domain/usecases/metricSeries.ts',
    from: 'change: fit ? fit.slope * spanDays : null,',
    to: 'change: fit && trend.length > 1 ? trend[trend.length - 1].value - trend[0].value : null,',
    suite: 'domain.test.ts',
  },
  {
    name: 'la pantalla siempre dice que va bien',
    file: 'presentation/components/ObservedMaintenanceView.tsx',
    from: '`${figures} ${VERDICTS[check]}`',
    to: '`${figures} ${VERDICTS.FITS}`',
    suite: 'ui.test.tsx',
  },
  {
    name: 'el ritmo semanal ya no pide 4 días de pesaje',
    file: 'domain/usecases/metricSeries.ts',
    from: 'const enough = days.length >= MIN_WEIGH_IN_DAYS && spanDays >= MIN_WEIGH_IN_SPAN_DAYS;',
    to: 'const enough = spanDays >= MIN_WEIGH_IN_SPAN_DAYS;',
    suite: 'domain.test.ts',
  },
  {
    name: 'el ritmo semanal ya no pide 2 semanas entre pesajes',
    file: 'domain/usecases/metricSeries.ts',
    from: 'const enough = days.length >= MIN_WEIGH_IN_DAYS && spanDays >= MIN_WEIGH_IN_SPAN_DAYS;',
    to: 'const enough = days.length >= MIN_WEIGH_IN_DAYS;',
    suite: 'domain.test.ts',
  },
  {
    name: 'el mínimo se vuelve estricto: 4 días en 2 semanas ya no alcanzan',
    file: 'domain/usecases/metricSeries.ts',
    from: 'days.length >= MIN_WEIGH_IN_DAYS && spanDays >= MIN_WEIGH_IN_SPAN_DAYS',
    to: 'days.length > MIN_WEIGH_IN_DAYS && spanDays > MIN_WEIGH_IN_SPAN_DAYS',
    suite: 'domain.test.ts',
  },
  {
    name: 'sin el mínimo la meta vuelve a decir tendencia plana',
    file: 'domain/usecases/goalProjection.ts',
    from: "return { ...base, status: 'NEEDS_DATA', etaAt: null, daysRemaining: null };",
    to: "return { ...base, status: 'STALLED', etaAt: null, daysRemaining: null };",
    suite: 'domain.test.ts',
  },
  {
    name: 'la meta mira 3 meses en vez del último mes',
    file: 'domain/usecases/goalProjection.ts',
    from: 'export const GOAL_PACE_DAYS = 30;',
    to: 'export const GOAL_PACE_DAYS = 90;',
    suite: 'domain.test.ts',
  },
  {
    name: 'la tarjeta Meta no dice cuántos pesajes faltan',
    file: 'presentation/components/GoalCard.tsx',
    from: "{status === 'NEEDS_DATA' && <Text style={styles.warning}>{missingWeighIns(projection)}</Text>}",
    to: '',
    suite: 'ui.test.tsx',
  },
  {
    name: 'la tarjeta Meta habla de días entre pesajes con un solo pesaje',
    file: 'presentation/components/GoalCard.tsx',
    from: 'readingDays === 1',
    to: 'readingDays === 0',
    suite: 'ui.test.tsx',
  },
];

let caught = 0;
for (const mutation of MUTATIONS) {
  rmSync(WORK, { recursive: true, force: true });
  cpSync(REPO_SRC, COPY, { recursive: true });
  const target = path.join(COPY, mutation.file);
  const source = readFileSync(target, 'utf8');
  if (!source.includes(mutation.from)) {
    console.log(`NO APLICADA: ${mutation.name}`);
    continue;
  }
  writeFileSync(target, source.replace(mutation.from, mutation.to));
  execFileSync('node', ['build.mjs', mutation.suite], { cwd: HERE, env: { ...process.env, SRC_DIR: COPY } });
  let output = '';
  let exit = 0;
  try {
    output = execFileSync('node', [mutation.suite.replace(/\.tsx?$/, '.cjs')], {
      cwd: HERE,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
  } catch (error) {
    output = `${error.stdout ?? ''}`;
    exit = error.status ?? 1;
  }
  const failures = output.split('\n').filter((line) => line.startsWith('FALLA'));
  if (exit !== 0 && failures.length > 0) caught += 1;
  console.log(`${exit !== 0 && failures.length > 0 ? 'ATRAPADA' : 'SE ESCAPÓ'}: ${mutation.name}`);
  for (const line of failures.slice(0, 2)) console.log(`   ${line.slice(0, 150)}`);
}
rmSync(WORK, { recursive: true, force: true });
console.log(`\n${caught} de ${MUTATIONS.length} mutaciones atrapadas`);
if (caught < MUTATIONS.length) process.exit(1);
