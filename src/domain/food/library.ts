import type { CustomFood } from '@/domain/entities/customFood';
import type { FoodLog, PastFood } from '@/domain/entities/foodLog';
import type { FoodUnit } from '@/domain/food/ports';
import { withQuantity, type RecognizedFood } from '@/domain/food/recognition';
import { plainText } from '@/domain/food/text';

export type FoodSize = 'chico' | 'mediano' | 'grande';

/**
 * A food from the offline table. Energy and macros are per 100 g, or per
 * 100 ml for drinks, and every portion is in that same unit.
 */
export interface LibraryFood {
  id: number;
  name: string;
  aliases: readonly string[];
  unit: FoodUnit;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  piece?: number;
  sizes?: Partial<Record<FoodSize, number>>;
  cup?: number;
  tbsp?: number;
  tsp?: number;
  slice?: number;
  can?: number;
  /** Lets a solid be measured in millilitres and a drink in grams. */
  gramsPerMl?: number;
}

/** Where a food found without Gemini came from. */
export type LocalSource = 'mine' | 'plate' | 'history' | 'table';

export type LocalFood = RecognizedFood & { source: LocalSource };

export interface FoodLibrary {
  /** Plates saved before, by their description as `plainText` leaves it. */
  plates: ReadonlyMap<string, readonly RecognizedFood[]>;
  /** Foods the user saved from their labels, which win over the history and the table. */
  mine: readonly CustomFood[];
  /** Foods logged before, the most habitual first. */
  known: readonly PastFood[];
  table: readonly LibraryFood[];
}

type Measure =
  | 'g'
  | 'kg'
  | 'oz'
  | 'lb'
  | 'ml'
  | 'l'
  | 'cup'
  | 'tbsp'
  | 'tsp'
  | 'piece'
  | 'slice'
  | 'can'
  | 'glass'
  | 'drink';

const GRAMS: Partial<Record<Measure, number>> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 };
const MILLILITRES: Partial<Record<Measure, number>> = { ml: 1, l: 1000 };
/** Kitchen measures for drinks: a Mexican cup and glass, a standard can. */
const DRINK_ML: Partial<Record<Measure, number>> = { cup: 240, glass: 250, tbsp: 15, tsp: 5, can: 355 };
/** "1 vaso de 500 ml": the container counts, the figure says how much each holds. */
const CONTAINERS = new Set<Measure>(['cup', 'glass', 'can', 'drink']);
const METRIC = new Set<Measure>(['g', 'kg', 'oz', 'lb', 'ml', 'l']);

const MEASURE_WORDS = wordMap<Measure>({
  g: ['g', 'gr', 'grs', 'gramo', 'gramos'],
  kg: ['kg', 'kilo', 'kilos', 'kilogramo', 'kilogramos'],
  oz: ['oz', 'onza', 'onzas'],
  lb: ['lb', 'lbs', 'libra', 'libras'],
  ml: ['ml', 'cc', 'mililitro', 'mililitros'],
  l: ['l', 'lt', 'lts', 'litro', 'litros'],
  cup: ['taza', 'tazas'],
  tbsp: ['cucharada', 'cucharadas', 'cda', 'cdas'],
  tsp: ['cucharadita', 'cucharaditas', 'cdta', 'cdtas', 'cdita', 'cditas'],
  piece: ['pieza', 'piezas', 'pza', 'pzas', 'pz', 'unidad', 'unidades'],
  slice: ['rebanada', 'rebanadas', 'reb', 'rodaja', 'rodajas'],
  can: ['lata', 'latas'],
  glass: ['vaso', 'vasos'],
  drink: ['copa', 'copas', 'caballito', 'caballitos', 'shot', 'shots'],
});
const SIZE_WORDS = wordMap<FoodSize>({
  chico: ['chico', 'chica', 'chicos', 'chicas', 'pequeno', 'pequena', 'pequenos', 'pequenas'],
  mediano: ['mediano', 'mediana', 'medianos', 'medianas'],
  grande: ['grande', 'grandes'],
});
const NUMBER_WORDS = new Map<string, number>([
  ['un', 1],
  ['una', 1],
  ['uno', 1],
  ['dos', 2],
  ['tres', 3],
  ['cuatro', 4],
  ['cinco', 5],
  ['seis', 6],
  ['siete', 7],
  ['ocho', 8],
  ['nueve', 9],
  ['diez', 10],
  ['once', 11],
  ['doce', 12],
  ['quince', 15],
  ['veinte', 20],
  ['medio', 0.5],
  ['media', 0.5],
]);
/** Only after a number: "un cuarto", "tres cuartos". */
const FRACTION_WORDS = new Map<string, number>([
  ['cuarto', 1 / 4],
  ['cuartos', 1 / 4],
  ['tercio', 1 / 3],
  ['tercios', 1 / 3],
]);
const MULTIPLIER_WORDS = new Map<string, number>([
  ['par', 2],
  ['pares', 2],
  ['docena', 12],
  ['docenas', 12],
]);
const FRACTION_CHARS: Record<string, string> = { '½': ' 1/2 ', '¼': ' 1/4 ', '¾': ' 3/4 ', '⅓': ' 1/3 ', '⅔': ' 2/3 ' };
/**
 * Words that never change what or how much was eaten. "sin", "o" and vague
 * amounts ("unos", "poco") are deliberately not here: left over, they send the
 * description to Gemini.
 */
