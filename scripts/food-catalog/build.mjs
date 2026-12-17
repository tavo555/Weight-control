/**
 * Builds src/data/food/usdaFoods.json from the USDA FoodData Central CSV
 * downloads (https://fdc.nal.usda.gov/download-datasets):
 *
 *   node scripts/food-catalog/build.mjs <sr_legacy_csv_dir> <fndds_csv_dir>
 *
 * Values are per 100 g, or per 100 ml for drinks; portions are in the same
 * unit. It stops when a food, nutrient or portion is missing instead of
 * guessing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { FOODS } from './foods.mjs';

const OUTPUT = join(dirname(fileURLToPath(import.meta.url)), '../../src/data/food/usdaFoods.json');
const ML_PER_FL_OZ = 29.5735;
const ML_PER_CUP = 236.588;
const SIZES = ['chico', 'mediano', 'grande'];
const PORTIONS = ['piece', 'cup', 'tbsp', 'tsp', 'slice', 'can'];

/** SR Legacy keys nutrients by id; FNDDS uses the older nutrient numbers. */
const NUTRIENTS = {
  sr: { 1008: 'calories', 1003: 'proteinG', 1005: 'carbsG', 1004: 'fatG' },
  fndds: { 208: 'calories', 203: 'proteinG', 205: 'carbsG', 204: 'fatG' },
};

const [srDir, fnddsDir] = process.argv.slice(2);
if (!srDir || !fnddsDir) {
  console.error('Uso: node scripts/food-catalog/build.mjs <carpeta_sr_legacy> <carpeta_fndds>');
  process.exit(1);
}

const wanted = new Set(FOODS.map((food) => String(food.id)));
const usda = new Map();
loadSource(srDir, NUTRIENTS.sr);
loadSource(fnddsDir, NUTRIENTS.fndds);

const problems = [];
const foods = FOODS.map(buildFood).filter(Boolean);
problems.push(...duplicateNames(FOODS));
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

writeFileSync(
  OUTPUT,
  `${JSON.stringify(
    {
      source:
        'USDA FoodData Central: SR Legacy (2018-04) y FNDDS (2024-10-31). Dominio público, CC0 1.0. https://fdc.nal.usda.gov',
      foods,
    },
    null,
    1,
  )}\n`,
);
console.log(`${foods.length} alimentos → ${OUTPUT}`);

function loadSource(dir, nutrientKeys) {
  for (const row of readCsv(join(dir, 'food.csv'))) {
    if (wanted.has(row.fdc_id)) usda.set(row.fdc_id, { description: row.description, nutrients: {}, portions: [] });
  }
  for (const row of readCsv(join(dir, 'food_nutrient.csv'))) {
    const key = nutrientKeys[row.nutrient_id];
    const food = usda.get(row.fdc_id);
    if (key && food && food.nutrients[key] === undefined) food.nutrients[key] = Number(row.amount);
  }
  const units = new Map([...readCsv(join(dir, 'measure_unit.csv'))].map((row) => [row.id, row.name]));
  for (const row of readCsv(join(dir, 'food_portion.csv'))) {
    const food = usda.get(row.fdc_id);
    if (!food) continue;
    const unit = units.get(row.measure_unit_id);
    const modifier = /^\d+$/.test(row.modifier) ? '' : row.modifier;
    const label = [row.amount, unit === 'undetermined' ? '' : unit, row.portion_description, modifier]
      .filter(Boolean)
      .join(' ');
    const count = Number(row.amount) || Number(/^(\d+(?:\.\d+)?)\s/.exec(row.portion_description)?.[1]) || 1;
    food.portions.push({ label, seq: Number(row.seq_num), grams: Number(row.gram_weight) / count });
  }
  for (const food of usda.values()) food.portions.sort((a, b) => a.seq - b.seq);
}

