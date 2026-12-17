import { useCallback, useState } from 'react';

import {
  DEFAULT_DASHBOARD_LAYOUT,
  hideCard,
  reorderCards,
  showCard,
  type DashboardCardId,
  type DashboardLayout,
} from '@/domain/entities/dashboardLayout';
import type { UserProfile } from '@/domain/entities/profile';
import { useAppData } from '@/presentation/providers/AppDataProvider';

export interface DashboardLayoutViewModel {
  layout: DashboardLayout;
  hide: (id: DashboardCardId) => void;
  /** Adds a card back, at the bottom. */
  show: (id: DashboardCardId) => void;
  reorder: (order: DashboardCardId[]) => void;
  reset: () => void;
}

/**
 * The summary screen's cards for a profile.
 *
 * A change shows at once and is saved in the background; the saved layout
 * takes over again as soon as the profile is read back.
 */
export function useDashboardLayout(profile: UserProfile | null): DashboardLayoutViewModel {
  const { profiles } = useAppData();
  const stored = profile?.dashboardLayout ?? DEFAULT_DASHBOARD_LAYOUT;
  const [pending, setPending] = useState<{ base: DashboardLayout; next: DashboardLayout } | null>(
    null
  );
  const layout = pending && pending.base === stored ? pending.next : stored;

  const save = useCallback(
    (next: DashboardLayout) => {
      if (!profile) return;
      setPending({ base: stored, next });
      profiles.setDashboardLayout(profile.profileId, next).catch(() => setPending(null));
    },
    [profiles, profile, stored]
  );

  return {
    layout,
    hide: (id) => save(hideCard(layout, id)),
    show: (id) => save(showCard(layout, id)),
    reorder: (order) => save(reorderCards(layout, order)),
    reset: () => save(DEFAULT_DASHBOARD_LAYOUT),
  };
}
