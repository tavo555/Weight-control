import { wholeKcal } from '@/domain/entities/energy';
import { UNIT_LABELS, type FoodUnit } from '@/domain/food/ports';
import type { Sentiment } from '@/presentation/components/StatTile';

/** Calories with their decimals cut, as the watch shows them: `1,754`. */
export function formatKcal(value: number): string {
  return wholeKcal(value).toLocaleString('es-MX');
}

export function formatSigned(value: number | null, precision: number): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const rounded = value.toFixed(precision);
  return value > 0 ? `+${rounded}` : rounded;
}

/**
 * A drop is progress for weight and fat, but a regression for muscle and water,
 * so the colour depends on the metric rather than on the sign alone.
 */
export function changeSentiment(
  change: number | null,
  lowerIsBetter: boolean,
  threshold = 0.05
): Sentiment {
  if (change == null || Math.abs(change) < threshold) return 'neutral';
  const improving = lowerIsBetter ? change < 0 : change > 0;
  return improving ? 'positive' : 'negative';
}

/** "3 piezas, 30 g" for food counted by the piece, otherwise "100 g". */
export function formatPortion(
  quantity: number,
  unit: FoodUnit,
  gramsPerPiece: number | null
): string {
  const amount = `${oneDecimal(quantity)} ${UNIT_LABELS[unit]}`;
  if (gramsPerPiece == null || !(gramsPerPiece > 0)) return amount;
  const pieces = oneDecimal(quantity / gramsPerPiece);
  return `${pieces} ${pieces === 1 ? 'pieza' : 'piezas'}, ${amount}`;
}

function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function parseDecimal(input: string): number | null {
  const normalised = input.trim().replace(',', '.');
  if (normalised === '') return null;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}
