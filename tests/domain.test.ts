import { USDA_FOODS } from '@/data/food/usdaFoods';
import type { CustomFood } from '@/domain/entities/customFood';
import { summarizeDay, type FoodLog, type PastFood } from '@/domain/entities/foodLog';
import { findLocally, searchCustomFoods, type FoodLibrary } from '@/domain/food/library';
import { totalCalories, withQuantity, type RecognizedFood } from '@/domain/food/recognition';
import { localDayKey, wholeKcal, type DailyEnergy } from '@/domain/entities/energy';
import { calorieBudget, planDeficit } from '@/domain/usecases/calorieBudget';
import { summarizeDays, type DaySummary } from '@/domain/usecases/dailyBalance';
import { observedMaintenance } from '@/domain/usecases/observedMaintenance';
import { exponentialMovingAverage } from '@/domain/usecases/ema';
import { buildMetricSeries } from '@/domain/usecases/metricSeries';
import { GOAL_PACE_DAYS, projectGoal } from '@/domain/usecases/goalProjection';
import { activityFrom, caloriesByApp, type CalorieSample } from '@/domain/health/calorieSources';
import type { ActivityDataSource, HealthDataSource } from '@/domain/health/ports';
import { withWatchActivity, type DailyActivity } from '@/domain/health/watchActivity';
import { watchCompositionFills, type WatchComposition } from '@/domain/health/watchComposition';
import type { BodyMeasurement } from '@/domain/entities/measurement';
import type { EnergyLogRepository, MeasurementRepository } from '@/domain/repositories';
import { importHealthData } from '@/domain/usecases/importHealthData';
import { BACKUP_SCHEMA_VERSION, summarizeSnapshot } from '@/domain/sync/backupSnapshot';
import { rateDay, surplusFromKcal } from '@/domain/usecases/dayRating';
import { BackupFormatError, parseBackup } from '@/domain/sync/backupValidation';
import { formatPortion } from '@/presentation/utils/format';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}
const near = (a: number | null | undefined, b: number, tolerance = 0.01) =>
  a != null && Math.abs(a - b) <= tolerance;

// --- withQuantity: scaling from a base ---------------------------------------
const milk: RecognizedFood = {
  name: 'Leche entera',
  quantity: 250,
  unit: 'ml',
  gramsPerPiece: null,
  calories: 150,
  proteinG: 8,
  carbsG: 12,
  fatG: 8,
};

const doubled = withQuantity(milk, 500);
check('sin base, escala desde el propio alimento', near(doubled.calories, 300) && near(doubled.proteinG, 16), doubled);

const emptied = withQuantity(milk, null);
check('sin base, vaciar deja los números', emptied.quantity === null && near(emptied.calories, 150), emptied);

// Typing "300" after deleting "250" with backspace: 25, 2, empty, 3, 30, 300.
let typed: RecognizedFood = milk;
for (const value of [25, 2, null, 3, 30, 300]) typed = withQuantity(typed, value, milk);
check('borrar y reescribir: 300 ml son 180 kcal', near(typed.calories, 180) && typed.quantity === 300, typed);
check('borrar y reescribir: macros también', near(typed.proteinG, 9.6) && near(typed.carbsG, 14.4) && near(typed.fatG, 9.6), typed);

const cleared = withQuantity(withQuantity(milk, 2, milk), null, milk);
check('campo vacío muestra los números de la base', cleared.quantity === null && near(cleared.calories, 150), cleared);

const zero = withQuantity(milk, 0, milk);
check('cero da cero', near(zero.calories, 0) && near(zero.proteinG, 0), zero);
const afterZero = withQuantity(zero, 200, milk);
check('después de un cero vuelve a escalar', near(afterZero.calories, 120), afterZero);

const noBase = withQuantity({ ...milk, quantity: null, calories: 300 }, 150, { ...milk, quantity: null, calories: 300 });
check('base sin cantidad: no escala', noBase.quantity === 150 && near(noBase.calories, 300), noBase);

const renamed = withQuantity({ ...milk, name: 'Leche light' }, 125, milk);
check('conserva el nombre del alimento, no el de la base', renamed.name === 'Leche light' && near(renamed.calories, 75), renamed);

// --- findLocally: foods joined under one name go to Gemini ------------------
function past(name: string, quantity: number, unit: 'g' | 'ml', calories: number, gramsPerPiece: number | null = null): PastFood {
  return {
    key: name.toLowerCase(),
    days: 5,
    foodName: name,
    brand: null,
    quantity,
    quantityUnit: unit,
    gramsPerPiece,
    calories,
    proteinG: 1,
    carbsG: 1,
    fatG: 1,
  };
}
const asItem = (food: PastFood): RecognizedFood => ({
  name: food.foodName,
  quantity: food.quantity,
  unit: food.quantityUnit,
  gramsPerPiece: food.gramsPerPiece,
  calories: food.calories,
  proteinG: food.proteinG,
  carbsG: food.carbsG,
  fatG: food.fatG,
});

const coffeeWithMilk = past('Café con leche', 250, 'ml', 120);
const tortilla = past('Tortilla de maíz', 60, 'g', 130, 30);
const eggs = past('Huevo estrellado', 100, 'g', 196, 50);
const library: FoodLibrary = {
  mine: [],
  known: [coffeeWithMilk, tortilla, eggs, past('PAN Y MANTEQUILLA', 60, 'g', 250)],
  table: USDA_FOODS,
  plates: new Map([
    ['cafe con leche', [asItem(coffeeWithMilk)]],
    ['2 huevos y 2 tortillas', [asItem(eggs), { ...asItem(tortilla), quantity: 60 }]],
  ]),
};
const names = (found: ReturnType<typeof findLocally>) =>
  found?.map((item) => `${item.name} ${Math.round(item.quantity ?? 0)} ${item.source}`) ?? null;

check('"café con leche" ya no repite el plato combinado', findLocally('café con leche', library) === null, names(findLocally('café con leche', library)));
check('"Café con leche 300 ml" tampoco usa el historial combinado', findLocally('Café con leche 300 ml', library) === null, names(findLocally('Café con leche 300 ml', library)));

const split = findLocally('1 taza de café con 100 ml de leche', library);
check(
  'con cantidades, café y leche salen separados de la tabla',
  JSON.stringify(names(split)) === JSON.stringify(['Café negro 240 table', 'Leche entera 100 table']),
  names(split)
);

check('nombres con "y" en el historial tampoco se reusan', findLocally('pan y mantequilla', library) === null, names(findLocally('pan y mantequilla', library)));

const plate = findLocally('2 huevos y 2 tortillas', library);
check(
  'un plato con ingredientes separados se sigue repitiendo',
  plate?.length === 2 && plate.every((item) => item.source === 'plate'),
  names(plate)
);

