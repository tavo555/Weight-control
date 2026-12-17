import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'weight_control.db';

/** Bump this and append a migration block below whenever the schema changes. */
const DATABASE_VERSION = 10;

const MIGRATION_1 = `
CREATE TABLE user_profiles (
    profile_id TEXT PRIMARY KEY NOT NULL,
    google_id TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL,
    height_cm REAL NOT NULL,
    gender TEXT CHECK(gender IN ('MALE', 'FEMALE', 'OTHER')),
    date_of_birth TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    -- Optional target. Either one is enough to project a date from the trend.
    goal_weight_kg REAL,
    goal_body_fat_pct REAL
);

-- weight_kg, fat_mass_kg, skeletal_muscle_kg and body_water_kg are all absolute
-- masses read from the scale. body_fat_pct is stored as reported too, even though
-- it is redundant with fat_mass_kg, to preserve the device's own rounding.
-- BMI is never stored: it is derived from weight and the height on the profile.
CREATE TABLE body_measurements (
    measurement_id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    recorded_at INTEGER NOT NULL,
    weight_kg REAL NOT NULL,
    fat_mass_kg REAL,
    body_fat_pct REAL,
    skeletal_muscle_kg REAL,
    body_water_kg REAL,
    bone_mass_kg REAL,
    notes TEXT,
    source TEXT NOT NULL DEFAULT 'MANUAL' CHECK(source IN ('MANUAL', 'HEALTH_CONNECT')),
    -- Health Connect record id, so re-importing never duplicates a reading.
    external_id TEXT,
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

CREATE INDEX idx_measurements_profile_time
ON body_measurements(profile_id, recorded_at DESC);

CREATE UNIQUE INDEX idx_measurements_external
ON body_measurements(external_id) WHERE external_id IS NOT NULL;

CREATE TABLE food_logs (
    log_id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    food_name TEXT NOT NULL,
    calories REAL NOT NULL,
    protein_g REAL,
    carbs_g REAL,
    fat_g REAL,
    source_type TEXT CHECK(source_type IN ('MANUAL', 'AI_VISION', 'RESTAURANT_API')),
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

CREATE INDEX idx_food_logs_profile_time
ON food_logs(profile_id, timestamp DESC);

-- One row per calendar day, upserted on every Health Connect import. Energy is
-- daily by nature, so this does not belong in body_measurements.
CREATE TABLE energy_logs (
    profile_id TEXT NOT NULL,
    day TEXT NOT NULL,                -- ISO-8601 (YYYY-MM-DD), local time
    total_kcal REAL,                  -- TotalCaloriesBurned: the measured TDEE
    active_kcal REAL,                 -- ActiveCaloriesBurned
    basal_kcal REAL,                  -- BasalMetabolicRate as reported by the device
    steps INTEGER,
    intake_kcal REAL,                 -- Nutrition, when the user logs food elsewhere
    imported_at INTEGER NOT NULL,
    PRIMARY KEY (profile_id, day),
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

-- Single-row bookkeeping for the Health Connect import.
CREATE TABLE health_import_state (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    last_imported_at INTEGER,
    last_error TEXT
);

INSERT INTO health_import_state (id) VALUES (1);

-- Single-row bookkeeping for the Drive backup lifecycle.
CREATE TABLE sync_state (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    status TEXT NOT NULL,
    is_dirty INTEGER NOT NULL DEFAULT 0,
    last_synced_at INTEGER,
    remote_file_id TEXT,
    last_error TEXT
);

INSERT INTO sync_state (id, status, is_dirty) VALUES (1, 'DISABLED', 0);
`;

/**
 * Food logging: meal grouping, portion size and provenance.
 *
 * `source_type` gains a value, and SQLite cannot alter a CHECK constraint, so the
 * table is rebuilt and its rows copied across.
 */
const MIGRATION_2 = `
CREATE TABLE food_logs_new (
    log_id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    meal_type TEXT NOT NULL DEFAULT 'SNACK'
        CHECK(meal_type IN ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK')),
    food_name TEXT NOT NULL,
    brand TEXT,
    quantity_g REAL,
    calories REAL NOT NULL,
    protein_g REAL,
    carbs_g REAL,
    fat_g REAL,
    source_type TEXT NOT NULL DEFAULT 'MANUAL'
        CHECK(source_type IN ('MANUAL', 'OPEN_FOOD_FACTS', 'AI_VISION', 'RESTAURANT_API', 'HEALTH_CONNECT')),
    -- Barcode for Open Food Facts, record id for Health Connect.
    external_id TEXT,
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

INSERT INTO food_logs_new
    (log_id, profile_id, timestamp, food_name, calories, protein_g, carbs_g, fat_g, source_type)
SELECT log_id, profile_id, timestamp, food_name, calories, protein_g, carbs_g, fat_g,
       COALESCE(source_type, 'MANUAL')
  FROM food_logs;

DROP TABLE food_logs;
ALTER TABLE food_logs_new RENAME TO food_logs;

CREATE INDEX idx_food_logs_profile_time
ON food_logs(profile_id, timestamp DESC);

-- Reusable entries so a frequent meal does not need searching every time.
CREATE TABLE food_favorites (
    favorite_id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    food_name TEXT NOT NULL,
    brand TEXT,
    quantity_g REAL,
    calories REAL NOT NULL,
    protein_g REAL,
    carbs_g REAL,
    fat_g REAL,
    used_count INTEGER NOT NULL DEFAULT 1,
    last_used_at INTEGER NOT NULL,
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

CREATE INDEX idx_food_favorites_recent
ON food_favorites(profile_id, last_used_at DESC);
`;

