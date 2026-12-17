import { Platform } from 'react-native';

/**
 * Brand palette: #142157, #15297C, #107ACC, #2898EE, #0CBCCC.
 *
 * The two navies are backgrounds and the blues sit on top of them. The in-between
 * shades (surfaceAlt, border, accentSoft) are not in the palette; they are steps
 * between its navies so layered surfaces stay distinguishable. The traffic-light
 * and error colours are deliberately left as they were.
 */
export const colors = {
  background: '#142157',
  surface: '#15297C',
  surfaceAlt: '#1C3490',
  border: '#2A45A3',

  textPrimary: '#F4F8FF',
  textSecondary: '#B9C8F0',
  textMuted: '#8093CC',
  textInverse: '#FFFFFF',

  accent: '#2898EE',
  accentSoft: '#1B3F96',
  accentStrong: '#0CBCCC',

  success: '#059669',
  successSoft: '#D1FAE5',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#D97706',
  warningSoft: '#FEF3C7',

  chartRaw: '#107ACC',
  chartTrend: '#0CBCCC',
  chartGrid: '#22398F',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '700' },
  heading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  label: { fontSize: 13, fontWeight: '600' },
  caption: { fontSize: 12, fontWeight: '500' },
} as const;

/**
 * React Native Web deprecated the `shadow*` props in favour of `boxShadow`,
 * while native still expects the individual props, so each platform gets its own.
 */
export const shadow = {
  card: Platform.select({
    web: { boxShadow: '0px 4px 12px rgba(15, 23, 42, 0.06)' },
    default: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
  }),
  floating: Platform.select({
    web: { boxShadow: '0px 6px 12px rgba(29, 78, 216, 0.35)' },
    default: {
      shadowColor: '#1D4ED8',
      shadowOpacity: 0.35,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
  }),
} as const;