const tortillas = findLocally('3 tortillas de maíz', library);
check(
  'un alimento simple del historial se sigue encontrando',
  tortillas?.length === 1 && tortillas[0].source === 'history' && near(tortillas[0].quantity, 90) && near(tortillas[0].calories, 195),
  names(tortillas)
);

const cocoa = findLocally('250 ml de chocolate con leche', library);
check(
  'la tabla conserva sus bebidas preparadas ("chocolate con leche")',
  cocoa?.length === 1 && cocoa[0].name === 'Chocolate caliente' && cocoa[0].quantity === 250,
  names(cocoa)
);

// --- Mis alimentos in the local matcher --------------------------------------
function mine(name: string, quantity: number, calories: number, extra: Partial<CustomFood> = {}): CustomFood {
  return {
    foodId: name.toLowerCase().replace(/\s+/g, '-'),
    profileId: 'p1',
    name,
    brand: null,
    quantity,
    unit: 'g',
    gramsPerPiece: null,
    calories,
    proteinG: 10,
    carbsG: 20,
    fatG: 5,
    createdAt: 0,
    updatedAt: 0,
    ...extra,
  };
}
const greekYogurt = mine('Yogur griego', 170, 100, { brand: 'Fage' });
const quest = mine('Barra Quest', 60, 200, { gramsPerPiece: 60 });
const oats = mine('Avena con proteína', 50, 190);
const withMine: FoodLibrary = {
  ...library,
  mine: [greekYogurt, quest, oats],
  known: [...library.known, past('Yogur griego', 150, 'g', 200)],
};

const yogurt = findLocally('yogur griego', withMine);
check(
  'un alimento guardado gana al historial con el mismo nombre',
  yogurt?.length === 1 && yogurt[0].source === 'mine' && yogurt[0].quantity === 170 && near(yogurt[0].calories, 100),
  names(yogurt)
);
const moreYogurt = findLocally('200 g de yogur griego', withMine);
check(
  'con gramos escala desde la porción de la etiqueta',
  moreYogurt?.[0].source === 'mine' && moreYogurt[0].quantity === 200 && near(moreYogurt[0].calories, 117.65) && near(moreYogurt[0].proteinG, 11.76),
  moreYogurt
);
const bars = findLocally('2 barras quest', withMine);
check(
  'con piezas usa el peso de una pieza',
  bars?.[0].source === 'mine' && bars[0].quantity === 120 && near(bars[0].calories, 400),
  names(bars)
);
const myOats = findLocally('avena con proteína', withMine);
check(
  'un nombre guardado con "con" sí se usa: el usuario lo definió como un alimento',
  myOats?.length === 1 && myOats[0].source === 'mine' && near(myOats[0].calories, 190),
  names(myOats)
);
const mixed = findLocally('1 barra quest y 3 tortillas de maíz', withMine);
check(
  'se combina con el historial en la misma descripción',
  JSON.stringify(names(mixed)) === JSON.stringify(['Barra Quest 60 mine', 'Tortilla de maíz 90 history']),
  names(mixed)
);
check('sin guardados, el historial sigue igual', findLocally('yogur griego', { ...withMine, mine: [] })?.[0].source === 'history');

check('buscar por nombre', searchCustomFoods(withMine.mine, 'quest').map((f) => f.name).join() === 'Barra Quest');
check('buscar por marca', searchCustomFoods(withMine.mine, 'fage').map((f) => f.name).join() === 'Yogur griego');
check('buscar por inicio de palabra, sin acentos', searchCustomFoods(withMine.mine, 'prote').map((f) => f.name).join() === 'Avena con proteína');
check('"te" no encuentra "proteína"', searchCustomFoods(withMine.mine, 'te').length === 0);
check('búsqueda vacía no devuelve nada', searchCustomFoods(withMine.mine, '  ').length === 0);

check('porción con piezas', formatPortion(30, 'g', 10) === '3 piezas, 30 g', formatPortion(30, 'g', 10));
check('una pieza en singular', formatPortion(60, 'g', 60) === '1 pieza, 60 g', formatPortion(60, 'g', 60));
check('media pieza más', formatPortion(45, 'g', 30) === '1.5 piezas, 45 g', formatPortion(45, 'g', 30));
check('sin piezas, solo la cantidad', formatPortion(100, 'ml', null) === '100 ml', formatPortion(100, 'ml', null));

// --- Calories by app ---------------------------------------------------------
const H = 3_600_000;
const dayStart = Date.UTC(2026, 9, 22, 6); // any fixed instant works as the day's start
const dayEnd = dayStart + 24 * H;
const SAMSUNG = 'com.sec.android.app.shealth';
const FIT = 'com.google.android.apps.fitness';
const samples: CalorieSample[] = [
  { kind: 'TOTAL', startMs: dayStart + 18 * H, endMs: dayStart + 19 * H, kcal: 300, origin: SAMSUNG },
  { kind: 'TOTAL', startMs: dayStart + 7 * H, endMs: dayStart + 7.5 * H, kcal: 120, origin: SAMSUNG },
  { kind: 'ACTIVE', startMs: dayStart + 8 * H, endMs: dayStart + 9 * H, kcal: 350, origin: FIT },
  // Crosses into the next day: only the first hour of two counts.
  { kind: 'ACTIVE', startMs: dayEnd - H, endMs: dayEnd + H, kcal: 100, origin: FIT },
  // The day before: left out.
  { kind: 'ACTIVE', startMs: dayStart - 2 * H, endMs: dayStart - H, kcal: 999, origin: FIT },
  { kind: 'ACTIVE', startMs: dayStart + 10 * H, endMs: dayStart + 11 * H, kcal: 40, origin: null },
];
const byApp = caloriesByApp(samples, dayStart, dayEnd);
check('una fila por app, la de más activas primero', byApp.map((app) => app.origin).join() === [FIT, '', SAMSUNG].join(), byApp);
check('lo que cruza la medianoche cuenta en proporción', near(byApp[0].activeKcal, 400) && byApp[0].records === 2, byApp[0]);
check('su último registro se corta en el fin del día', byApp[0].lastEndMs === dayEnd, byApp[0].lastEndMs);
check('Samsung Health: solo totales de ejercicio', near(byApp[2].totalKcal, 420) && byApp[2].activeKcal === 0 && byApp[2].records === 2, byApp[2]);
check('Samsung Health: hasta su último registro', byApp[2].lastEndMs === dayStart + 19 * H, byApp[2].lastEndMs);
check('sin origen queda como app sin nombre', byApp[1].origin === '' && near(byApp[1].activeKcal, 40), byApp[1]);