function buildFood(spec) {
  const source = usda.get(String(spec.id));
  if (!source) {
    problems.push(`${spec.name}: no existe el id ${spec.id}`);
    return null;
  }
  const missing = ['calories', 'proteinG', 'carbsG', 'fatG'].filter((key) => !Number.isFinite(source.nutrients[key]));
  if (missing.length > 0) {
    problems.push(`${spec.name}: faltan nutrientes ${missing.join(', ')} en ${spec.id}`);
    return null;
  }

  const gramsPerMl = spec.unit === 'ml' ? liquidDensity(source) : solidDensity(spec, source);
  if (spec.unit === 'ml' && !gramsPerMl) {
    problems.push(`${spec.name}: bebida sin porción "1 fl oz" ni "1 cup" para convertir a ml`);
    return null;
  }
  const toUnit = (grams) => round(spec.unit === 'ml' ? grams / gramsPerMl : grams, 1);
  const perGram = spec.unit === 'ml' ? gramsPerMl : 1;

  const food = {
    id: spec.id,
    name: spec.name,
    aliases: spec.aliases,
    unit: spec.unit,
    calories: round(source.nutrients.calories * perGram, 1),
    proteinG: round(source.nutrients.proteinG * perGram, 1),
    carbsG: round(source.nutrients.carbsG * perGram, 1),
    fatG: round(source.nutrients.fatG * perGram, 1),
  };
  for (const kind of PORTIONS) {
    if (spec[kind] === undefined) continue;
    const grams = portionGrams(spec, source, spec[kind]);
    if (grams !== null) food[kind] = toUnit(grams);
  }
  if (spec.sizes) {
    food.sizes = {};
    for (const [size, label] of Object.entries(spec.sizes)) {
      if (!SIZES.includes(size)) problems.push(`${spec.name}: tamaño desconocido "${size}"`);
      const grams = portionGrams(spec, source, label);
      if (grams !== null) food.sizes[size] = toUnit(grams);
    }
  }
  if (gramsPerMl) food.gramsPerMl = round(gramsPerMl, 3);
  return food;
}

/**
 * Accepts the exact USDA label, or a start of it that only one portion has.
 * When a label repeats, the first one wins: USDA lists its main portion first.
 */
function portionGrams(spec, source, wantedPortion) {
  const [label, divisor] = Array.isArray(wantedPortion) ? wantedPortion : [wantedPortion, 1];
  const target = normalize(label);
  const exact = source.portions.filter((portion) => normalize(portion.label) === target);
  if (exact.length > 0) return exact[0].grams / divisor;
  const matches = source.portions.filter((portion) => normalize(portion.label).startsWith(`${target} `));
  if (matches.length === 1) return matches[0].grams / divisor;
  const available = source.portions.map((portion) => `"${portion.label}"`).join(', ') || 'ninguna';
  problems.push(
    `${spec.name} (${spec.id}): ${matches.length === 0 ? 'no hay' : 'varias coinciden con'} la porción "${label}". Hay: ${available}`,
  );
  return null;
}

function liquidDensity(source) {
  const flOz = source.portions.find((portion) => normalize(portion.label) === '1 fl oz');
  if (flOz) return flOz.grams / ML_PER_FL_OZ;
  const cup = source.portions.find((portion) => /^1 cup( |$)/.test(normalize(portion.label)));
  if (cup) return cup.grams / ML_PER_CUP;
  for (const portion of source.portions) {
    const ounces = /^1 .*?(\d+(?:\.\d+)?) fl oz/.exec(normalize(portion.label))?.[1];
    if (ounces) return portion.grams / (Number(ounces) * ML_PER_FL_OZ);
  }
  return null;
}

/** Only when there is a cup, so "200 ml de yogur" can be converted. */
function solidDensity(spec, source) {
  if (spec.cup === undefined) return null;
  const grams = portionGrams(spec, source, spec.cup);
  return grams === null ? null : grams / ML_PER_CUP;
}

function duplicateNames(specs) {
  const owners = new Map();
  const found = [];
  for (const spec of specs) {
    for (const name of [spec.name, ...spec.aliases]) {
      const key = normalize(name);
      const owner = owners.get(key);
      if (owner && owner !== spec.name) found.push(`"${name}" está en ${owner} y en ${spec.name}`);
      owners.set(key, spec.name);
    }
  }
  return found;
}

function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function round(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Minimal RFC 4180 reader (quoted fields, doubled quotes, CRLF), one row at a time. */
function* readCsv(path) {
  const text = readFileSync(path, 'utf8');
  let header = null;
  let row = [];
  let field = '';
  let quoted = false;
  const finishRow = () => {
    row.push(field);
    const values = row;
    row = [];
    field = '';
    if (!header) {
      header = values;
      return null;
    }
    return Object.fromEntries(header.map((name, index) => [name, values[index] ?? '']));
  };
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      const record = finishRow();
      if (record) yield record;
    } else if (char !== '\r') {
      field += char;
    }
  }
  if (field || row.length > 0) {
    const record = finishRow();
    if (record) yield record;
  }
}
