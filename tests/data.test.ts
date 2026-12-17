import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { createBackupStore } from '@/data/local/backupStore';
import { createCustomFoodRepository } from '@/data/local/customFoodRepository';
import { createMaintenanceRepository } from '@/data/local/maintenanceRepository';
import { createMeasurementRepository } from '@/data/local/measurementRepository';
import { migrateDbIfNeeded } from '@/data/local/schema';
import type { CustomFoodDraft } from '@/domain/entities/customFood';
import { parseBackup } from '@/domain/sync/backupValidation';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed += 1;
  else {
    failed += 1;
    console.log(`FALLA: ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}

type Param = string | number | null;

/** The part of expo-sqlite the repositories use, over Node's own SQLite. */
function open() {
  const db = new DatabaseSync(':memory:');
  const flat = (params: unknown[]) =>
    (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as Param[];
  const adapter = {
    async execAsync(sql: string) {
      db.exec(sql);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const result = db.prepare(sql).run(...flat(params));
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    async getFirstAsync(sql: string, ...params: unknown[]) {
      return db.prepare(sql).get(...flat(params)) ?? null;
    },
    async getAllAsync(sql: string, ...params: unknown[]) {
      return db.prepare(sql).all(...flat(params));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { db, sqlite: adapter as unknown as SQLiteDatabase };
}

const version = (db: DatabaseSync) => (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
const hasTable = (db: DatabaseSync, name: string) =>
  db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) != null;
const count = (db: DatabaseSync, table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

function addProfile(db: DatabaseSync, profileId = 'p1') {
  db.prepare(
    `INSERT INTO user_profiles (profile_id, google_id, display_name, email, height_cm, gender, date_of_birth, created_at)
     VALUES (?, ?, 'Prueba', '', 175, 'MALE', '1990-01-01', 0)`
  ).run(profileId, `g-${profileId}`);
}

function addFoodLog(db: DatabaseSync, profileId = 'p1') {
  db.prepare(
    `INSERT INTO food_logs (log_id, profile_id, timestamp, food_name, calories, meal_type, quantity_g, quantity_unit, source_type)
     VALUES (?, ?, 1000, 'Tortilla de maíz', 130, 'BREAKFAST', 60, 'g', 'MANUAL')`
  ).run(`log-${Math.random()}`, profileId);
}

const draft = (name: string, extra: Partial<CustomFoodDraft> = {}): CustomFoodDraft => ({
  name,
  brand: null,
  quantity: 100,
  unit: 'g',
  gramsPerPiece: null,
  calories: 100,
  proteinG: null,
  carbsG: null,
  fatG: null,
  ...extra,
});

async function main() {
  // --- Migrations ------------------------------------------------------------
  const fresh = open();
  await migrateDbIfNeeded(fresh.sqlite);
  check('una base nueva llega a la versión 10', version(fresh.db) === 10, version(fresh.db));
  check('y tiene la tabla custom_foods', hasTable(fresh.db, 'custom_foods'));

  const upgraded = open();
  await migrateDbIfNeeded(upgraded.sqlite);
  upgraded.db.exec('DROP TABLE custom_foods; PRAGMA user_version = 9;');
  addProfile(upgraded.db);
  addFoodLog(upgraded.db);
  await migrateDbIfNeeded(upgraded.sqlite);
  check('una base en la versión 9 sube a la 10', version(upgraded.db) === 10, version(upgraded.db));
  check('crea custom_foods al subir', hasTable(upgraded.db, 'custom_foods'));
  check('sin tocar lo que ya había', count(upgraded.db, 'food_logs') === 1 && count(upgraded.db, 'user_profiles') === 1);
  await migrateDbIfNeeded(upgraded.sqlite);
  check('correrla otra vez no hace nada', version(upgraded.db) === 10 && count(upgraded.db, 'food_logs') === 1);

  // --- Repository --------------------------------------------------------------
  const { db, sqlite } = open();
  await migrateDbIfNeeded(sqlite);
  addProfile(db);
  addFoodLog(db);
  let mutations = 0;
  const repo = createCustomFoodRepository(sqlite, () => {
    mutations += 1;
  });

  const carrot = await repo.create('p1', draft('Zanahoria baby'));
  const oats = await repo.create('p1', draft('Ávena', { brand: 'Quaker', quantity: 40, calories: 150, proteinG: 5, carbsG: 27, fatG: 2.5 }));
  const yogurt = await repo.create('p1', draft('yogur', { quantity: 250, unit: 'ml', calories: 160 }));
  check('crear devuelve el alimento guardado', oats.name === 'Ávena' && oats.brand === 'Quaker' && oats.quantity === 40 && oats.fatG === 2.5 && oats.profileId === 'p1', oats);
  check('con id y fechas', typeof oats.foodId === 'string' && oats.foodId.length > 10 && oats.createdAt > 0 && oats.createdAt === oats.updatedAt, oats);
  check('guarda los mililitros', yogurt.unit === 'ml', yogurt.unit);
  check('sin marca queda en null', carrot.brand === null && carrot.proteinG === null, carrot);

  const list = await repo.listByProfile('p1');
  check('ordena por nombre en español: la Á va con la A', list.map((food) => food.name).join(' | ') === 'Ávena | yogur | Zanahoria baby', list.map((food) => food.name));
  check('otro perfil no ve nada', (await repo.listByProfile('otro')).length === 0);

  await new Promise((resolve) => setTimeout(resolve, 5));
  const edited = await repo.update(oats.foodId, draft('Avena en hojuelas', { brand: 'Quaker', quantity: 40, calories: 148, gramsPerPiece: 40 }));
  check('editar cambia los datos', edited.name === 'Avena en hojuelas' && edited.calories === 148 && edited.gramsPerPiece === 40 && edited.proteinG === null, edited);
  check('y la fecha de cambio, no la de creación', edited.createdAt === oats.createdAt && edited.updatedAt > oats.updatedAt, [edited.createdAt, edited.updatedAt]);
  check('leer por id', (await repo.getById(yogurt.foodId))?.name === 'yogur');
  check('un id desconocido da null', (await repo.getById('nada')) === null);

  let zeroRefused = false;
  try {
    await repo.create('p1', draft('Sin porción', { quantity: 0 }));
  } catch {
    zeroRefused = true;
  }
  check('la base rechaza una porción en cero', zeroRefused);

  await repo.remove(carrot.foodId);
  check('borrar lo quita', (await repo.listByProfile('p1')).length === 2);
  check('cada cambio avisa a las pantallas', mutations === 5, mutations);

  // --- Backup ------------------------------------------------------------------
  const store = createBackupStore(sqlite, () => {});
  const snapshot = await store.exportSnapshot();
  check('el respaldo es versión 3', snapshot.version === 3, snapshot.version);
  check('incluye Mis alimentos', snapshot.custom_foods?.length === 2, snapshot.custom_foods?.length);

  const restoredDb = open();
  await migrateDbIfNeeded(restoredDb.sqlite);
  const restoredStore = createBackupStore(restoredDb.sqlite, () => {});
  await restoredStore.restore(parseBackup(JSON.stringify(snapshot)));
  const restoredFoods = await createCustomFoodRepository(restoredDb.sqlite, () => {}).listByProfile('p1');
  const original = await repo.listByProfile('p1');
  check('restaurar devuelve los mismos alimentos, tal cual', JSON.stringify(restoredFoods) === JSON.stringify(original), [restoredFoods, original]);
  check('y el registro de comida', count(restoredDb.db, 'food_logs') === 1);

  const { custom_foods: _ignored, ...withoutFoods } = snapshot;
  await restoredStore.restore(parseBackup(JSON.stringify({ ...withoutFoods, version: 2 })));
  check('un respaldo viejo, sin la sección, deja Mis alimentos vacío', count(restoredDb.db, 'custom_foods') === 0 && count(restoredDb.db, 'user_profiles') === 1);

  // --- Muscle and water from the watch -------------------------------------------
  let measurementMutations = 0;
  const measurements = createMeasurementRepository(sqlite, () => {
    measurementMutations += 1;
  });
  const imported = (externalId: string, recordedAt: number) => ({
    externalId,
    recordedAt,
    weightKg: 80,
    fatMassKg: null,
    bodyFatPct: 20,
    skeletalMuscleKg: null,
    bodyWaterKg: null,
    boneMassKg: null,
    notes: null,
  });
  await measurements.importFromHealthConnect('p1', [imported('hc-1', 1000), imported('hc-2', 2000)]);
  const [second, first] = await measurements.listByProfile('p1');
  const { measurementId: _id, profileId: _profile, source: _source, externalId: _external, ...secondDraft } = second;
  await measurements.update(second.measurementId, { ...secondDraft, skeletalMuscleKg: 35.8 });

  measurementMutations = 0;
  const fills = [
    { measurementId: first.measurementId, skeletalMuscleKg: 35.84, bodyWaterKg: 46.12 },
    { measurementId: second.measurementId, skeletalMuscleKg: 36.01, bodyWaterKg: 46.3 },
  ];
  const changed = await measurements.fillComposition(fills);
  const firstAfter = await measurements.getById(first.measurementId);
  const secondAfter = await measurements.getById(second.measurementId);
  check('llena el músculo y el agua vacíos', firstAfter?.skeletalMuscleKg === 35.84 && firstAfter.bodyWaterKg === 46.12, firstAfter);
  check('lo escrito a mano se queda aunque llegue otro valor', secondAfter?.skeletalMuscleKg === 35.8 && secondAfter.bodyWaterKg === 46.3, secondAfter);
  check('cuenta las mediciones que cambiaron y avisa una vez', changed === 2 && measurementMutations === 1, { changed, measurementMutations });
  const again = await measurements.fillComposition(fills);
  check('llenar otra vez no cambia nada ni avisa', again === 0 && measurementMutations === 1, { again, measurementMutations });
  check('sin nada que llenar, nada', (await measurements.fillComposition([])) === 0 && measurementMutations === 1);
  await measurements.importFromHealthConnect('p1', [imported('hc-1', 1000)]);
  const reimported = await measurements.getById(first.measurementId);
  check('volver a importar de Health Connect no borra lo que llegó del reloj', reimported?.skeletalMuscleKg === 35.84 && reimported.bodyWaterKg === 46.12, reimported);

  // --- Clearing ----------------------------------------------------------------
  const maintenance = createMaintenanceRepository(sqlite, () => {});
  await maintenance.clearHistory('p1');
  check('borrar datos quita el registro de comida', count(db, 'food_logs') === 0);
  check('pero conserva Mis alimentos', count(db, 'custom_foods') === 2);
  await maintenance.clearEverything();
  check('borrar todo también los quita', count(db, 'custom_foods') === 0 && count(db, 'user_profiles') === 0);

  console.log(`\n${passed} correctas, ${failed} fallidas`);
  if (failed > 0) process.exitCode = 1;
}

void main().catch((error) => {
  console.log('ERROR', error);
  process.exitCode = 1;
});