const fromActive = activityFrom({ activeKcal: 450, totalKcal: 2400, basalKcal: 1800 });
check('con calorías activas usa esas', fromActive?.source === 'ACTIVE' && fromActive.kcal === 450, fromActive);
const fromTotal = activityFrom({ activeKcal: null, totalKcal: 2400, basalKcal: 1800 });
check('sin activas usa total menos reposo', fromTotal?.source === 'TOTAL_MINUS_BASAL' && fromTotal.kcal === 600, fromTotal);
const zeroActive = activityFrom({ activeKcal: 0, totalKcal: 2000, basalKcal: 1800 });
check('un cero de activas con total mayor usa la diferencia', zeroActive?.source === 'TOTAL_MINUS_BASAL' && zeroActive.kcal === 200, zeroActive);
const onlyZero = activityFrom({ activeKcal: 0, totalKcal: null, basalKcal: 1800 });
check('un cero sin total se respeta', onlyZero?.source === 'ACTIVE' && onlyZero.kcal === 0, onlyZero);
check('sin datos no hay actividad', activityFrom({ activeKcal: null, totalKcal: null, basalKcal: null }) === null);

// --- Backups with Mis alimentos -------------------------------------------------
const profileRow = {
  profile_id: 'p1',
  google_id: 'g1',
  display_name: 'Prueba',
  email: '',
  height_cm: 175,
  gender: 'MALE',
  date_of_birth: '1990-01-01',
  created_at: 0,
};
const foodRow = {
  food_id: 'f1',
  profile_id: 'p1',
  name: 'Barra Quest',
  brand: 'Quest',
  quantity: 60,
  quantity_unit: 'g',
  grams_per_piece: 60,
  calories: 200,
  protein_g: 20,
  carbs_g: 22,
  fat_g: 7,
  created_at: 1,
  updated_at: 2,
};
const backupText = (extra: Record<string, unknown>) =>
  JSON.stringify({ app: 'weight-control', version: BACKUP_SCHEMA_VERSION, exported_at: 5, profile: profileRow, measurements: [], food_logs: [], ...extra });
const refused = (text: string) => {
  try {
    parseBackup(text);
    return null;
  } catch (error) {
    return error instanceof BackupFormatError ? error.message : `otro error: ${String(error)}`;
  }
};

check('la versión del respaldo sube a 3', BACKUP_SCHEMA_VERSION === 3, BACKUP_SCHEMA_VERSION);
const parsed = parseBackup(backupText({ custom_foods: [foodRow] }));
check('el respaldo trae Mis alimentos', parsed.custom_foods?.length === 1 && parsed.custom_foods[0].name === 'Barra Quest', parsed.custom_foods);
check('el resumen los cuenta', summarizeSnapshot(parsed).customFoodCount === 1);
const old = parseBackup(JSON.stringify({ app: 'weight-control', version: 2, exported_at: 5, profile: profileRow, measurements: [], food_logs: [] }));
check('un respaldo de la versión 2 se sigue cargando, sin alimentos guardados', old.custom_foods?.length === 0 && summarizeSnapshot(old).customFoodCount === 0, old.custom_foods);
check('una porción en cero se rechaza antes de tocar la base', refused(backupText({ custom_foods: [{ ...foodRow, quantity: 0 }] })) === 'Mis alimentos #1: "quantity" tiene un valor fuera de rango.', refused(backupText({ custom_foods: [{ ...foodRow, quantity: 0 }] })));
check('sin nombre se rechaza', refused(backupText({ custom_foods: [{ ...foodRow, name: ' ' }] })) === 'Mis alimentos #1: "name" está vacío.');
check('una unidad desconocida se rechaza', refused(backupText({ custom_foods: [{ ...foodRow, quantity_unit: 'oz' }] })) === 'Mis alimentos #1: "quantity_unit" tiene un valor desconocido.');
check('de otro perfil se rechaza', refused(backupText({ custom_foods: [{ ...foodRow, profile_id: 'otro' }] })) === 'Mis alimentos #1: pertenece a otro perfil.');
check('una versión más nueva se rechaza', (refused(JSON.stringify({ app: 'weight-control', version: 4, exported_at: 5, profile: profileRow, measurements: [], food_logs: [] })) ?? '').includes('versión más nueva'));
const extraColumn = parseBackup(backupText({ custom_foods: [{ ...foodRow, photo: 'x' }] }));
check('columnas desconocidas no pasan', !('photo' in (extraColumn.custom_foods?.[0] ?? {})), extraColumn.custom_foods?.[0]);

// --- Where the red zone starts --------------------------------------------------
for (const [label, targetKcal, burnedKcal] of [
  ['bajar', 1750, 2250],
  ['mantener', 2250, 2250],
  ['subir, meta arriba de la línea', 2550, 2250],
  ['piso', 1500, 1380],
  ['gasto con decimales', 1971, 2264.4],
] as const) {
  const line = surplusFromKcal(burnedKcal, targetKcal);
  const mismatches: number[] = [];
  for (let intake = 1; intake <= 4000; intake += 1) {
    const red = rateDay({ intakeKcal: intake, burnedKcal, targetKcal }) === 'SURPLUS';
    if (red !== intake > line) mismatches.push(intake);
  }
  check(`la línea del superávit coincide con la calificación (${label})`, mismatches.length === 0, mismatches.slice(0, 5));
}
check('la línea nunca queda debajo de la meta', surplusFromKcal(2250, 2550) === 2550);
check('con meta de 1,971 y gasto de 2,264, el rojo empieza después de 2,490', surplusFromKcal(2264, 1971) > 2490 && surplusFromKcal(2264, 1971) < 2491, surplusFromKcal(2264, 1971));

// --- Whole calories: cut, never rounded -------------------------------------------
check('corta los decimales en vez de redondear', wholeKcal(508.9) === 508 && wholeKcal(508) === 508 && wholeKcal(-12.7) === -12);
check('el ruido de los flotantes no cuesta una caloría', wholeKcal(0.1 + 0.2 + 0.7) === 1 && wholeKcal(1749.9999999999998) === 1750);
check('sin menos cero', Object.is(wholeKcal(-0.4), 0));

