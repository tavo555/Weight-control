import type { Ionicons } from '@expo/vector-icons';

import type { DashboardCardId } from '@/domain/entities/dashboardLayout';

export interface DashboardCardInfo {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** Why the card is missing from the summary when it has nothing to show yet. */
  emptyNote?: string;
}

export const DASHBOARD_CARD_INFO: Record<DashboardCardId, DashboardCardInfo> = {
  summary: {
    title: 'Tendencia actual',
    description: 'Tu peso suavizado y la última lectura',
    icon: 'scale-outline',
  },
  goal: {
    title: 'Meta',
    description: 'Cuánto te falta y cuándo llegarías',
    icon: 'flag-outline',
    emptyNote: 'Aparece cuando pongas una meta en tu perfil',
  },
  chart: {
    title: 'Gráfica',
    description: 'Tus mediciones y la tendencia; toca para ver cada dato',
    icon: 'analytics-outline',
  },
  bodyComposition: {
    title: 'Composición corporal',
    description: 'Cuánto de tu peso es grasa y cuánto magra',
    icon: 'body-outline',
    emptyNote: 'Necesita una medición con % de grasa',
  },
  calories: {
    title: 'Calorías de hoy',
    description: 'Lo que llevas contra tu meta del día',
    icon: 'flame-outline',
    emptyNote: 'Necesita al menos un peso registrado',
  },
  periodStats: {
    title: 'Cambio y ritmo',
    description: 'Cambio del periodo y ritmo semanal',
    icon: 'stats-chart-outline',
  },
  bodyStats: {
    title: 'IMC',
    description: 'Tu índice de masa corporal y su categoría',
    icon: 'speedometer-outline',
  },
};
