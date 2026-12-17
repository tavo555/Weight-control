/** Lowercase and accent-free, so "plátano" and "platano" compare equal. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Typical weight of one piece for food that is counted rather than weighed.
 *
 * A fallback, not the source of truth: the model is asked for this directly, but
 * lighter models sometimes leave it out, and without it the portion can only be
 * entered in grams. Order matters, since the first keyword found wins and
 * "tortilla de harina" must be checked before plain "tortilla".
 */
const PIECE_WEIGHTS: [keyword: string, grams: number][] = [
  ['tortilla de harina', 45],
  ['tortilla', 30],
  ['huevo', 50],
  ['platano macho', 220],
  ['platano', 120],
  ['manzana', 180],
  ['naranja', 150],
  ['mandarina', 80],
  ['pera', 170],
  ['durazno', 150],
  ['guayaba', 90],
  ['kiwi', 75],
  ['bolillo', 60],
  ['telera', 70],
  ['concha', 80],
  ['galleta', 12],
  ['tamal', 130],
  ['taco', 80],
  ['tostada', 15],
  ['gordita', 110],
  ['sope', 90],
  ['quesadilla', 110],
  ['empanada', 100],
  ['salchicha', 45],
  ['rebanada de pan', 28],
  ['pan de caja', 28],
];

export function typicalPieceWeight(foodName: string): number | null {
  const name = normalize(foodName);
  for (const [keyword, grams] of PIECE_WEIGHTS) {
    if (name.includes(keyword)) return grams;
  }
  return null;
}