const wholeDeficit = planDeficit({ basalKcal: 1754.6, usualBurnKcal: 2263.5, gender: 'MALE', fixedPct: 20, goalDate: null, kgToLose: 5, today: '2026-10-24' });
check('el déficit sale en calorías enteras', wholeDeficit.kcal === 452, wholeDeficit.kcal);
const losePlan = { goal: null, direction: 'LOSE' as const, kgToLose: 5, deficit: wholeDeficit };
const wholeBudget = calorieBudget({
  basalKcal: 1754.6,
  entry: { day: '2026-10-24', totalKcal: null, activeKcal: 508.9, basalKcal: null, steps: null, intakeKcal: null },
  usualActiveKcal: 480.4,
  plan: losePlan,
  gender: 'MALE',
  eatenKcal: 1200.9,
});
check(
  'la meta es reposo + actividad − déficit, sin decimales en ninguna',
  wholeBudget.basalKcal === 1754 && wholeBudget.activeKcal === 508 && wholeBudget.adjustmentKcal === -452 && wholeBudget.targetKcal === 1810 &&
    wholeBudget.basalKcal + wholeBudget.activeKcal + wholeBudget.adjustmentKcal === wholeBudget.targetKcal,
  wholeBudget
);
check('lo que queda es la meta menos lo comido', wholeBudget.eatenKcal === 1200 && wholeBudget.remainingKcal === 610 && wholeBudget.usualActiveKcal === 480, wholeBudget);
const floorBudget = calorieBudget({ basalKcal: 1499.6, entry: undefined, usualActiveKcal: null, plan: losePlan, gender: 'MALE', eatenKcal: 0 });
check(
  'en el piso, las líneas también suman la meta',
  floorBudget.targetKcal === 1500 && floorBudget.basalKcal + floorBudget.activeKcal + floorBudget.adjustmentKcal === 1500,
  floorBudget
);

const loggedFood = (logId: string, calories: number, mealType: FoodLog['mealType']): FoodLog => ({
  logId,
  profileId: 'p1',
  timestamp: new Date(2026, 9, 23, 9).getTime(),
  mealType,
  foodName: 'Avena',
  brand: null,
  quantity: null,
  quantityUnit: 'g',
  gramsPerPiece: null,
  calories,
  proteinG: null,
  carbsG: null,
  fatG: null,
  sourceType: 'MANUAL',
  externalId: null,
  photoUri: null,
  description: null,
});
const twoHalves = [loggedFood('a', 100.6, 'BREAKFAST'), loggedFood('b', 100.6, 'LUNCH')];
const dayNutrition = summarizeDay(twoHalves);
check(
  'el total del día suma lo que se ve en cada alimento',
  dayNutrition.calories === 200 && dayNutrition.byMeal.BREAKFAST === 100 && dayNutrition.byMeal.LUNCH === 100,
  dayNutrition
);
const recognizedHalf: RecognizedFood = { name: 'Avena', quantity: 50, unit: 'g', gramsPerPiece: null, calories: 100.6, proteinG: null, carbsG: null, fatG: null };
check('igual el total de lo que reconoce la foto', totalCalories([recognizedHalf, recognizedHalf]) === 200);
const [pastSummary] = summarizeDays(
  twoHalves,
  [{ day: '2026-10-23', totalKcal: null, activeKcal: 300.7, basalKcal: null, steps: null, intakeKcal: null }],
  () => 1754.6,
  new Date(2026, 9, 24, 12).getTime()
);
check(
  'en el historial, reposo + actividad es lo gastado y el balance cuadra',
  pastSummary.intakeKcal === 200 && pastSummary.basalKcal === 1754 && pastSummary.activeKcal === 300 &&
    pastSummary.burnedKcal === 2054 && pastSummary.balanceKcal === -1854,
  pastSummary
);

// --- Samsung Health's activity over Health Connect's ------------------------------
const hcDays: DailyEnergy[] = [
  { day: '2026-10-22', totalKcal: 2100, activeKcal: 312, basalKcal: 1790, steps: 9000, intakeKcal: 1800 },
  { day: '2026-10-23', totalKcal: 1500, activeKcal: 217, basalKcal: 1300, steps: 7000, intakeKcal: null },
];
const watchDays: DailyActivity[] = [
  { day: '2026-10-21', activeKcal: 640, totalKcal: 2500 },
  { day: '2026-10-22', activeKcal: null, totalKcal: null },
  { day: '2026-10-23', activeKcal: 508, totalKcal: 1900 },
];
const merged = withWatchActivity(hcDays, watchDays);
const mergedDay = (day: string) => JSON.stringify(merged.find((entry) => entry.day === day));
check('Samsung reemplaza las activas de Health Connect y deja lo demás', mergedDay('2026-10-23') === JSON.stringify({ ...hcDays[1], activeKcal: 508 }), merged);
check('un día sin cifra de Samsung se queda como estaba', mergedDay('2026-10-22') === JSON.stringify(hcDays[0]));
check(
  'un día que solo tiene Samsung entra con sus activas',
  mergedDay('2026-10-21') === JSON.stringify({ day: '2026-10-21', totalKcal: null, activeKcal: 640, basalKcal: null, steps: null, intakeKcal: null }),
  mergedDay('2026-10-21')
);
check('no cambia los días que recibe', hcDays[1].activeKcal === 217 && merged.length === 3);
check('sin Samsung, los días quedan igual', JSON.stringify(withWatchActivity(hcDays, [])) === JSON.stringify(hcDays));

const watchFigure = activityFrom({ activeKcal: 217, totalKcal: 1500, basalKcal: 1300 }, 508);
check('la cifra de Samsung es la actividad', watchFigure?.kcal === 508 && watchFigure.source === 'WATCH', watchFigure);
const watchZero = activityFrom({ activeKcal: 0, totalKcal: 2000, basalKcal: 1800 }, 0);
check('un cero de Samsung sigue la regla del total menos reposo, como al importar', watchZero?.kcal === 200 && watchZero.source === 'TOTAL_MINUS_BASAL', watchZero);
const watchOnly = activityFrom({ activeKcal: null, totalKcal: null, basalKcal: null }, 508);
check('sin Health Connect, Samsung basta', watchOnly?.kcal === 508 && watchOnly.source === 'WATCH', watchOnly);
check('sin Samsung, como antes', activityFrom({ activeKcal: 450, totalKcal: 2400, basalKcal: 1800 }, null)?.source === 'ACTIVE');

// --- Muscle and water from Samsung Health ------------------------------------------
const T = new Date(2026, 9, 22, 7, 30).getTime();
const MIN = 60_000;
const measured = (measurementId: string, recordedAt: number, extra: Partial<BodyMeasurement> = {}): BodyMeasurement => ({
  measurementId,
  profileId: 'p1',
  recordedAt,
  weightKg: 80,
  fatMassKg: null,
  bodyFatPct: 20,
  skeletalMuscleKg: null,
  bodyWaterKg: null,
  boneMassKg: null,
  notes: null,
  source: 'HEALTH_CONNECT',
  externalId: `hc-${measurementId}`,
  ...extra,
});
const reading = (recordedAt: number, skeletalMuscleKg: number | null = 35.84, bodyWaterKg: number | null = 46.12): WatchComposition => ({
  recordedAt,
  skeletalMuscleKg,
  bodyWaterKg,
});
const fillsJson = (measurements: BodyMeasurement[], readings: WatchComposition[]) =>
  JSON.stringify(watchCompositionFills(measurements, readings));

