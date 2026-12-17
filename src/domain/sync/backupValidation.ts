import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  type BackupRow,
  type BackupSnapshot,
} from '@/domain/sync/backupSnapshot';

/** Years of daily logging fit in a few MB; anything far larger is not ours. */
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;
const MAX_ROWS = 200_000;
const MAX_TEXT = 4000;

/** Why a file was refused, worded for the user. */
export class BackupFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupFormatError';
  }
}

type Kind = 'text' | 'number' | 'date';

interface FieldRule {
  kind: Kind;
  required?: boolean;
  /** Required text that may be an empty string. */
  allowEmpty?: boolean;
  /** The column has a database default, so a missing or null value takes it. */
  defaulted?: boolean;
  min?: number;
  max?: number;
  /** Above zero, as the schema checks; `min` alone lets a zero through. */
  positive?: boolean;
  oneOf?: readonly string[];
}

type TableRules = Record<string, FieldRule>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const PROFILE: TableRules = {
  profile_id: { kind: 'text', required: true },
  google_id: { kind: 'text', required: true },
  display_name: { kind: 'text', required: true },
  email: { kind: 'text', required: true, allowEmpty: true },
  height_cm: { kind: 'number', required: true, min: 50, max: 272 },
  gender: { kind: 'text', oneOf: ['MALE', 'FEMALE', 'OTHER'] },
  date_of_birth: { kind: 'date', required: true },
  created_at: { kind: 'number', required: true, min: 0 },
  // As wide as any version of the profile form allowed: a backup must never be
  // refused over a goal the app itself accepted.
  goal_weight_kg: { kind: 'number', min: 0, max: 500 },
  goal_body_fat_pct: { kind: 'number', min: 0, max: 100 },
  goal_date: { kind: 'date' },
  deficit_pct: { kind: 'number', min: 0, max: 25 },
  // Only ever read through `parseDashboardLayout`, which keeps known card ids.
  dashboard_layout: { kind: 'text' },
};

const MEASUREMENT: TableRules = {
  measurement_id: { kind: 'text', required: true },
  profile_id: { kind: 'text', required: true },
  recorded_at: { kind: 'number', required: true, min: 0 },
  weight_kg: { kind: 'number', required: true, min: 1, max: 500 },
  fat_mass_kg: { kind: 'number', min: 0, max: 500 },
  body_fat_pct: { kind: 'number', min: 0, max: 100 },
  skeletal_muscle_kg: { kind: 'number', min: 0, max: 500 },
  body_water_kg: { kind: 'number', min: 0, max: 500 },
  bone_mass_kg: { kind: 'number', min: 0, max: 100 },
  notes: { kind: 'text' },
  source: { kind: 'text', defaulted: true, oneOf: ['MANUAL', 'HEALTH_CONNECT'] },
  external_id: { kind: 'text' },
};

