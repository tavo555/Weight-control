import { wholeKcal } from '@/domain/entities/energy';
import type { FoodUnit } from '@/domain/food/ports';

/** One dish identified from a photo or a description. A plate usually yields several. */
export interface RecognizedFood {
  name: string;
  /** Estimated portion, in grams for solids and millilitres for drinks. */
  quantity: number | null;
  unit: FoodUnit;
  /** Weight of one piece when the food is countable, so it can be entered as a count. */
  gramsPerPiece: number | null;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface RecognitionResult {
  items: RecognizedFood[];
  /** The model's own description of the plate, shown so the user can correct it. */
  summary: string | null;
}

/**
 * Either half is enough on its own.
 *
 * A description alone covers home cooking and regional dishes that no barcode
 * database has, and a photo alone covers a plate you cannot name. Together they
 * give the best estimate.
 */
export interface RecognitionRequest {
  /** Base64-encoded image, without a data URI prefix. */
  image?: { base64: string; mimeType: string };
  /**
   * What the food is, how much of it and how it was cooked. Quantities move the
   * estimate more than anything the camera can see; names alone barely help.
   */
  description?: string;
}

export interface FoodRecognizer {
  readonly name: string;
  isConfigured(): boolean;
  recognize(request: RecognitionRequest, signal?: AbortSignal): Promise<RecognitionResult>;
}

/** Thrown for anything the user can act on: no key, no quota, unreadable photo. */
export class RecognitionError extends Error {
  constructor(
    message: string,
    /** False when trying again right away cannot help: no internet, no quota left, a bad key. */
    readonly retryable = true,
    /** What each model answered, so the cause can be checked instead of taken on faith. */
    readonly details: string | null = null
  ) {
    super(message);
    this.name = 'RecognitionError';
  }
}

export function totalCalories(items: readonly RecognizedFood[]): number {
  return items.reduce((sum, item) => sum + wholeKcal(item.calories), 0);
}

/** An amount together with the energy and macros that belong to it. */
export type Portion = Pick<
  RecognizedFood,
  'quantity' | 'calories' | 'proteinG' | 'carbsG' | 'fatG'
>;

/**
 * Changes the portion and scales energy and macros with it, so going from two
 * eggs to three keeps the per-gram figures the model estimated.
 *
 * They scale from `base`, the portion they were set for. Typing a new amount
 * passes through an empty field or a zero, and scaling from those would lose the
 * figures for good; an empty field shows the base's own numbers instead.
 */
export function withQuantity<T extends RecognizedFood>(
  item: T,
  quantity: number | null,
  base: Portion = item
): T {
  if (base.quantity == null || !(base.quantity > 0)) return { ...item, quantity };
  const factor = quantity == null ? 1 : quantity / base.quantity;
  const scale = (value: number | null) => (value == null ? null : value * factor);
  return {
    ...item,
    quantity,
    calories: base.calories * factor,
    proteinG: scale(base.proteinG),
    carbsG: scale(base.carbsG),
    fatG: scale(base.fatG),
  };
}