check(
  'llena músculo y agua de la medición del mismo momento',
  fillsJson([measured('a', T)], [reading(T + 30_000)]) === JSON.stringify([{ measurementId: 'a', skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 }]),
  watchCompositionFills([measured('a', T)], [reading(T + 30_000)])
);
check(
  'lo escrito a mano se queda: solo llena lo vacío',
  fillsJson([measured('a', T, { skeletalMuscleKg: 35.8 })], [reading(T)]) === JSON.stringify([{ measurementId: 'a', skeletalMuscleKg: null, bodyWaterKg: 46.12 }])
);
check('una medición completa no cambia', fillsJson([measured('a', T, { skeletalMuscleKg: 35.8, bodyWaterKg: 46.1 })], [reading(T)]) === '[]');
check(
  'y se queda con su lectura, que no cae en la vecina',
  fillsJson([measured('a', T, { skeletalMuscleKg: 35.8, bodyWaterKg: 46.1 }), measured('b', T + 4 * MIN)], [reading(T)]) === '[]'
);
check('a más de 10 minutos ya es otra medición', fillsJson([measured('a', T)], [reading(T + 11 * MIN)]) === '[]');
check(
  'gana la lectura más cercana',
  fillsJson([measured('a', T)], [reading(T + 2 * MIN, 30, 40), reading(T + 30_000)]) === JSON.stringify([{ measurementId: 'a', skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 }])
);
check(
  'una lectura llena una sola medición',
  fillsJson([measured('a', T), measured('b', T + MIN)], [reading(T + 20_000)]) === JSON.stringify([{ measurementId: 'a', skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 }])
);
check(
  'dos mediciones seguidas, cada una con la suya',
  fillsJson([measured('a', T), measured('b', T + 3 * MIN)], [reading(T + 3 * MIN, 36, 47), reading(T, 35, 46)]) ===
    JSON.stringify([
      { measurementId: 'a', skeletalMuscleKg: 35, bodyWaterKg: 46 },
      { measurementId: 'b', skeletalMuscleKg: 36, bodyWaterKg: 47 },
    ])
);
check('una lectura sin músculo ni agua no llena nada', fillsJson([measured('a', T)], [reading(T, null, null)]) === '[]');
check('sin mediciones guardadas no inventa ninguna', fillsJson([], [reading(T)]) === '[]');

// --- Maintenance going by the weight -----------------------------------------------
const OM_TODAY = '2026-10-27';
const omDay = (offset: number) => localDayKey(new Date(`${OM_TODAY}T12:00:00`).getTime() + offset * 86_400_000);
const omAt = (offset: number, hour = 7) => new Date(`${omDay(offset)}T${String(hour).padStart(2, '0')}:00:00`).getTime();
const loggedDay = (offset: number, intakeKcal: number, burnedKcal: number | null = 2250): DaySummary => ({
  day: omDay(offset),
  intakeKcal,
  burnedKcal,
  burnedSource: burnedKcal == null ? null : 'BMR_ACTIVE',
  basalKcal: null,
  activeKcal: null,
  targetKcal: null,
  steps: null,
  balanceKcal: null,
  rating: null,
  unratedReason: null,
  inProgress: offset === 0,
});
/** Every finished day of the window, from 28 days ago to yesterday. */
const fourWeeks = (intake: (offset: number) => number, burned: number | null = 2250) =>
  Array.from({ length: 28 }, (_, index) => loggedDay(index - 28, intake(index - 28), burned));
/** Weigh-ins every `step` days on a straight line that starts at 80 kg. */
const weighIns = (kgPerWeek: number, from = -28, to = 0, step = 2) => {
  const list: BodyMeasurement[] = [];
  for (let offset = from; offset <= to; offset += step) {
    list.push(measured(`w${offset}`, omAt(offset), { weightKg: 80 + ((offset - from) * kgPerWeek) / 7 }));
  }
  return list;
};

const losing = observedMaintenance(fourWeeks(() => 2100), weighIns(-0.25), OM_TODAY);
check(
  'bajando 0.25 kg por semana: lo que comes más lo que sale de tus reservas',
  losing.status === 'READY' && losing.intakeKcal === 2100 && losing.fromStoresKcal === 275 && losing.kcal === 2375,
  losing
);
check('el ritmo del peso va en kg por semana', losing.status === 'READY' && near(losing.weeklyChangeKg, -0.25, 1e-9), losing);
check('junto a lo que estimó la app esos días', losing.status === 'READY' && losing.estimatedKcal === 2250, losing);
check('cuenta los 28 días terminados y todos los pesajes', losing.loggedDays === 28 && losing.skippedDays === 0 && losing.weighInDays === 15 && losing.weighInSpanDays === 28, losing);

const steady = observedMaintenance(fourWeeks(() => 2100), weighIns(0), OM_TODAY);
check('si tu peso no se movió, tu mantenimiento es lo que comiste', steady.status === 'READY' && steady.kcal === 2100 && steady.fromStoresKcal === 0, steady);

const gaining = observedMaintenance(fourWeeks(() => 2600), weighIns(0.1), OM_TODAY);
check('si subiste, lo que se guardó resta', gaining.status === 'READY' && gaining.fromStoresKcal === -110 && gaining.kcal === 2490, gaining);

const withGap = fourWeeks(() => 2100).map((day) => (day.day === omDay(-10) ? loggedDay(-10, 600, 3000) : day));
const gap = observedMaintenance(withGap, weighIns(-0.25), OM_TODAY);
check(
  'un día con menos de la mitad de lo que gastaste no cuenta, ni para la comida ni para la estimación',
  gap.status === 'READY' && gap.loggedDays === 27 && gap.skippedDays === 1 && gap.intakeKcal === 2100 && gap.estimatedKcal === 2250,
  gap
);
const half = observedMaintenance(
  fourWeeks(() => 2100).map((day) => (day.day === omDay(-10) ? loggedDay(-10, 1125) : day)),
  weighIns(-0.25),
  OM_TODAY
);
check('justo la mitad sí cuenta', half.status === 'READY' && half.loggedDays === 28 && half.intakeKcal === 2065, half);

const bounded = observedMaintenance([loggedDay(0, 400), loggedDay(-29, 5000), ...fourWeeks(() => 2100)], weighIns(-0.25), OM_TODAY);
check(
  'no cuenta hoy, que va a medias, ni días de antes de las 4 semanas',
  bounded.status === 'READY' && bounded.loggedDays === 28 && bounded.skippedDays === 0 && bounded.intakeKcal === 2100,
  bounded
);

const noBurn = observedMaintenance(fourWeeks(() => 2100, null), weighIns(-0.25), OM_TODAY);
check('sin estimación de la app, igual calcula', noBurn.status === 'READY' && noBurn.kcal === 2375 && noBurn.estimatedKcal === null, noBurn);

