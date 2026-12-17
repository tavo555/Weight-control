/** Sections of the summary screen, in their default order. */
export const DASHBOARD_CARDS = [
  'summary',
  'goal',
  'chart',
  'bodyComposition',
  'calories',
  'periodStats',
  'bodyStats',
] as const;

export type DashboardCardId = (typeof DASHBOARD_CARDS)[number];

export interface DashboardLayout {
  /** Cards on screen, top to bottom. */
  visible: DashboardCardId[];
  /** Cards the user took off, kept so they can be added back. */
  hidden: DashboardCardId[];
}

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
  visible: [...DASHBOARD_CARDS],
  hidden: [],
};

function isCardId(value: unknown): value is DashboardCardId {
  return typeof value === 'string' && (DASHBOARD_CARDS as readonly string[]).includes(value);
}

/**
 * Reads a stored layout without trusting it: unknown and repeated ids are
 * dropped, and a card it never mentions (one added in a later version) shows
 * at the bottom.
 */
export function parseDashboardLayout(raw: string | null): DashboardLayout {
  if (!raw) return DEFAULT_DASHBOARD_LAYOUT;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_DASHBOARD_LAYOUT;
  }
  const stored: Record<string, unknown> =
    typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};

  const seen = new Set<DashboardCardId>();
  const take = (list: unknown): DashboardCardId[] => {
    if (!Array.isArray(list)) return [];
    const ids: DashboardCardId[] = [];
    for (const value of list) {
      if (isCardId(value) && !seen.has(value)) {
        seen.add(value);
        ids.push(value);
      }
    }
    return ids;
  };

  const visible = take(stored.visible);
  const hidden = take(stored.hidden);
  const unmentioned = DASHBOARD_CARDS.filter((id) => !seen.has(id));
  return { visible: [...visible, ...unmentioned], hidden };
}

export function serializeDashboardLayout(layout: DashboardLayout): string {
  return JSON.stringify({ visible: layout.visible, hidden: layout.hidden });
}

export function hideCard(layout: DashboardLayout, id: DashboardCardId): DashboardLayout {
  return {
    visible: layout.visible.filter((card) => card !== id),
    hidden: [...layout.hidden.filter((card) => card !== id), id],
  };
}

/** Puts a card back on screen, at the bottom. */
export function showCard(layout: DashboardLayout, id: DashboardCardId): DashboardLayout {
  return {
    visible: [...layout.visible.filter((card) => card !== id), id],
    hidden: layout.hidden.filter((card) => card !== id),
  };
}

/** Applies a new order to the visible cards; one the order leaves out keeps showing, last. */
export function reorderCards(
  layout: DashboardLayout,
  order: readonly DashboardCardId[]
): DashboardLayout {
  const visible = order.filter(
    (id, index) => layout.visible.includes(id) && order.indexOf(id) === index
  );
  const left = layout.visible.filter((id) => !visible.includes(id));
  return { visible: [...visible, ...left], hidden: layout.hidden };
}