const FOOD_LOG: TableRules = {
  log_id: { kind: 'text', required: true },
  profile_id: { kind: 'text', required: true },
  timestamp: { kind: 'number', required: true, min: 0 },
  meal_type: { kind: 'text', defaulted: true, oneOf: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'] },
  food_name: { kind: 'text', required: true },
  brand: { kind: 'text' },
  quantity_g: { kind: 'number', min: 0, max: 100_000 },
  quantity_unit: { kind: 'text', defaulted: true, oneOf: ['g', 'ml'] },
  grams_per_piece: { kind: 'number', min: 0, max: 10_000 },
  calories: { kind: 'number', required: true, min: 0, max: 50_000 },
  protein_g: { kind: 'number', min: 0, max: 10_000 },
  carbs_g: { kind: 'number', min: 0, max: 10_000 },
  fat_g: { kind: 'number', min: 0, max: 10_000 },
  source_type: {
    kind: 'text',
    defaulted: true,
    oneOf: ['MANUAL', 'OPEN_FOOD_FACTS', 'AI_VISION', 'RESTAURANT_API', 'HEALTH_CONNECT'],
  },
  external_id: { kind: 'text' },
  description: { kind: 'text' },
};

const ENERGY: TableRules = {
  profile_id: { kind: 'text', required: true },
  day: { kind: 'date', required: true },
  total_kcal: { kind: 'number', min: 0, max: 50_000 },
  active_kcal: { kind: 'number', min: 0, max: 50_000 },
  basal_kcal: { kind: 'number', min: 0, max: 50_000 },
  steps: { kind: 'number', min: 0, max: 1_000_000 },
  intake_kcal: { kind: 'number', min: 0, max: 50_000 },
  imported_at: { kind: 'number', required: true, min: 0 },
};

const CUSTOM_FOOD: TableRules = {
  food_id: { kind: 'text', required: true },
  profile_id: { kind: 'text', required: true },
  name: { kind: 'text', required: true },
  brand: { kind: 'text' },
  quantity: { kind: 'number', required: true, positive: true, max: 100_000 },
  quantity_unit: { kind: 'text', defaulted: true, oneOf: ['g', 'ml'] },
  grams_per_piece: { kind: 'number', min: 0, max: 10_000 },
  calories: { kind: 'number', required: true, min: 0, max: 50_000 },
  protein_g: { kind: 'number', min: 0, max: 10_000 },
  carbs_g: { kind: 'number', min: 0, max: 10_000 },
  fat_g: { kind: 'number', min: 0, max: 10_000 },
  created_at: { kind: 'number', required: true, min: 0 },
  updated_at: { kind: 'number', required: true, min: 0 },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks one row and returns a copy holding only the known columns, so nothing
 * unexpected travels further than this function.
 */
function checkRow(value: unknown, rules: TableRules, where: string): BackupRow {
  if (!isPlainObject(value)) throw new BackupFormatError(`${where}: no es un registro válido.`);

  const row: BackupRow = {};
  for (const [field, rule] of Object.entries(rules)) {
    const raw = value[field];
    if (raw === undefined || raw === null) {
      if (rule.required) throw new BackupFormatError(`${where}: falta "${field}".`);
      if (raw === null && !rule.defaulted) row[field] = null;
      continue;
    }

    if (rule.kind === 'number') {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        throw new BackupFormatError(`${where}: "${field}" debe ser un número.`);
      }
      if (
        (rule.min != null && raw < rule.min) ||
        (rule.max != null && raw > rule.max) ||
        (rule.positive && raw <= 0)
      ) {
        throw new BackupFormatError(`${where}: "${field}" tiene un valor fuera de rango.`);
      }
    } else {
      if (typeof raw !== 'string' || raw.length > MAX_TEXT) {
        throw new BackupFormatError(`${where}: "${field}" debe ser texto.`);
      }
      if (rule.kind === 'date' && !ISO_DATE.test(raw)) {
        throw new BackupFormatError(`${where}: "${field}" no es una fecha válida.`);
      }
      if (rule.oneOf && !rule.oneOf.includes(raw)) {
        throw new BackupFormatError(`${where}: "${field}" tiene un valor desconocido.`);
      }
      if (rule.required && !rule.allowEmpty && raw.trim().length === 0) {
        throw new BackupFormatError(`${where}: "${field}" está vacío.`);
      }
    }
    row[field] = raw;
  }
  return row;
}

function checkTable(
  value: unknown,
  rules: TableRules,
  label: string,
  profileId: string,
  required: boolean
): BackupRow[] {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value)) throw new BackupFormatError(`Falta la sección de ${label}.`);
  if (value.length > MAX_ROWS) throw new BackupFormatError(`Demasiados registros de ${label}.`);

  return value.map((item, index) => {
    const row = checkRow(item, rules, `${label} #${index + 1}`);
    if (row.profile_id !== profileId) {
      throw new BackupFormatError(`${label} #${index + 1}: pertenece a otro perfil.`);
    }
    return row;
  });
}

/**
 * Turns the text of a file into a backup the app can load, or explains why not.
 *
 * The file is only ever treated as data: it is parsed as JSON, which cannot run
 * code, and every value is checked here before anything on the phone is touched.
 * What comes out has only known tables and columns, with types and ranges the
 * schema accepts.
 */
export function parseBackup(text: string): BackupSnapshot {
  if (text.length > MAX_BACKUP_BYTES) {
    throw new BackupFormatError('El archivo es demasiado grande para ser un respaldo.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupFormatError('El archivo no es un respaldo de Weight Control.');
  }
  if (!isPlainObject(parsed)) {
    throw new BackupFormatError('El archivo no es un respaldo de Weight Control.');
  }

  // Older exports had no marker; they are recognised by their structure below.
  if (parsed.app !== undefined && parsed.app !== BACKUP_APP_ID) {
    throw new BackupFormatError('El archivo es de otra aplicación.');
  }

  const { version, exported_at: exportedAt } = parsed;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new BackupFormatError('El archivo no es un respaldo de Weight Control.');
  }
  if (version > BACKUP_SCHEMA_VERSION) {
    throw new BackupFormatError(
      'Este respaldo es de una versión más nueva de la app. Actualízala para cargarlo.'
    );
  }
  if (typeof exportedAt !== 'number' || !Number.isFinite(exportedAt) || exportedAt < 0) {
    throw new BackupFormatError('El respaldo no tiene una fecha válida.');
  }

  if (parsed.profile == null) throw new BackupFormatError('El respaldo no contiene un perfil.');
  const profile = checkRow(parsed.profile, PROFILE, 'Perfil');
  const profileId = profile.profile_id as string;

  return {
    app: BACKUP_APP_ID,
    version,
    exported_at: exportedAt,
    profile,
    measurements: checkTable(parsed.measurements, MEASUREMENT, 'Mediciones', profileId, true),
    food_logs: checkTable(parsed.food_logs, FOOD_LOG, 'Alimentos', profileId, true),
    energy_logs: checkTable(parsed.energy_logs, ENERGY, 'Energía', profileId, false),
    custom_foods: checkTable(parsed.custom_foods, CUSTOM_FOOD, 'Mis alimentos', profileId, false),
  };
}