const fewDays = observedMaintenance(fourWeeks(() => 2100).slice(-13), weighIns(-0.25), OM_TODAY);
check(
  'con 13 días con comida faltan datos, y los pesajes cuentan desde el primero de esos días',
  fewDays.status === 'NEEDS_DATA' && fewDays.loggedDays === 13 && fewDays.weighInDays === 7 && fewDays.weighInSpanDays === 12,
  fewDays
);
const twoWeeks = observedMaintenance(fourWeeks(() => 2100).slice(-14), weighIns(-0.25), OM_TODAY);
check('con 14 días y pesajes de 2 semanas ya alcanza', twoWeeks.status === 'READY' && twoWeeks.loggedDays === 14 && twoWeeks.fromStoresKcal === 275, twoWeeks);

const threeWeighIns = observedMaintenance(fourWeeks(() => 2100), weighIns(-0.25, -28, 0, 14), OM_TODAY);
check('con 3 pesajes faltan datos', threeWeighIns.status === 'NEEDS_DATA' && threeWeighIns.weighInDays === 3 && threeWeighIns.weighInSpanDays === 28, threeWeighIns);
const shortSpan = observedMaintenance(fourWeeks(() => 2100), weighIns(-0.25, -12, 0, 4), OM_TODAY);
check('4 pesajes en menos de 2 semanas no alcanzan', shortSpan.status === 'NEEDS_DATA' && shortSpan.weighInDays === 4 && shortSpan.weighInSpanDays === 12, shortSpan);
const sameDay = observedMaintenance(
  fourWeeks(() => 2100),
  [...weighIns(-0.25, -28, 0, 14), measured('noche', omAt(0, 21), { weightKg: 79.5 })],
  OM_TODAY
);
check('dos pesajes el mismo día cuentan como uno', sameDay.status === 'NEEDS_DATA' && sameDay.weighInDays === 3, sameDay);

const lateStart = observedMaintenance(
  fourWeeks(() => 2100).slice(-20),
  [measured('viejo', omAt(-27), { weightKg: 95 }), ...weighIns(-0.25)],
  OM_TODAY
);
check(
  'un pesaje de antes del primer día con comida no inclina el ritmo',
  lateStart.status === 'READY' && lateStart.weighInDays === 11 && lateStart.fromStoresKcal === 275,
  lateStart
);

const watery = observedMaintenance(
  fourWeeks(() => 2100),
  weighIns(-0.25).map((measurement) => (measurement.measurementId === 'w0' ? { ...measurement, weightKg: measurement.weightKg + 1 } : measurement)),
  OM_TODAY
);
check(
  'un kilo de agua en el último pesaje mueve poco la cifra: usa todos los pesajes, no solo el primero y el último',
  watery.status === 'READY' && Math.abs(watery.kcal - 2375) < 100,
  watery
);

check(
  'con pesajes en línea recta el rango se cierra en la cifra, y cualquier diferencia cuenta',
  losing.status === 'READY' && losing.lowKcal === 2375 && losing.highKcal === 2375 && losing.estimateCheck === 'UNDER',
  losing
);
// Worked by hand: slope −0.2 kg a week, residuals ∓0.08 and ±0.12 kg, standard error 0.04/7 kg a day,
// t = 3.182 with 3 degrees of freedom: 3.182 × 0.04/7 × 7,700 = 140 kcal.
const scattered = [[-28, 80.0], [-21, 80.0], [-14, 79.6], [-7, 79.6], [0, 79.2]].map(([offset, kg]) =>
  measured(`n${offset}`, omAt(offset), { weightKg: kg })
);
const ranged = observedMaintenance(fourWeeks(() => 2100), scattered, OM_TODAY);
check(
  'el rango de 95 % sale del error estándar de la pendiente con t de Student',
  ranged.status === 'READY' && ranged.fromStoresKcal === 220 && ranged.kcal === 2320 && ranged.lowKcal === 2180 && ranged.highKcal === 2460,
  ranged
);
check('dentro de un rango de ±10 % o menos, la estimación va bien', ranged.status === 'READY' && ranged.estimateCheck === 'FITS', ranged);
const under = observedMaintenance(fourWeeks(() => 2100, 1900), scattered, OM_TODAY);
check('abajo del rango, la estimación se queda corta', under.status === 'READY' && under.estimateCheck === 'UNDER', under);
const over = observedMaintenance(fourWeeks(() => 2100, 2700), scattered, OM_TODAY);
check('arriba del rango, la estimación se pasa', over.status === 'READY' && over.estimateCheck === 'OVER', over);
const slightlyUnder = observedMaintenance(fourWeeks(() => 2100, 2150), scattered, OM_TODAY);
check(
  'abajo del rango aunque sea por menos de 10 %, también se queda corta',
  slightlyUnder.status === 'READY' && slightlyUnder.estimateCheck === 'UNDER',
  slightlyUnder
);

// The same line with residuals 2.5 times bigger: the margin grows to 3.182 × 2.5 × 0.04/7 × 7,700 = 350, ±15 %.
const looser = [[-28, 79.88], [-21, 80.18], [-14, 79.48], [-7, 79.78], [0, 79.08]].map(([offset, kg]) =>
  measured(`l${offset}`, omAt(offset), { weightKg: kg })
);
const medium = observedMaintenance(fourWeeks(() => 2100), looser, OM_TODAY);
check(
  'dentro de un rango de más de ±10 % todavía no se puede saber',
  medium.status === 'READY' && medium.kcal === 2320 && medium.lowKcal === 1970 && medium.highKcal === 2670 && medium.estimateCheck === 'UNCLEAR',
  medium
);

const sparse = [[-28, 80.0], [-14, 81.0], [-7, 79.0], [0, 79.6]].map(([offset, kg]) =>
  measured(`s${offset}`, omAt(offset), { weightKg: kg })
);
const wide = observedMaintenance(fourWeeks(() => 2100), sparse, OM_TODAY);
check(
  'con 4 pesajes dispersos el rango es enorme y todavía no se puede saber',
  wide.status === 'READY' && wide.highKcal - wide.lowKcal > 2000 && wide.estimateCheck === 'UNCLEAR',
  wide
);
const wideOver = observedMaintenance(fourWeeks(() => 2100, 2700), sparse, OM_TODAY);
check(
  'a más de 10 % pero dentro del rango tampoco se puede saber',
  wideOver.status === 'READY' && wideOver.estimateCheck === 'UNCLEAR',
  wideOver
);
const wideFar = observedMaintenance(fourWeeks(() => 2100, 4000), sparse, OM_TODAY);
check(
  'aunque el rango sea amplio, si la estimación queda fuera lo dice',
  wideFar.status === 'READY' && wideFar.highKcal < 4000 && wideFar.estimateCheck === 'OVER',
  wideFar
);
check('sin estimación no hay veredicto', noBurn.status === 'READY' && noBurn.estimateCheck === null, noBurn);