/**
 * Drinks are measured by volume, so a portion needs its unit alongside the amount.
 * Energy per 100 g and per 100 ml are interchangeable in the arithmetic, which is
 * why this only affects how the quantity is labelled.
 */
const MIGRATION_3 = `
ALTER TABLE food_logs ADD COLUMN quantity_unit TEXT NOT NULL DEFAULT 'g';
ALTER TABLE food_favorites ADD COLUMN quantity_unit TEXT NOT NULL DEFAULT 'g';
`;

/**
 * Photo of the meal, kept so an entry can be reviewed later. Stores a local file
 * URI rather than the image itself, which has no business being in the database.
 */
const MIGRATION_4 = `
ALTER TABLE food_logs ADD COLUMN photo_uri TEXT;
ALTER TABLE food_logs ADD COLUMN description TEXT;
`;

/**
 * Weight of one piece, for food that is eaten by the unit.
 *
 * Nobody weighs eggs or bananas, they count them. The portion stays stored in
 * grams so every calculation is unchanged; this only records what one piece
 * weighs, so the amount can be shown and entered as a count.
 */
const MIGRATION_5 = `
ALTER TABLE food_logs ADD COLUMN grams_per_piece REAL;
ALTER TABLE food_favorites ADD COLUMN grams_per_piece REAL;
`;

/**
 * Folder the user granted once for backups. Android keeps the grant across
 * restarts, so later backups are written there without asking again.
 */
const MIGRATION_6 = `
ALTER TABLE sync_state ADD COLUMN backup_folder_uri TEXT;
`;

/**
 * The plan behind the goal: when to reach it, and the daily deficit the user
 * fixed. A null `deficit_pct` lets the app derive it from the date.
 */
const MIGRATION_7 = `
ALTER TABLE user_profiles ADD COLUMN goal_date TEXT;
ALTER TABLE user_profiles ADD COLUMN deficit_pct REAL;
`;

/**
 * Which cards the summary screen shows and in what order, as JSON. Null is the
 * default layout.
 */
const MIGRATION_8 = `
ALTER TABLE user_profiles ADD COLUMN dashboard_layout TEXT;
`;

/**
 * Frequent foods are worked out from food_logs, so the copy of every entry kept
 * here goes, and with it the entries already deleted that still counted.
 */
const MIGRATION_9 = `
DROP TABLE IF EXISTS food_favorites;
`;

/**
 * Foods the user saves with the figures from their label. Unlike the favorites
 * dropped above these are not copies of entries: nothing else holds the figures.
 * `quantity` is the portion the figures are for, so it cannot be missing.
 */
const MIGRATION_10 = `
CREATE TABLE custom_foods (
    food_id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL,
    name TEXT NOT NULL,
    brand TEXT,
    quantity REAL NOT NULL CHECK(quantity > 0),
    quantity_unit TEXT NOT NULL DEFAULT 'g' CHECK(quantity_unit IN ('g', 'ml')),
    grams_per_piece REAL,
    calories REAL NOT NULL,
    protein_g REAL,
    carbs_g REAL,
    fat_g REAL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY(profile_id) REFERENCES user_profiles(profile_id) ON DELETE CASCADE
);

CREATE INDEX idx_custom_foods_profile_name
ON custom_foods(profile_id, name);
`;

/**
 * Runs pending migrations. Passed to `SQLiteProvider` as `onInit`, so it is the
 * single place where the database is created or upgraded.
 */
export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = row?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion === 0) {
    await db.execAsync(MIGRATION_1);
    currentVersion = 1;
  }

  if (currentVersion === 1) {
    await db.execAsync(MIGRATION_2);
    currentVersion = 2;
  }

  if (currentVersion === 2) {
    await db.execAsync(MIGRATION_3);
    currentVersion = 3;
  }

  if (currentVersion === 3) {
    await db.execAsync(MIGRATION_4);
    currentVersion = 4;
  }

  if (currentVersion === 4) {
    await db.execAsync(MIGRATION_5);
    currentVersion = 5;
  }

  if (currentVersion === 5) {
    await db.execAsync(MIGRATION_6);
    currentVersion = 6;
  }

  if (currentVersion === 6) {
    await db.execAsync(MIGRATION_7);
    currentVersion = 7;
  }

  if (currentVersion === 7) {
    await db.execAsync(MIGRATION_8);
    currentVersion = 8;
  }

  if (currentVersion === 8) {
    await db.execAsync(MIGRATION_9);
    currentVersion = 9;
  }

  if (currentVersion === 9) {
    await db.execAsync(MIGRATION_10);
    currentVersion = 10;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