const STOPWORDS = new Set([
  ...['de', 'del', 'la', 'las', 'el', 'los', 'lo', 'al', 'a', 'en', 'con', 'para', 'por', 'mi', 'mis', 'su', 'sus'],
  ...['me', 'comi', 'desayune', 'almorce', 'cene', 'tome', 'bebi', 'hoy', 'ayer'],
]);
const JOINERS = new Set(['y', 'e']);
const RAW_TOKEN = /\d+(?:[.,]\d+)?(?:\/\d+)?|[a-z]+|[,;:()+&/"\n]|\.(?!\d)/g;
const MAX_TABLE_MATCHES = 6;

type Token =
  | { kind: 'number'; value: number; half?: boolean; fraction?: boolean }
  | { kind: 'measure'; measure: Measure }
  | { kind: 'size'; size: FoodSize; stem: string }
  | { kind: 'word'; stem: string; plural: boolean }
  | { kind: 'break'; joiner?: boolean };

interface Quantity {
  count: number;
  measure: Measure | null;
}

/** `saved` holds a portion with its numbers: one from Mis alimentos or from the history. */
type Candidate = { kind: 'saved'; food: LocalFood } | { kind: 'table'; food: LibraryFood };

type Element =
  | { kind: 'quantity'; quantity: Quantity }
  | { kind: 'food'; candidates: readonly Candidate[]; plural: boolean }
  | { kind: 'size'; size: FoodSize }
  | { kind: 'break' };

interface ParsedItem {
  candidates: readonly Candidate[];
  quantity: Quantity | null;
  size: FoodSize | null;
  /** "almendras" with no number could be any count, so it cannot default to one piece. */
  plural: boolean;
}

interface NameIndex {
  names: Map<string, Candidate[]>;
  longest: number;
}

/**
 * What the description adds up to using only the user's saved foods, past
 * entries and the offline table, or null as soon as any part of it is not
 * understood, so that Gemini gets the description exactly as before.
 *
 * A description typed before brings back that plate. Otherwise every word has
 * to belong to a known food and, when there are several foods, each needs its
 * amount: "150 g de pechuga, 1 taza de arroz blanco" is found here, while
 * "chilaquiles", "porción normal" or "café sin azúcar" go to Gemini.
 *
 * Past entries that join foods under one name, like "Café con leche", are never
 * reused: the user wants every ingredient apart, and Gemini splits them. A saved
 * food is used whatever its name, since the user set it up as one food.
 */
export function findLocally(description: string, library: FoodLibrary): LocalFood[] | null {
  const plate = library.plates.get(plainText(description));
  if (plate && plate.length > 0 && !plate.some((item) => joinsFoods(item.name))) {
    return plate.map((item) => ({ ...item, source: 'plate' }));
  }

  const elements = readElements(tokenize(description), buildIndex(library));
  const items = elements && readItems(elements);
  if (!items || items.length === 0) return null;

  const alone = items.length === 1;
  const found: LocalFood[] = [];
  for (const item of items) {
    const food = resolve(item, alone);
    if (!food) return null;
    found.push(food);
  }
  return found;
}

/** The latest plate saved under each description that was typed without a photo. */
export function pastPlates(logs: readonly FoodLog[]): Map<string, RecognizedFood[]> {
  const latest = new Map<string, { timestamp: number; items: RecognizedFood[] }>();
  for (const log of logs) {
    const key = log.photoUri || !log.description ? '' : plainText(log.description);
    if (!key) continue;

    const item: RecognizedFood = {
      name: log.foodName,
      quantity: log.quantity,
      unit: log.quantityUnit,
      gramsPerPiece: log.gramsPerPiece,
      calories: log.calories,
      proteinG: log.proteinG,
      carbsG: log.carbsG,
      fatG: log.fatG,
    };
    const plate = latest.get(key);
    // Every item of a plate is saved with the same timestamp.
    if (!plate || log.timestamp > plate.timestamp) latest.set(key, { timestamp: log.timestamp, items: [item] });
    else if (log.timestamp === plate.timestamp) plate.items.push(item);
  }
  return new Map([...latest].map(([key, plate]) => [key, plate.items]));
}

/** Foods with a word starting with each word typed, in the name or an alias. */
export function searchLibrary(table: readonly LibraryFood[], query: string): LibraryFood[] {
  const typed = plainText(query).split(' ').filter(Boolean);
  if (typed.length === 0) return [];
  return table
    .filter((food) =>
      [food.name, ...food.aliases].some((name) => {
        const words = plainText(name).split(' ');
        return typed.every((start) => words.some((word) => word.startsWith(start)));
      })
    )
    .slice(0, MAX_TABLE_MATCHES);
}

/** Saved foods with a word starting with each word typed, in the name or the brand. */
export function searchCustomFoods(foods: readonly CustomFood[], query: string): CustomFood[] {
  const typed = plainText(query).split(' ').filter(Boolean);
  if (typed.length === 0) return [];
  return foods.filter((food) => {
    const words = plainText(`${food.name} ${food.brand ?? ''}`).split(' ');
    return typed.every((start) => words.some((word) => word.startsWith(start)));
  });
}

/** The portion and numbers from the label, ready to adjust. */
export function fromCustomFood(food: CustomFood): LocalFood {
  return {
    name: food.name,
    quantity: food.quantity,
    unit: food.unit,
    gramsPerPiece: food.gramsPerPiece,
    calories: food.calories,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    source: 'mine',
  };
}

/** One piece when the food has one, otherwise 100 g or 100 ml, ready to adjust. */
export function fromLibrary(food: LibraryFood): LocalFood {
  return tableItem(food, food.piece ?? 100, food.piece);
}

/** The portion and numbers of the latest time, ready to adjust. */
export function fromPast(food: PastFood): LocalFood {
  return {
    name: food.foodName,
    quantity: food.quantity,
    unit: food.quantityUnit,
    gramsPerPiece: food.gramsPerPiece,
    calories: food.calories,
    proteinG: food.proteinG,
    carbsG: food.carbsG,
    fatG: food.fatG,
    source: 'history',
  };
}

function tokenize(text: string): Token[] {
  const prepared = text
    .replace(/[½¼¾⅓⅔]/g, (char) => FRACTION_CHARS[char] ?? ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2');

  const tokens: Token[] = [];
  for (const [raw] of prepared.matchAll(RAW_TOKEN)) {
    const last = tokens[tokens.length - 1];
    if (/^\d/.test(raw)) {
      tokens.push({ kind: 'number', value: parseNumber(raw), fraction: raw.includes('/') });
      continue;
    }
    if (!/^[a-z]/.test(raw)) {
      // "1 cda. de miel": an abbreviation's period does not end the item.
      if (!(raw === '.' && last?.kind === 'measure')) tokens.push({ kind: 'break' });
      continue;
    }

    const number = NUMBER_WORDS.get(raw);
    const measure = MEASURE_WORDS.get(raw);
    const size = SIZE_WORDS.get(raw);
    const fraction = FRACTION_WORDS.get(raw);
    const multiplier = MULTIPLIER_WORDS.get(raw);
    if (number !== undefined) {
      tokens.push({ kind: 'number', value: number, half: number === 0.5 });
    } else if (measure) {
      tokens.push({ kind: 'measure', measure });
    } else if (size) {
      tokens.push({ kind: 'size', size, stem: stem(raw) });
    } else if (STOPWORDS.has(raw)) {
      continue;
    } else if (JOINERS.has(raw)) {
      tokens.push({ kind: 'break', joiner: true });
    } else if (fraction !== undefined && last?.kind === 'number') {
      last.value *= fraction;
    } else if (multiplier !== undefined) {
      if (last?.kind === 'number') last.value *= multiplier;
      else tokens.push({ kind: 'number', value: multiplier });
    } else {
      const base = stem(raw);
      tokens.push({ kind: 'word', stem: base, plural: raw.endsWith('s') && base !== raw });
    }
  }
  return joinNumbers(tokens);
}

/** "2 y media" is 2.5 and "1 1/2" is 1.5. */
function joinNumbers(tokens: readonly Token[]): Token[] {
  const joined: Token[] = [];
  for (const token of tokens) {
    const last = joined[joined.length - 1];
    const beforeLast = joined[joined.length - 2];
    if (token.kind === 'number' && token.half && last?.kind === 'break' && last.joiner && beforeLast?.kind === 'number') {
      joined.pop();
      beforeLast.value += token.value;
    } else if (token.kind === 'number' && token.fraction && last?.kind === 'number' && Number.isInteger(last.value)) {
      last.value += token.value;
    } else {
      joined.push(token);
    }
  }
  return joined;
}

function parseNumber(raw: string): number {
  const [whole, divisor] = raw.replace(',', '.').split('/');
  const value = Number(whole);
  return divisor === undefined ? value : value / Number(divisor);
}

/**
 * Singular and plural meet halfway: "frijoles" and "frijol", "chiles" and
 * "chile", "nueces" and "nuez" become the same word. Names and descriptions go
 * through the same function, so only consistency matters.
 */
function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ces')) return `${word.slice(0, -3)}z`;
  let base = word;
  if (base.length > 3 && base.endsWith('es')) base = base.slice(0, -2);
  else if (base.length > 2 && base.endsWith('s')) base = base.slice(0, -1);
  if (base.length > 3 && base.endsWith('e')) base = base.slice(0, -1);
  return base;
}

/** "Café con leche" or "pan y mantequilla": several foods under one name. */
function joinsFoods(name: string): boolean {
  return plainText(name)
    .split(' ')
    .some((word) => word === 'con' || JOINERS.has(word));
}

/** Null when the name holds anything but words, like "Tortillas (2)", so it is never matched. */
function nameStems(name: string): string[] | null {
  const stems: string[] = [];
  for (const token of tokenize(name)) {
    if (token.kind !== 'word' && token.kind !== 'size') return null;
    stems.push(token.stem);
  }
  return stems.length > 0 ? stems : null;
}

/** Saved foods first, then past ones, so a food keeps the numbers the user gave or accepted. */
function buildIndex(library: FoodLibrary): NameIndex {
  const names = new Map<string, Candidate[]>();
  let longest = 0;
  const add = (name: string, candidate: Candidate) => {
    const stems = nameStems(name);
    if (!stems) return;
    const key = stems.join(' ');
    const candidates = names.get(key) ?? [];
    if (!candidates.some((known) => known.food === candidate.food)) candidates.push(candidate);
    names.set(key, candidates);
    longest = Math.max(longest, stems.length);
  };
  for (const food of library.mine) add(food.name, { kind: 'saved', food: fromCustomFood(food) });
  for (const food of library.known) {
    if (!joinsFoods(food.foodName)) add(food.foodName, { kind: 'saved', food: fromPast(food) });
  }
  for (const food of library.table) {
    for (const name of [food.name, ...food.aliases]) add(name, { kind: 'table', food });
  }
  return { names, longest };
}

/** Null when a word belongs to no known food. */
function readElements(tokens: readonly Token[], index: NameIndex): Element[] | null {
  const elements: Element[] = [];
  let at = 0;
  while (at < tokens.length) {
    const token = tokens[at];
    if (token.kind === 'word' || token.kind === 'size') {
      const match = longestName(tokens, at, index);
      if (match) {
        const words = tokens.slice(at, at + match.length);
        const plural = words.some((word) => word.kind === 'word' && word.plural);
        elements.push({ kind: 'food', candidates: match.candidates, plural });
        at += match.length;
      } else if (token.kind === 'size') {
        elements.push({ kind: 'size', size: token.size });
        at += 1;
      } else {
        return null;
      }
    } else if (token.kind === 'break') {
      elements.push({ kind: 'break' });
      at += 1;
    } else {
      const read = readQuantity(tokens, at);
      if (!read) return null;
      elements.push({ kind: 'quantity', quantity: read.quantity });
      at = read.next;
    }
  }
  return elements;
}

function longestName(tokens: readonly Token[], start: number, index: NameIndex) {
  const stems: string[] = [];
  for (let at = start; at < tokens.length && stems.length < index.longest; at += 1) {
    const token = tokens[at];
    if (token.kind !== 'word' && token.kind !== 'size') break;
    stems.push(token.stem);
  }
  for (let length = stems.length; length > 0; length -= 1) {
    const candidates = index.names.get(stems.slice(0, length).join(' '));
    if (candidates) return { candidates, length };
  }
  return null;
}

/** "2", "2 tazas", "taza" or "1 vaso de 500 ml". */
function readQuantity(tokens: readonly Token[], start: number): { quantity: Quantity; next: number } | null {
  let at = start;
  let count = 1;
  const first = tokens[at];
  if (first.kind === 'number') {
    if (!Number.isFinite(first.value) || !(first.value > 0)) return null;
    count = first.value;
    at += 1;
  }
  const unit = tokens[at];
  if (unit?.kind !== 'measure') return { quantity: { count, measure: null }, next: at };
  at += 1;

  const inner = tokens[at];
  const innerUnit = tokens[at + 1];
  if (
    CONTAINERS.has(unit.measure) &&
    inner?.kind === 'number' &&
    innerUnit?.kind === 'measure' &&
    METRIC.has(innerUnit.measure) &&
    Number.isFinite(inner.value) &&
    inner.value > 0
  ) {
    return { quantity: { count: count * inner.value, measure: innerUnit.measure }, next: at + 2 };
  }
  return { quantity: { count, measure: unit.measure }, next: at };
}

/**
 * An amount goes with the food after it. One written after its food, closed by
 * a comma or the end ("Yogur griego, 170 g, con…"), goes back to that food.
 * Anything left dangling makes the whole description unknown.
 */
function readItems(elements: readonly Element[]): ParsedItem[] | null {
  const items: ParsedItem[] = [];
  let pending: Quantity | null = null;
  for (let at = 0; at < elements.length; at += 1) {
    const element = elements[at];
    const previous = items[items.length - 1];
    if (element.kind === 'quantity') {
      if (pending) return null;
      const before = elements[at - 1]?.kind === 'break' ? elements[at - 2] : elements[at - 1];
      const after = elements[at + 1];
      if (previous && !previous.quantity && before?.kind === 'food' && (!after || after.kind === 'break')) {
        previous.quantity = element.quantity;
      } else {
        pending = element.quantity;
      }
    } else if (element.kind === 'food') {
      items.push({ candidates: element.candidates, quantity: pending, size: null, plural: element.plural });
      pending = null;
    } else if (element.kind === 'size') {
      if (!previous || previous.size || elements[at - 1]?.kind !== 'food') return null;
      previous.size = element.size;
    } else if (pending) {
      return null;
    }
  }
  return pending ? null : items;
}

function resolve(item: ParsedItem, alone: boolean): LocalFood | null {
  if (!item.quantity && item.plural) return null;
  for (const candidate of item.candidates) {
    const food =
      candidate.kind === 'saved'
        ? fromSaved(candidate.food, item.quantity, item.size, alone)
        : fromTable(candidate.food, item.quantity, item.size, alone);
    if (food) return food;
  }
  return null;
}

/** Scales a saved portion; without an amount it only fills in when it is the only food. */
function fromSaved(saved: LocalFood, quantity: Quantity | null, size: FoodSize | null, alone: boolean): LocalFood | null {
  if (size) return null;
  if (!quantity) return alone ? saved : null;
  if (saved.quantity == null || !(saved.quantity > 0)) return null;

  const { count, measure } = quantity;
  const amount =
    measure === null || measure === 'piece'
      ? saved.unit === 'g' && saved.gramsPerPiece
        ? count * saved.gramsPerPiece
        : null
      : standardAmount(saved.unit, count, measure);
  if (amount == null || !(amount > 0)) return null;
  return withQuantity(saved, round(amount));
}

function fromTable(food: LibraryFood, quantity: Quantity | null, size: FoodSize | null, alone: boolean): LocalFood | null {
  const piece = size ? (food.sizes?.[size] ?? (size === 'mediano' ? food.piece : undefined)) : food.piece;
  if (size && piece === undefined) return null;

  let amount: number | null;
  if (!quantity) amount = alone ? (piece ?? null) : null;
  else if (size && quantity.measure !== null && quantity.measure !== 'piece') amount = null;
  else amount = tableAmount(food, quantity, piece);
  if (amount == null || !(amount > 0)) return null;
  return tableItem(food, amount, piece);
}

function tableAmount(food: LibraryFood, { count, measure }: Quantity, piece: number | undefined): number | null {
  const drink = food.unit === 'ml';
  switch (measure) {
    case null:
    case 'piece':
      return piece ? count * piece : null;
    case 'drink':
      return drink && piece ? count * piece : null;
    case 'slice':
      return food.slice ? count * food.slice : null;
    case 'can':
      return food.can ? count * food.can : standardAmount(food.unit, count, measure);
    case 'cup':
      if (drink) return standardAmount(food.unit, count, measure);
      return food.cup ? count * food.cup : null;
    case 'tbsp': {
      if (drink) return standardAmount(food.unit, count, measure);
      const tbsp = food.tbsp ?? (food.cup ? food.cup / 16 : undefined);
      return tbsp ? count * tbsp : null;
    }
    case 'tsp': {
      if (drink) return standardAmount(food.unit, count, measure);
      const tsp = food.tsp ?? (food.tbsp ? food.tbsp / 3 : food.cup ? food.cup / 48 : undefined);
      return tsp ? count * tsp : null;
    }
    default:
      return standardAmount(food.unit, count, measure, food.gramsPerMl);
  }
}

/** Weights, volumes and, for drinks, kitchen measures; crossing between them needs a density. */
function standardAmount(unit: FoodUnit, count: number, measure: Measure, gramsPerMl?: number): number | null {
  const grams = GRAMS[measure];
  if (grams !== undefined) {
    if (unit === 'g') return count * grams;
    return gramsPerMl ? (count * grams) / gramsPerMl : null;
  }
  const ml = MILLILITRES[measure] ?? (unit === 'ml' ? DRINK_ML[measure] : undefined);
  if (ml === undefined) return null;
  if (unit === 'ml') return count * ml;
  return gramsPerMl ? count * ml * gramsPerMl : null;
}

function tableItem(food: LibraryFood, amount: number, piece: number | undefined): LocalFood {
  const quantity = round(amount);
  const share = quantity / 100;
  return {
    name: food.name,
    quantity,
    unit: food.unit,
    gramsPerPiece: food.unit === 'g' ? (piece ?? null) : null,
    calories: food.calories * share,
    proteinG: food.proteinG * share,
    carbsG: food.carbsG * share,
    fatG: food.fatG * share,
    source: 'table',
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function wordMap<T extends string>(groups: Record<T, readonly string[]>): Map<string, T> {
  const map = new Map<string, T>();
  for (const [value, words] of Object.entries(groups) as [T, readonly string[]][]) {
    for (const word of words) map.set(word, value);
  }
  return map;
}