// --- Trend over days, not over weigh-ins ----------------------------------------------
const exact = (a: number | null | undefined, b: number) => near(a, b, 1e-9);
const emaLast = (entries: [number, number][]) => {
  const trend = exponentialMovingAverage(entries.map(([offset, value]) => ({ t: omAt(offset), value })));
  return trend[trend.length - 1].value;
};
check(
  'con un pesaje diario, alpha es 2 / (7 + 1) como antes',
  exact(emaLast([[-2, 80], [-1, 82]]), 80.5) && exact(emaLast([[-2, 80], [-1, 82], [0, 82]]), 80.875),
  [emaLast([[-2, 80], [-1, 82]]), emaLast([[-2, 80], [-1, 82], [0, 82]])]
);
/** Closed form of the daily EMA (alpha 0.25) along a straight line from `from` to `to` over `days`, starting at `start`. */
const ramp = (start: number, from: number, to: number, days: number) => {
  const decay = 0.75 ** days;
  return to - ((to - from) / days) * 3 * (1 - decay) + (start - from) * decay;
};
check('3 días sin pesarte se llenan en línea recta', exact(emaLast([[-3, 80], [0, 82]]), 80.84375) && exact(ramp(80, 80, 82, 3), 80.84375), emaLast([[-3, 80], [0, 82]]));
const everyThird = emaLast([[-9, 80], [-6, 79.7], [-3, 79.4], [0, 79.1]]);
const daily = emaLast(Array.from({ length: 10 }, (_, index): [number, number] => [index - 9, 80 - 0.1 * index]));
check('pesarte cada 3 días en una recta da la misma tendencia que pesarte diario en ella', exact(everyThird, daily), { everyThird, daily });
const afterGap = emaLast([[-14, 84], [0, 83]]);
check(
  'dos semanas sin pesarte: la tendencia ni se queda en 84 ni salta a 83',
  exact(afterGap, ramp(84, 84, 83, 14)) && afterGap > 83.15 && afterGap < 83.25,
  afterGap
);
const hours = exponentialMovingAverage([
  { t: omAt(-1, 6), value: 80 },
  { t: omAt(0, 23), value: 82 },
]);
check('cuentan los días de calendario, no las horas entre pesajes', exact(hours[1].value, 80.5), hours);

const lastTrend = ramp(ramp(84, 84, 83, 7), 83, 83, 7);
// The reading at −3 sits on the straight line between −7 and 0, so the trend is the same as without it.
const weekly = buildMetricSeries(
  [
    measured('e1', omAt(-14), { weightKg: 84 }),
    measured('e2', omAt(-7), { weightKg: 83 }),
    measured('e3', omAt(-3), { weightKg: 83 }),
    measured('e4', omAt(0), { weightKg: 83 }),
  ],
  'weightKg',
  null
);
check('la tendencia de la gráfica y del plan cuenta los días entre pesajes', weekly.latestTrend != null && exact(weekly.latestTrend.value, lastTrend), weekly);
// Line through (−14, 84), (−7, 83), (−3, 83), (0, 83): slope −8 / 110 = −4/55 kg a day.
check(
  'el ritmo semanal y el cambio salen de la recta por todos los pesajes, no de los extremos de la tendencia',
  weekly.weeklyRate != null && exact(weekly.weeklyRate, -28 / 55) && weekly.change != null && exact(weekly.change, -56 / 55),
  weekly
);
check('justo con 4 días en 2 semanas ya hay ritmo', weekly.readingDays === 4 && weekly.spanDays === 14 && weekly.weeklyRate != null, weekly);
const threeDays = buildMetricSeries(
  [measured('e1', omAt(-14), { weightKg: 84 }), measured('e2', omAt(-7), { weightKg: 83 }), measured('e3', omAt(0), { weightKg: 83 })],
  'weightKg',
  null
);
// Line through (−14, 84), (−7, 83), (0, 83): slope −1/14 kg a day, so −1 kg over the 14 days.
check(
  'con 3 días de pesaje no hay ritmo, pero el cambio sí se muestra',
  threeDays.weeklyRate === null &&
    threeDays.change != null &&
    exact(threeDays.change, -1) &&
    threeDays.readingDays === 3 &&
    threeDays.spanDays === 14,
  threeDays
);
const closeTogether = buildMetricSeries(
  [-10, -8, -5, -2, 0].map((offset, index) => measured(`c${index}`, omAt(offset), { weightKg: 84 - 0.1 * index })),
  'weightKg',
  null
);
check(
  'con 5 días de pesaje en menos de 2 semanas tampoco hay ritmo',
  closeTogether.weeklyRate === null && closeTogether.readingDays === 5 && closeTogether.spanDays === 10,
  closeTogether
);
const oneReading = buildMetricSeries([measured('e1', omAt(0), { weightKg: 84 })], 'weightKg', null);
check('con un solo día no hay ritmo ni cambio', oneReading.weeklyRate === null && oneReading.change === null, oneReading);

// --- Goal card ----------------------------------------------------------------------------
const goal75 = { metric: 'weightKg' as const, target: 75 };
const PROJECTED_AT = omAt(0, 12);
const onTrack = projectGoal(goal75, weekly, PROJECTED_AT);
const expectedDays = Math.ceil(((75 - lastTrend) / (-28 / 55)) * 7);
check(
  'con el mínimo, la meta da fecha con el ritmo de la recta',
  onTrack?.status === 'ON_TRACK' &&
    onTrack.daysRemaining === expectedDays &&
    onTrack.etaAt === PROJECTED_AT + expectedDays * 86_400_000,
  { onTrack, expectedDays }
);
const needsData = projectGoal(goal75, threeDays, PROJECTED_AT);
check(
  'sin el mínimo, la meta dice que faltan pesajes y cuántos hay, en vez de tendencia plana',
  needsData?.status === 'NEEDS_DATA' &&
    needsData.etaAt === null &&
    needsData.daysRemaining === null &&
    needsData.readingDays === 3 &&
    needsData.spanDays === 14,
  needsData
);
const reachedFew = projectGoal({ metric: 'weightKg', target: 83 }, threeDays, PROJECTED_AT);
check('si ya llegaste lo dice, aunque falten pesajes', reachedFew?.status === 'REACHED', reachedFew);
const fourDays = (values: number[]) =>
  buildMetricSeries(
    [-14, -7, -3, 0].map((offset, index) => measured(`s${index}`, omAt(offset), { weightKg: values[index] })),
    'weightKg',
    null
  );
const flat = projectGoal(goal75, fourDays([80, 80, 80, 80]), PROJECTED_AT);
check('con el mínimo y el peso quieto: tendencia plana', flat?.status === 'STALLED', flat);
const rising = projectGoal(goal75, fourDays([80, 80.5, 80.8, 81]), PROJECTED_AT);
check('con el mínimo y el peso subiendo: te estás alejando', rising?.status === 'MOVING_AWAY', rising);
const realNow = Date.now;
Date.now = () => PROJECTED_AT;
const lastMonth = buildMetricSeries(
  [-45, -29, -20, -13, -6, 0].map((offset, index) => measured(`g${index}`, omAt(offset), { weightKg: 84 - 0.1 * index })),
  'weightKg',
  GOAL_PACE_DAYS
);
Date.now = realNow;
check('la meta mira el último mes: el pesaje de hace 45 días no cuenta', lastMonth.readingDays === 5 && lastMonth.spanDays === 29, lastMonth);

async function importTests() {
  const NOW = new Date(2026, 9, 23, 22, 0).getTime();
  const source = {
    read: async () => ({ measurements: [], energy: hcDays, received: ['ENERGY_ACTIVE'] }),
  } as unknown as HealthDataSource;
  const stored: DailyEnergy[][] = [];
  const calls: string[] = [];
  const filled: unknown[] = [];
  const deps = (activity?: ActivityDataSource) => ({
    source,
    activity,
    measurements: {
      importFromHealthConnect: async () => {
        calls.push('importar');
        return 0;
      },
      listByProfile: async () => {
        calls.push('leer');
        return [measured('a', T), measured('b', T + 2 * 86_400_000, { skeletalMuscleKg: 35.8, bodyWaterKg: 46.1 })];
      },
      fillComposition: async (fills: readonly unknown[]) => {
        calls.push('llenar');
        filled.push(fills);
        return fills.length;
      },
    } as unknown as MeasurementRepository,
    energy: {
      upsertMany: async (_profileId: string, entries: readonly DailyEnergy[]) => {
        stored.push([...entries]);
      },
    } as unknown as EnergyLogRepository,
  });
  const reads: [number, number][] = [];
  const compositionReads: [number, number][] = [];
  const samsung: ActivityDataSource = {
    status: async () => ({ access: 'GRANTED', bodyComposition: true, problem: null, detail: null }),
    requestAccess: async () => ({ access: 'GRANTED', bodyComposition: true, problem: null, detail: null }),
    readDaily: async (since, until) => {
      reads.push([since, until]);
      return watchDays;
    },
    readBodyComposition: async (since, until) => {
      compositionReads.push([since, until]);
      return [reading(T + 30_000), reading(T + 2 * 86_400_000)];
    },
  };

  const withSamsung = await importHealthData(deps(samsung), 'p1', 7, NOW);
  check('guarda las activas de Samsung', stored[0]?.find((entry) => entry.day === '2026-10-23')?.activeKcal === 508, stored[0]);
  check('cuenta los días que vinieron de Samsung', withSamsung.watchDays === 2 && withSamsung.daysImported === 3, withSamsung);
  check('lee Samsung en la misma ventana', JSON.stringify(reads) === JSON.stringify([[NOW - 7 * 86_400_000, NOW]]), reads);
  check('busca la composición de todo un año, para llenar también las viejas', JSON.stringify(compositionReads) === JSON.stringify([[NOW - 365 * 86_400_000, NOW]]), compositionReads);
  check('llena después de importar, con lo que quedó guardado', calls.join() === 'importar,leer,llenar', calls);
  check(
    'solo llena la medición a la que le faltaba',
    JSON.stringify(filled[0]) === JSON.stringify([{ measurementId: 'a', skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 }]) && withSamsung.compositionFilled === 1,
    { filled, withSamsung }
  );

  calls.length = 0;
  const failing: ActivityDataSource = {
    ...samsung,
    readDaily: async () => {
      throw new Error('Samsung Health no responde');
    },
    readBodyComposition: async () => {
      throw new Error('Samsung Health no responde');
    },
  };
  const afterFailure = await importHealthData(deps(failing), 'p1', 7, NOW);
  check('si Samsung falla, igual guarda lo de Health Connect', JSON.stringify(stored[1]) === JSON.stringify(hcDays) && afterFailure.watchDays === 0, { stored: stored[1], afterFailure });
  check('y no llena nada', afterFailure.compositionFilled === 0 && calls.join() === 'importar', { calls, afterFailure });

  const unread = await importHealthData(deps({ ...samsung, readDaily: async () => null, readBodyComposition: async () => null }), 'p1', 7, NOW);
  check('si Samsung no se puede leer, igual', JSON.stringify(stored[2]) === JSON.stringify(hcDays) && unread.watchDays === 0 && unread.compositionFilled === 0);

  calls.length = 0;
  const without = await importHealthData(deps(), 'p1', 7, NOW);
  check('sin Samsung, como antes', JSON.stringify(stored[3]) === JSON.stringify(hcDays) && without.watchDays === 0 && without.daysImported === 2, without);
  check('sin Samsung no toca las mediciones guardadas', without.compositionFilled === 0 && calls.join() === 'importar', calls);

  calls.length = 0;
  const savedBefore = stored.length;
  let answerDaily!: (days: typeof watchDays | null) => void;
  let answerComposition!: (points: ReturnType<typeof reading>[] | null) => void;
  const slow: ActivityDataSource = {
    ...samsung,
    readDaily: () => new Promise((resolve) => (answerDaily = resolve)),
    readBodyComposition: () => new Promise((resolve) => (answerComposition = resolve)),
  };
  const pending = importHealthData(deps(slow), 'p1', 7, NOW);
  await new Promise((resolve) => setImmediate(resolve));
  check('guarda las mediciones sin esperar a Samsung Health', calls.join() === 'importar', calls);
  check('pero las calorías sí lo esperan, para no mostrar primero las de Health Connect', stored.length === savedBefore, stored.length);
  answerDaily(watchDays);
  await new Promise((resolve) => setImmediate(resolve));
  check('cuando contesta, guarda sus calorías', stored[savedBefore]?.find((entry) => entry.day === '2026-10-23')?.activeKcal === 508, stored[savedBefore]);
  answerComposition([reading(T + 30_000)]);
  const late = await pending;
  check('y llena el músculo y el agua al final', calls.join() === 'importar,leer,llenar' && late.watchDays === 2 && late.compositionFilled === 1, { calls, late });
}

// An import left waiting forever ends the process without a word; that is a failure too.
let finished = false;
process.on('exit', () => {
  if (!finished) {
    console.log('FALLA: las pruebas no terminaron');
    process.exitCode = 1;
  }
});

void importTests()
  .catch((error: unknown) => check('las pruebas de importación terminan sin error', false, String(error)))
  .then(() => {
    finished = true;
    console.log(`\n${passed} correctas, ${failed} fallidas`);
    if (failed > 0) process.exitCode = 1;
  });
